import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  baseBffPost,
  DRUG_USAGE_NAME_MAX_BYTES,
  validateDrugUsageNameByteLimit,
} from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { byteLimitError, utf8ByteLength } from '@/lib/utf8-byte-length';

/**
 * Vòng 21 slice S2 web-base-web — LC-055: tên cách dùng thuốc
 * vượt cột xt_ypyf.yfmc varchar(50) byte bị báo sai "Không kết
 * nối được cơ sở dữ liệu" (live vòng 20: tên giả 47 ký tự có dấu
 * >50 byte, lỗi cắt cụt ở DB, 0 hàng ghi). Nay chặn trước khi ghi
 * ở cả form UI (maxBytes) lẫn BFF (validateDrugUsageNameByteLimit
 * trong dispatch SysMedicineUsage_SubmitForm) với lỗi validation
 * tiếng Việt có dấu nêu rõ giới hạn 50 byte + số byte hiện tại.
 * Upstream callBase giả lập hoàn toàn: không mạng, không đăng
 * nhập thật, không POST ghi thật.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-r21-s2',
  userCode: 'NV21S2',
  userName: 'Người kiểm vòng 21 S2',
  organizeId: 'org-r21-s2',
  topOrganizeId: 'top-org-r21-s2',
};

function postJson(body: unknown): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3538/api/base', {
    method: 'POST',
    headers: {
      cookie: `${SESSION_COOKIE}=${id}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

const ACTION = 'SysMedicineUsage_SubmitForm';
// 46 ký tự nhưng 56 byte UTF-8 — cùng họ defect live vòng 20
// (47 ký tự có dấu vượt varchar(50)).
const LONG_VN_NAME = 'ZZFAKE vòng 20 cách dùng thuốc kiểm tra sẽ xóa';

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({ result: { message: 'Thao tác thành công.' } });
});

describe('vòng 21 S2 — đếm byte UTF-8 cho cột varchar (LC-055)', () => {
  it('ASCII 1 byte/ký tự, chữ có dấu 2–3 byte', () => {
    expect(utf8ByteLength('Uong')).toBe(4);
    expect(utf8ByteLength('Uống')).toBe(6);
    expect(utf8ByteLength('Tiêm truyền tĩnh mạch')).toBe(27);
    expect([...LONG_VN_NAME].length).toBe(46);
    expect(utf8ByteLength(LONG_VN_NAME)).toBe(56);
  });

  it('đúng 50 byte qua, 51 byte bị chặn kèm giới hạn + số byte hiện tại', () => {
    expect(byteLimitError('Tên cách dùng', 'A'.repeat(50), 50)).toBeNull();
    expect(byteLimitError('Tên cách dùng', 'á'.repeat(25), 50)).toBeNull();
    const asciiError = byteLimitError('Tên cách dùng', 'A'.repeat(51), 50);
    expect(asciiError).toContain('tối đa 50 byte');
    expect(asciiError).toContain('hiện tại 51 byte');
    const vnError = byteLimitError('Tên cách dùng', LONG_VN_NAME, 50);
    expect(vnError).toContain('Tên cách dùng quá dài');
    expect(vnError).toContain('tối đa 50 byte');
    expect(vnError).toContain('hiện tại 56 byte');
    expect(vnError).toContain('chữ có dấu');
    expect(vnError).not.toContain('Không kết nối được cơ sở dữ liệu');
  });
});

describe('vòng 21 S2 — validator BFF tên cách dùng (LC-055)', () => {
  it('trần khai đúng 50 byte của yfmc varchar(50)', () => {
    expect(DRUG_USAGE_NAME_MAX_BYTES).toBe(50);
  });

  it('tên trong giới hạn qua nguyên vẹn, payload không bị sửa', () => {
    const payload = { entity: { yfCode: 'ZZ21', yfmc: 'Uống thuốc trước bữa ăn sáng' } };
    expect(validateDrugUsageNameByteLimit(payload)).toBeNull();
    expect(payload.entity.yfmc).toBe('Uống thuốc trước bữa ăn sáng');
    expect(
      validateDrugUsageNameByteLimit({ entity: { yfmc: 'á'.repeat(25) } }),
    ).toBeNull();
  });

  it('tên vượt byte bị chặn mọi hoa-thường của khóa yfmc, kể cả khóa trùng', () => {
    for (const entity of [
      { yfmc: LONG_VN_NAME },
      { YFMC: LONG_VN_NAME },
      { YfMc: 'A'.repeat(51) },
      // Khóa trùng khác hoa-thường: backend overlay ghi đè lẫn
      // nhau nên bất kỳ giá trị vượt trần nào cũng phải chặn.
      { yfmc: 'Uống', YFMC: LONG_VN_NAME },
      { YFMC: LONG_VN_NAME, yfmc: 'Uống' },
    ]) {
      const error = validateDrugUsageNameByteLimit({ entity });
      expect(error, JSON.stringify(entity)).toContain('tối đa 50 byte');
      expect(error).not.toContain('Không kết nối được cơ sở dữ liệu');
    }
  });

  it('entity thiếu/không phải đối tượng/yfmc không phải chuỗi giữ đường cũ', () => {
    for (const payload of [
      {},
      { entity: null },
      { entity: 'Uống' },
      { entity: [{ yfmc: LONG_VN_NAME }] },
      { entity: {} },
      { entity: { yfmc: 123 } },
      { entity: { yfmc: null } },
      // yfmc phẳng ngoài entity: backend Ent<T> không đọc nên
      // không chặn ở đây (nghiệp vụ/payload giữ nguyên).
      { yfmc: LONG_VN_NAME, entity: { yfmc: 'Uống' } },
    ]) {
      expect(
        validateDrugUsageNameByteLimit(payload as Record<string, unknown>),
        JSON.stringify(payload),
      ).toBeNull();
    }
  });
});

describe('vòng 21 S2 — dispatch BFF chặn trước upstream (LC-055)', () => {
  it('tên vượt 50 byte -> 400 rõ giới hạn, callBase không được gọi', async () => {
    const res = await baseBffPost(
      postJson({
        action: ACTION,
        entity: { yfCode: 'ZZ21', yfmc: LONG_VN_NAME, py: 'ZZ', yplx: '1' },
      }),
    );
    expect(res.status).toBe(400);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain('Tên cách dùng quá dài');
    expect(json.error).toContain('tối đa 50 byte');
    expect(json.error).toContain('hiện tại 56 byte');
    expect(json.error).not.toContain('Không kết nối được cơ sở dữ liệu');
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('tên đúng 50 byte và tên ngắn có dấu vẫn ghi như cũ', async () => {
    for (const yfmc of ['á'.repeat(25), 'Uống thuốc trước bữa ăn sáng']) {
      const res = await baseBffPost(
        postJson({ action: ACTION, entity: { yfCode: 'ZZ21', yfmc, py: 'U', yplx: '1' } }),
      );
      expect(res.status, yfmc).toBe(200);
    }
    expect(mockCallBase).toHaveBeenCalledTimes(2);
    expect(mockCallBase.mock.calls[0]?.[0]).toBe(ACTION);
    expect(mockCallBase.mock.calls[0]?.[1]).toMatchObject({
      entity: { yfmc: 'á'.repeat(25) },
    });
  });

  it('action ghi khác không bị luật yfmc chặn nhầm', async () => {
    const res = await baseBffPost(
      postJson({
        action: 'SysMedicineUnit_SubmitForm',
        entity: { yfmc: LONG_VN_NAME },
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
  });
});

describe('vòng 21 S2 — form UI chặn sớm cùng giới hạn (LC-055)', () => {
  const appRoot = join(__dirname, '..', '..');
  const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

  it('trang cách dùng thuốc khai maxBytes 50 cho yfmc', () => {
    const page = read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx');
    expect(page).toContain(
      "{ name: 'yfmc', label: 'Tên cách dùng', required: true, maxBytes: 50 }",
    );
  });

  it('BaseCrudClient kiểm maxBytes trước POST bằng lỗi tại ô', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('maxBytes?: number;');
    expect(client).toContain('byteLimitError(f.label, v, f.maxBytes)');
    expect(client).toContain('failField(f.name, byteError);');
    // Kiểm byte nằm trong vòng validate của submitForm, trước
    // bffPost gửi entity.
    expect(client.indexOf('byteLimitError(f.label, v, f.maxBytes)')).toBeLessThan(
      client.indexOf('await bffPost(config.submitAction'),
    );
  });

  it('BFF dispatch nối validator đúng action trước callBase', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain("action === 'SysMedicineUsage_SubmitForm'");
    expect(bff).toContain('validateDrugUsageNameByteLimit(payload)');
    expect(bff.indexOf('validateDrugUsageNameByteLimit(payload)')).toBeLessThan(
      bff.indexOf('await callBase(action, payload, ctx, kind)'),
    );
  });
});
