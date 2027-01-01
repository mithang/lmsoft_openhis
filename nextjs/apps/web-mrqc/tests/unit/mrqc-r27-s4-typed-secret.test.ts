import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  snapshotPayloadValue,
  stripPayload,
} from '@/lib/strip-payload';

/**
 * mrqc vòng 27 S4 — tên credential KHÔNG phải tiếng Anh còn sót
 * sau vòng 26: normalizeSecretKey/foldSecretKey xóa mọi ký tự
 * ngoài a-z0-9 nên khóa 密码/令牌/密钥 (vendor gốc Trung Quốc),
 * パスワード/トークン, 비밀번호/토큰, пароль/токен, รหัสผ่าน,
 * كلمة المرور và cụm tiếng Việt maXacThuc/khoaBiMat (mã xác
 * thực/khóa bí mật) chuẩn hóa thành chuỗi rỗng/không khớp mảnh
 * nào, qua guard/strip/schema passthrough nguyên vẹn ở mọi dạng
 * bọc (object/JSON/YAML/CSV/XML/cặp gián tiếp/mã hóa). Nay nhận
 * diện theo cụm credential phi-Anh đã biết, hậu tố metadata
 * lành tính (密码长度/令牌类型/会话状态/비밀번호길이/
 * maXacThucTrangThai) và []/0/null/false + GUID/hex/base64/tên
 * người Việt giữ nguyên, không chặn oan payload thật.
 */
const SECRET = 'SECRETVAL';
const benign = {
  name: 'Hạng mục', score: 0, flag: false, empty: [], nothing: null,
};

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(SECRET);
  expect(JSON.stringify(out)).not.toContain('123456');
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

