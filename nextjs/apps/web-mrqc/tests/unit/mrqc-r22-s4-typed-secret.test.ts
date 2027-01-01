import { deflateSync, gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { normalizeGrid, normalizeSysLog } from '@/lib/sso-admin';
import { stripPayload } from '@/lib/strip-payload';
import { SysUserPageDataSchema, toPublicUser } from '@/lib/users';

/**
 * mrqc vòng 22 S4 — sửa hồi quy vòng 21 (web-check live): màn
 * /nguoi-dung limit=100 và /nhat-ky 20 dòng BFF 502 vì secret-guard
 * báo "field bí mật" trên payload thật lành tính (limit=5 vẫn 200).
 * Gốc: nhánh XOR khóa lặp trên gzip/zlib vòng 20 suy khóa ÉP hai
 * byte đầu thành magic nén cho MỌI chuỗi byte >= 18 (GUID/hex/
 * base64/mảng byte giải ra từ mã định danh lành tính); ~1,5-4%
 * mã ngẫu nhiên tình cờ inflate được một đoạn rồi còn đuôi rác
 * không kiểm chứng được -> ứng viên undecodable -> fail-closed oan,
 * strip còn null hóa chính GUID. Nay giả thuyết XOR-nén suy từ
 * magic ép phải có nội dung giải nén/đuôi/header thật sự là
 * JSON/container/mã hóa kiểm chứng được mới giữ undecodable;
 * bí mật thật mọi lớp cũ (kể cả XOR-nén chứa JSON bí mật + đuôi
 * rác) vẫn fail-closed, []/0/null/false giữ nguyên.
 */
const SECRET = 'SECRETVAL';
const SECRET_JSON = `{"token":"${SECRET}","xm":"Nguyễn Văn A","px":0}`;
const BENIGN_JSON =
  '{"xm":"Nguyễn Văn A","px":0,"flag":false,"empty":[],"nothing":null}';
const ORG_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
// GUID lành tính từng bị guard vòng 20/21 báo oan (tái hiện bằng
// fuzz GUID ngẫu nhiên: 30/2000 ở 02bced184, 0/2000 ở nền 4afece107).
const TRIGGER_GUIDS = [
  '41548378-4576-42eb-ad88-12ab690ab1a4',
  'b7100013-2438-4463-8606-5c2e1df9e5b7',
  '0924ddbd-4dd7-45d0-9c20-6b835234f98f',
  '0884a44e-9708-4fb7-9332-731d07dbd44f',
];

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
function xorMultiBytes(bytes: Uint8Array, key: readonly number[]): Uint8Array {
  return Uint8Array.from(bytes, (byte, i) => byte ^ key[i % key.length]);
}

function userRow(i: number) {
  return {
    gh: `00000${i}`,
    name: `Người Dùng ${i}`,
    departmentCode: 'K01',
    departmentName: 'Khoa Nội tổng hợp',
    organizeId: ORG_ID,
    organizeName: null,
    id: TRIGGER_GUIDS[i % TRIGGER_GUIDS.length],
    topOrganizeId: ORG_ID,
    account: `user${String(i).padStart(2, '0')}`,
    languageType: null,
    userPassword: null,
    userSecretkey: null,
    mustChangePassword: null,
    locked: i % 3 === 0 ? null : false,
    zt: '1',
  };
}

describe('mrqc r22 s4 — GUID/mã định danh lành tính không còn 502 oan', () => {
  it('trang người dùng limit=100 (13 dòng, GUID thật dạng vendor) qua schema, giữ []/0/null/false', () => {
    const rows = Array.from({ length: 13 }, (_, i) => userRow(i));
    const parsed = SysUserPageDataSchema(0, 100).parse({ total: 13, rows });
    expect(parsed.total).toBe(13);
    expect(parsed.rows).toHaveLength(13);
    const pub = toPublicUser(rows[0]);
    expect(pub.id).toBe(TRIGGER_GUIDS[0]);
    expect(pub).not.toHaveProperty('userPassword');
    expect(pub).not.toHaveProperty('userSecretkey');
    // limit=5 cùng dữ liệu cũng qua (vòng 21 chỉ limit=100 dính).
    expect(
      SysUserPageDataSchema(0, 5).parse({ total: 13, rows: rows.slice(0, 5) })
        .rows,
    ).toHaveLength(5);
    const benign = {
      id: TRIGGER_GUIDS[1],
      px: 0,
      empty: [],
      flag: false,
      nothing: null,
      token: null,
    };
    expect(hasNonNullSecretField(benign)).toBe(false);
    expect(stripPayload(benign)).toEqual({
      id: TRIGGER_GUIDS[1],
      px: 0,
      empty: [],
      flag: false,
      nothing: null,
    });
  });

  it('lưới nhật ký 20 dòng GUID lành tính qua normalizeGrid, description token= vẫn được che', () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({
      id: TRIGGER_GUIDS[i % TRIGGER_GUIDS.length],
      topOrganizeId: ORG_ID,
      date: '2027-01-01T08:00:00',
      account: '000000',
      nickName: 'Quản trị viên',
      type: 'Đăng nhập',
      ipAddress: '127.0.0.1',
      moduleName: 'Hệ thống',
      result: true,
      description:
        i === 0
          ? `Đăng nhập thành công token=${SECRET}`
          : 'Đăng nhập thành công',
      createTime: '2027-01-01T08:00:00',
    }));
    const grid = normalizeGrid(
      { rows, total: 1, page: 1, records: 20 },
      normalizeSysLog,
    );
    expect(grid.rows).toHaveLength(20);
    expect(grid.rows[1].description).toBe('Đăng nhập thành công');
    expect(grid.rows[0].description).not.toContain(SECRET);
    expect(grid.rows[0].description).toContain('token=***');
  });

  it('mã hex/base64/mảng byte lành tính dạng định danh giữ nguyên văn ở guard/strip', () => {
    const codes = [
      ...TRIGGER_GUIDS,
      '552c0ef4fd96613bba988e45c49a73ec',
      '33e0b6c04d4d0ad873266f5b0b96bc21233f563d',
      'quqBN2qdjfNoyIs/aPZ45NrV',
      'kog5YwVUJrJIaDcBXPOp2DxLd5UmCVz1rxz1',
      // Header "zlib" CINFO > 7 không hợp lệ RFC 1950 tình cờ khớp
      // checksum — không phải zlib hỏng fail-closed.
      'f8f823041f172b5f8aaee728a8773620',
      'uE4pthub+IQ/Wa4OrxliwZhq',
    ];
    for (const code of codes) {
      expect(hasNonNullSecretField({ id: code })).toBe(false);
      expect(stripPayload({ id: code })).toEqual({ id: code });
    }
    const bytes = new Uint8Array([
      41, 131, 42, 13, 61, 35, 150, 81, 33, 174, 151, 68, 100, 255, 145, 72,
      252, 219, 29, 232, 171, 140, 112, 103, 163, 183, 18,
    ]);
    expect(hasNonNullSecretField({ data: bytes })).toBe(false);
    expect(hasNonNullSecretField({ data: [...bytes] })).toBe(false);
  });

  it('bí mật non-null thật vẫn fail-closed: field vendor, XOR-nén chứa JSON bí mật kể cả đuôi rác', () => {
    const badRow = { ...userRow(0), userPassword: SECRET };
    expect(() =>
      SysUserPageDataSchema(0, 100).parse({ total: 1, rows: [badRow] }),
    ).toThrow();
    expect(hasNonNullSecretField({ apiKey: SECRET })).toBe(true);

    const trailing = Buffer.from([1, 2, 3, 4, 5, 6, 7]);
    // [data, stripNull]: nén sạch strip mã hóa lại bản đã cắt bí
    // mật; nén + đuôi rác không kiểm chứng được thì null hóa.
    const wrappedSecrets: Array<[string, boolean]> = [
      [b64(xorMultiBytes(gzipSync(SECRET_JSON), [0x5a, 0x11])), false],
      [b64(xorMultiBytes(gzipSync(SECRET_JSON), [0x5a, 0x11, 0x7f])), false],
      [
        b64(
          xorMultiBytes(
            Buffer.concat([deflateSync(SECRET_JSON), trailing]),
            [0x5a, 0x11],
          ),
        ),
        true,
      ],
      [
        b64(
          xorMultiBytes(
            Buffer.concat([gzipSync(SECRET_JSON), trailing]),
            [0x5a, 0x11, 0x7f],
          ),
        ),
        true,
      ],
      // XOR 1 byte trên zlib bí mật + đuôi rác (cùng họ magic suy ra).
      [
        b64(
          xorMultiBytes(
            Buffer.concat([deflateSync(SECRET_JSON), trailing]),
            [0x42],
          ),
        ),
        true,
      ],
    ];
    for (const [data, stripNull] of wrappedSecrets) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(JSON.stringify(stripPayload({ data }))).not.toContain(SECRET);
      if (stripNull) expect(stripPayload({ data }).data).toBeNull();
    }
    // Zlib/gzip nhận diện chắc chắn nhưng hỏng/cụt vẫn fail-closed.
    expect(
      hasNonNullSecretField({ data: b64(deflateSync(SECRET_JSON).subarray(0, 8)) }),
    ).toBe(true);
    expect(
      hasNonNullSecretField({ data: b64(gzipSync(SECRET_JSON).subarray(0, 12)) }),
    ).toBe(true);
    // XOR-nén JSON lành tính (không đuôi rác) giữ nguyên văn.
    const benignWrapped = b64(xorMultiBytes(gzipSync(BENIGN_JSON), [0x5a, 0x11]));
    expect(hasNonNullSecretField({ data: benignWrapped })).toBe(false);
    expect(stripPayload({ data: benignWrapped })).toEqual({
      data: benignWrapped,
    });
  });
});
