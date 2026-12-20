import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bodyDateParam, isRealDateParam, queryDateParam } from '@/lib/date-param';

/**
 * dot-1668 MRQC residual (stacked dot-1659):
 * A. qxclsj/zkrq tin QC là DateTime gốc MsgSendVo (form gốc điền sẵn
 *    qxclsj = thời điểm hiện tại, zkrq server gốc gán DateTime.Now)
 *    nhưng BFF default ''/nhận mọi chuỗi ghi vào ContentData tin.
 * B. cham-diem entity: Score decimal? điểm trừ (âm/Infinity ghi
 *    ScoreMcValue âm/null), qxs/ysc int? (1.5 lên binding int gốc).
 * C. zyh/jzh=''/' ' tường minh qua ?? mặc định đi lên gốc thành mã
 *    trống; tyzkxm lạ lặng lẽ rơi về bảng chấm.
 * Không đổi apiPath/payload hợp lệ/mặc định khi vắng param; không đụng
 * Sfzh/HealthCardNo policy, mặc định yzlx cq, ManageBrowse wording.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1668 A: qxclsj/zkrq bắt buộc ngày thật', () => {
  const route = read('app/api/qc/tin-nhan/gui/route.ts');
  const client = read('components/TinNhanClient.tsx');

  it('BFF dùng bodyDateParam, không còn default rỗng', () => {
    expect(route).toContain("import { bodyDateParam } from '@/lib/date-param';");
    expect(route).toContain('qxclsj: bodyDateParam,');
    expect(route).toContain('zkrq: bodyDateParam,');
    expect(route).not.toContain("qxclsj: z.string().default('')");
    expect(route).not.toContain("zkrq: z.string().default('')");
  });

  it('client điền sẵn hôm nay ICT cả hai + bắt buộc + chặn khi gửi', () => {
    expect(client).toContain('qxclsj: formatLocalDate(),'); // dot-1996
    expect(client).toContain('zkrq: formatLocalDate(),'); // dot-1996
    expect(client).not.toContain("qxclsj: '',");
    expect(client).toContain("{ name: 'zkrq', label: 'Ngày kiểm soát', type: 'date', required: true }");
    expect(client).toContain("{ name: 'qxclsj', label: 'Thời hạn xử lý', type: 'date', required: true }");
    expect(client).toContain("if (!form.zkrq) { setError('Vui lòng chọn Ngày kiểm soát')");
    expect(client).toContain("if (!form.qxclsj) { setError('Vui lòng chọn Thời hạn xử lý')");
  });

  it('bodyDateParam: nhận ngày/giờ thật, chặn thiếu/rỗng/lạ/ngày không tồn tại', () => {
    expect(bodyDateParam.safeParse('2026-12-20').success).toBe(true);
    expect(bodyDateParam.safeParse('2024-02-29 23:59:59').success).toBe(true);
    expect(bodyDateParam.safeParse(undefined).success).toBe(false);
    expect(bodyDateParam.safeParse('').success).toBe(false);
    expect(bodyDateParam.safeParse('abc').success).toBe(false);
    expect(bodyDateParam.safeParse('2024-02-30').success).toBe(false);
    expect(bodyDateParam.safeParse('2023-02-29').success).toBe(false);
    expect(isRealDateParam('2024-10-01 24:00:00')).toBe(false);
  });

  it('queryDateParam dot-1659 giữ nguyên optional', () => {
    expect(queryDateParam.safeParse(undefined).success).toBe(true);
    expect(queryDateParam.safeParse('2024-10-01').success).toBe(true);
    expect(queryDateParam.safeParse('').success).toBe(false);
  });
});

describe('dot-1668 B: cham-diem Score/qxs/ysc đúng kiểu gốc', () => {
  const route = read('app/api/qc/cham-diem/route.ts');
  const client = read('components/ChamDiemClient.tsx');

  it('Score finite >= 0, qxs nguyên 0..20, ysc nguyên (null/vắng giữ nguyên)', () => {
    expect(route).toContain('Score: z.number().finite().min(0).nullable().optional(),');
    expect(route).toContain('qxs: z.number().int().min(0).max(20),');
    expect(route).toContain('ysc: z.number().int().nullable().optional(),');
    expect(route).not.toContain('Score: z.number().nullable().optional(),');
    expect(route).not.toContain('qxs: z.number().finite().min(0).max(20),');
  });

  it('client chặn qxs không nguyên trước khi gọi API', () => {
    // dot-2101: guard qxsInputValue thay Number(v) trần (hex/scientific).
    expect(client).toContain('qxsInputValue(qxs[String(r.__qxsKey)]) === null');
    expect(client).toContain('phải là số nguyên từ 0 đến 20');
  });
});

describe('dot-1668 C: mã rỗng tường minh + tyzkxm lạ là 400', () => {
  it('zyh (y-lenh/chan-doan/cay-benh-an) + jzh (can-lam-sang) không toàn khoảng trắng', () => {
    for (const [p, field] of [
      ['app/api/qc/y-lenh/route.ts', 'zyh'],
      ['app/api/qc/chan-doan/route.ts', 'zyh'],
      ['app/api/qc/cay-benh-an/route.ts', 'zyh'],
      ['app/api/qc/can-lam-sang/route.ts', 'jzh'],
    ] as const) {
      const src = read(p);
      expect(src).toContain(`${field}: z.string().trim().refine((v) => v.length > 0).optional(),`); // dot-1840 trim mã đệm
      expect(src).not.toContain(`${field}: z.string().optional(),`);
    }
  });

  it('mặc định khi vắng param giữ nguyên (zyh/jzh 01000, yzlx cq)', () => {
    expect(read('app/api/qc/y-lenh/route.ts')).toContain("parsed.data.zyh ?? '01000'");
    expect(read('app/api/qc/y-lenh/route.ts')).toContain("parsed.data.yzlx ?? 'cq'");
    expect(read('app/api/qc/chan-doan/route.ts')).toContain("parsed.data.zyh ?? '01000'");
    expect(read('app/api/qc/cay-benh-an/route.ts')).toContain("parsed.data.zyh ?? '01000'");
    expect(read('app/api/qc/can-lam-sang/route.ts')).toContain("parsed.data.jzh ?? '01000'");
  });

  it('tyzkxm chỉ 1 hoặc vắng', () => {
    const route = read('app/api/qc/cham-diem/route.ts');
    expect(route).toContain("if (tyzkxm !== null && tyzkxm !== '1')");
    expect(route).toContain("tyzkxm === '1'");
    expect(route).not.toContain("sp.get('tyzkxm') === '1'");
  });
});
