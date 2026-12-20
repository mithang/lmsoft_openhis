import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { queryDateParam } from '@/lib/date-param';

/**
 * dot-1659 (residual MRQC chắc chắn, stacked dot-1654 56d8b0109; base
 * V2.2 544f734ca): BFF còn nhận giá trị ngoài tập cố định/bắt buộc của
 * UI + .NET gốc mà các vòng trước chưa phủ:
 * - hang-muc POST: Bllmbmc/Name/Remark bắt buộc (*) ở SysItem/Form gốc
 *   + client dot-289 nhưng BFF nhận thiếu/rỗng (update ghi đè thành
 *   rỗng); zklx gốc chỉ Type 1/2, BFF nhận mọi chuỗi; insert thiếu
 *   BlmbId tạo hạng mục mồ côi (GetZkxmList lọc BlmbId, không hiện).
 *   Client cũng chưa chặn lưu khi chưa chọn loại mẫu.
 * - tin-nhan/gui wtdj: ô chọn gốc QcMessageManage + client chỉ 0..3
 *   (mặc định 0), BFF nhận mọi chuỗi/rỗng ghi vào nội dung tin.
 * - nguoi-dung sort: chỉ khóa USER_SORT_FIELDS + 'Account' client gửi;
 *   sort lạ trước đây lặng lẽ rơi về account.
 * - ksrq/jsrq (5 route GET): chuỗi lạ/rỗng trước đây lên gốc thành
 *   502 hoặc rơi về khoảng ngày mặc định; nay chỉ ngày/giờ có thật.
 * Giá trị hợp lệ/mặc định/apiPath giữ nguyên; không đụng Sfzh policy
 * (parent quyết)/Shell/HO71, không đổi mặc định y-lệnh cq.
 * DEPENDENCY: merge chuỗi MRQC …1646–1654–1659 và dot-1137 + dot-1242
 * trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const hangMuc = read('src/app/api/qc/hang-muc/route.ts');
const hangMucClient = read('src/components/HangMucClient.tsx');
const guiTin = read('src/app/api/qc/tin-nhan/gui/route.ts');
const nguoiDung = read('src/app/api/nguoi-dung/route.ts');
const dateRoutes = [
  'src/app/api/qc/benh-nhan-trung-tam/route.ts',
  'src/app/api/qc/patients/route.ts',
  'src/app/api/qc/can-lam-sang/route.ts',
  'src/app/api/qc/don-xin/route.ts',
  'src/app/api/qc/thong-bao/da-gui/route.ts',
].map(read);

describe('dot-1659 MRQC residual chắc chắn', () => {
  it('hang-muc: trường bắt buộc gốc không rỗng, zklx enum 1/2, insert phải có BlmbId', () => {
    expect(hangMuc).toContain("Bllmbmc: z.string().refine((v) => v.trim().length > 0),");
    expect(hangMuc).toContain("Name: z.string().refine((v) => v.trim().length > 0),");
    expect(hangMuc).toContain("Remark: z.string().refine((v) => v.trim().length > 0),");
    expect(hangMuc).toContain("zklx: z.enum(['1', '2']),");
    expect(hangMuc).not.toContain('Bllmbmc: z.string().optional()');
    expect(hangMuc).not.toContain('zklx: z.string().optional()');
    expect(hangMuc).toContain(
      ".refine((item) => item.czlx !== 'insert' || (item.BlmbId !== undefined && item.BlmbId.trim().length > 0))", // dot-1688/1804 thêm refine sau đó, bỏ ';' cuối stale (dot-1993)
    );
    // update vẫn đòi Id (dot-1646) và client chặn chưa chọn loại mẫu.
    expect(hangMuc).toContain("item.czlx !== 'update'");
    expect(hangMucClient).toContain('Vui lòng chọn loại mẫu bệnh án trước khi lưu hạng mục');
    expect(hangMucClient).toContain('const saveBlmbId = loadedFor ?? blmbId;');
    const allowed = new Set(['1', '2']);
    expect(allowed.has('1')).toBe(true);
    expect(allowed.has('')).toBe(false);
    expect(allowed.has('9')).toBe(false);
  });

  it('tin-nhan: wtdj enum 0..3 mặc định 0 như ô chọn gốc/client', () => {
    expect(guiTin).toContain("wtdj: z.enum(['0', '1', '2', '3']).default('0'),");
    expect(guiTin).not.toContain("wtdj: z.string().default('')");
    const allowed = new Set(['0', '1', '2', '3']);
    expect(allowed.has('0')).toBe(true);
    expect(allowed.has('')).toBe(false);
    expect(allowed.has('9')).toBe(false);
  });

  it('nguoi-dung: sort enum khóa USER_SORT_FIELDS + Account, mặc định account', () => {
    expect(nguoiDung).toContain(
      "sort: z.enum(['account', 'Account', 'name', 'gh', 'departmentCode', 'departmentName', 'locked', 'zt']).default('account'),",
    );
    expect(nguoiDung).not.toContain("sort: z.string().trim().default('account')");
    expect(nguoiDung).toContain("order: z.enum(['asc', 'desc']).default('asc'),");
  });

  it('ksrq/jsrq 5 route dùng queryDateParam, không còn z.string() tự do', () => {
    for (const src of dateRoutes) {
      expect(src).toContain("import { isInvertedDateRange, queryDateParam } from '@/lib/date-param';"); // dot-1676 thêm kiểm khoảng ngược, dot-1993 cập nhật ghim
      expect(src).toContain('ksrq: queryDateParam,');
      expect(src).toContain('jsrq: queryDateParam,');
      expect(src).not.toContain('ksrq: z.string().optional()');
      expect(src).not.toContain('jsrq: z.string().optional()');
    }
  });

  it('queryDateParam: nhận ngày/giờ thật + vắng param, chặn lạ/rỗng/ngày không tồn tại', () => {
    expect(queryDateParam.safeParse(undefined).success).toBe(true);
    expect(queryDateParam.safeParse('2024-10-01').success).toBe(true);
    expect(queryDateParam.safeParse('2024-02-29').success).toBe(true);
    expect(queryDateParam.safeParse('2024-12-31 23:59:59').success).toBe(true);
    expect(queryDateParam.safeParse('').success).toBe(false);
    expect(queryDateParam.safeParse('abc').success).toBe(false);
    expect(queryDateParam.safeParse('2024-13-40').success).toBe(false);
    expect(queryDateParam.safeParse('2023-02-29').success).toBe(false);
    expect(queryDateParam.safeParse('2024-02-30').success).toBe(false);
    expect(queryDateParam.safeParse('01/10/2024').success).toBe(false);
    expect(queryDateParam.safeParse('2024-10-01 24:00:00').success).toBe(false);
    expect(queryDateParam.safeParse('2024-10-01T00:00:00').success).toBe(false);
  });
});