describe('mrqc r27 s4 — tên credential phi-Anh (密码/令牌/비밀번호/пароль/maXacThuc)', () => {
  it('khóa phi-Latin + cụm tiếng Việt mọi cấp bị chặn/strip, lành tính giữ nguyên', () => {
    const secretKeys = [
      // Trung (giản/phồn) — vendor gốc.
      '密码', '密碼', '口令', '令牌', '密钥', '秘钥', '私钥', '凭证',
      '会话', '验证码', '认证码', '授权码',
      '用户密码', '密码哈希', '密码值', '访问令牌', '刷新令牌', '令牌值',
      '密 码', '密-码', '密\u200b码',
      // Nhật/Hàn/Nga/Thái/Ả Rập/Do Thái/Hindi/Hy Lạp.
      'パスワード', 'トークン', '秘密鍵', '認証コード', 'セッション',
      '비밀번호', '토큰', '비밀키', '개인키', '인증코드', '세션',
      'пароль', 'токен', 'сессия', 'секретный ключ',
      'รหัสผ่าน', 'โทเค็น', 'كلمة المرور', 'كلمة السر',
      'סיסמה', 'पासवर्ड', 'συνθηματικό',
      // Cụm tiếng Việt (có dấu, không dấu, camel).
      'maXacThuc', 'mã xác thực', 'MãXácThực', 'khoaBiMat',
      'khóa bí mật', 'maBaoMat', 'chuoiBiMat',
    ];
    for (const key of secretKeys) {
      expectBlocked({ data: { [key]: SECRET, xm: 'A', px: 0 } });
      expectBlocked({ data: [{ xm: 'A' }, { [key]: '123456' }] });
    }
    expect(
      stripPayload({ data: { '密码': SECRET, xm: 'A', px: 0, flag: false } }),
    ).toEqual({ data: { xm: 'A', px: 0, flag: false } });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { '令牌': SECRET } })
        .success,
    ).toBe(false);

    const benignCases: unknown[] = [
      // Metadata phi-Anh: độ dài/loại/trạng thái/chính sách.
      {
        data: {
          '密码长度': 6, '令牌类型': 'Bearer', '会话状态': 'active',
          '密码策略': 'strong', '验证码次数': 3,
          'パスワードポリシー': 'strong', 'トークン種別': 'Bearer',
          '비밀번호길이': 8, '토큰유형': 'Bearer',
          maXacThucTrangThai: false, khoaBiMatLoai: 'RSA',
        },
      },
      // Khóa nghiệp vụ phi-Latin.
      {
        data: {
          '姓名': 'Nguyễn Văn A', '科室': 'Khoa nội', '病案号': 'BA0001',
          px: 0, flag: false, empty: [], nothing: null,
        },
      },
      { data: { pinLength: 6, shipping: false, opinion: 'Đạt' } },
      // GUID/hex/base64/tên người Việt lành tính giữ nguyên văn.
      {
        data: {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          code: '0123456789abcdef0123456789abcdef',
          note: b64('Khoa nội — hồ sơ bệnh án Nguyễn Văn A'),
          xm: 'Nguyễn Văn A',
        },
      },
      benign,
    ];
    for (const payload of benignCases) expectBenign(payload);

    // Credential phi-Anh null: guard không chặn; strip loại khóa
    // credential như token:null từ trước, phần lành tính giữ nguyên.
    const nullish = {
      data: {
        '密码': null, '令牌': null, '비밀번호': null,
        xm: 'A', px: 0, flag: false, empty: [], nothing: null,
      },
    };
    expect(hasNonNullSecretField(nullish)).toBe(false);
    expect(stripPayload(nullish)).toEqual({
      data: { xm: 'A', px: 0, flag: false, empty: [], nothing: null },
    });
  });

  it('chuỗi JSON/YAML/CSV/XML/cặp gián tiếp/mã hóa chứa khóa phi-Anh bị chặn', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ '密码': SECRET, xm: 'A' }) },
      // Khóa trùng: bí mật trước, null sau (văn bản JSON gốc).
      { data: `{"密码":"${SECRET}","密码":null}` },
      { data: `{'令牌':'${SECRET}'}` },
      { data: b64(JSON.stringify({ '令牌': SECRET, xm: 'A' })) },
      // Tên khóa tự mã hóa base64/percent của 密码.
      { data: { [b64('密码')]: SECRET } },
      { data: [{ name: '%E5%AF%86%E7%A0%81', value: SECRET }] },
      // Cặp gián tiếp vòng 26 với tên phi-Anh.
      { data: [{ name: '密码', value: SECRET }, { name: 'xm', value: 'A' }] },
      { data: [['令牌', SECRET], ['xm', 'A']] },
      // Container văn bản cấu trúc.
      { data: `用户: A\n密码: ${SECRET}` },
      { data: `xm: A\nmaXacThuc: ${SECRET}` },
      { data: `姓名,密码\nA,${SECRET}` },
      { data: `<user xm="A" 密码="${SECRET}"/>` },
      { data: `<entry key="令牌">${SECRET}</entry>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({ data: `用户: A\n密码: ${SECRET}` }).data,
    ).toBe('用户: A\n密码: null');

    expect(
      hasNonNullSecretField({
        data: JSON.stringify({ '密码': null, xm: 'Nguyễn Văn A', px: 0 }),
      }),
    ).toBe(false);
    const benignCases: unknown[] = [
      {
        data: JSON.stringify({
          '密码长度': 6, xm: 'Nguyễn Văn A', px: 0,
        }),
      },
      { data: '用户: A\n密码长度: 6\n令牌类型: Bearer' },
      { data: '姓名,科室\nNguyễn Văn A,Khoa nội' },
      { data: [{ name: '密码长度', value: 6 }, { name: 'xm', value: 'A' }] },
      { data: [['密码', null], ['xm', 'A'], ['px', 0]] },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Proxy ownKeys giấu khóa 密码 fail-closed; 100 dòng lành tính không chặn oan', () => {
    const hidden = new Proxy(
      { px: 0, '密码': SECRET },
      {
        ownKeys: () => ['px'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'px'
            ? { enumerable: true, configurable: true, value: target.px }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(() => snapshotPayloadValue({ meta: hidden })).toThrow();
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // Lưới 100 dòng dạng limit=100 thật: GUID/tên Việt/khóa
    // nghiệp vụ Trung/metadata — 0 chặn oan. (hex/base64 lành
    // tính đã xét ở các ca trên; quét chuỗi 100 dòng vốn nặng từ
    // các vòng trước nên test này có trần thời gian riêng.)
    const rows = Array.from({ length: 100 }, (_, i) => ({
      id: `3fa85f64-5717-4562-b3fc-${String(i).padStart(12, '0')}`,
      xm: 'Nguyễn Văn A',
      '姓名': 'Nguyễn Văn A',
      '科室': 'Khoa nội tổng hợp',
      '密码长度': 6,
      '令牌类型': 'Bearer',
      px: 0,
      flag: false,
      empty: [] as unknown[],
      nothing: null,
    }));
    expectBenign({ total: 100, rows });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: rows.slice(0, 3) })
        .success,
    ).toBe(true);
  }, 20_000);
});
