import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isInvertedDateRange } from '@/lib/date-param';
import { decimalIntParam, isCanonicalIntParam, isCanonicalPositiveId } from '@/lib/int-param';

/**
 * dot-1676 MRQC residual (stacked dot-1668):
 * A. cham-diem GET bllx/zyh vắng/rỗng gửi mã trống lên gốc (bảng rỗng
 *    giả, loadedFor rỗng rồi Lưu mới 400; POST đã đòi không trống).
 * B. hang-muc id qua Number(): '0x9'=9/'1e2'=100/' 9'/'+9' qua, id
 *    vượt miền an toàn mất chính xác — DELETE xóa nhầm dòng.
 * C. Phân trang z.coerce: ''/' '=0, '0x10'=16, '1e2'=100.
 * D. nhom-drg batch lạ lặng lẽ rơi về nhóm đơn; batch=1 kèm zyh bỏ
 *    qua zyh im lặng (như tyzkxm dot-1668).
 * E. Khoảng ksrq/jsrq hiệu lực ngược (5 route) lên gốc trả rỗng khó
 *    hiểu như không có dữ liệu.
 * Không đổi apiPath/payload hợp lệ/mặc định khi vắng param; không đụng
 * Sfzh/HealthCardNo policy, mặc định yzlx cq, ManageBrowse wording.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1676 A: cham-diem GET đòi bllx/zyh không trống', () => {
  const route = read('app/api/qc/cham-diem/route.ts');
  const client = read('components/ChamDiemClient.tsx');

  it('BFF chặn 400 trước khi gọi gốc, cả nhánh tyzkxm', () => {
    expect(route).toContain("if (!bllx || (tyzkxm !== '1' && !zyh)) {"); // dot-1827 bllx/zyh da trim truoc
    expect(route).toContain("error: 'Thiếu mã loại mẫu bệnh án hoặc số nhập viện'");
    expect(route).not.toContain("getScoreData(sp.get('bllx') ?? '', sp.get('zyh') ?? '', organizeId)");
    expect(route).toContain('await getTyzkxm(bllx,');
    expect(route).toContain('await getScoreData(bllx, zyh, organizeId)');
  });

  it('client chặn trước fetch kèm hướng dẫn, không loadedFor rỗng', () => {
    expect(client).toContain('if (!requested.bllx.trim() || !requested.zyh.trim()) {');
    expect(client).toContain(
      "setLoadError('Vui lòng chọn loại mẫu bệnh án và nhập số nhập viện trước khi tải bảng chấm điểm')",
    );
  });
});

describe('dot-1676 B: hang-muc id thập phân chuẩn', () => {
  const route = read('app/api/qc/hang-muc/route.ts');

  it('GET/DELETE dùng isCanonicalPositiveId, id rỗng GET giữ danh sách', () => {
    expect(route).toContain("import { isCanonicalPositiveId } from '@/lib/int-param';");
    expect(route).toContain('if (id && !isCanonicalPositiveId(id)) {');
    expect(route).toContain('if (!isCanonicalPositiveId(idRaw)) {');
    expect(route).toContain('await deleteQcItem(Number(idRaw),');
    expect(route).not.toContain('Number.isInteger(Number(id))');
  });

  it('hành vi thật: chuẩn qua, hex/khoa học/khoảng trắng/mất chính xác chặn', () => {
    expect(isCanonicalPositiveId('9')).toBe(true);
    expect(isCanonicalPositiveId('09')).toBe(true);
    for (const bad of ['', '0', '0x9', '1e2', ' 9', '+9', '9.0', '-2', 'abc', '9007199254740993']) {
      expect(isCanonicalPositiveId(bad)).toBe(false);
    }
  });
});

describe('dot-1676 C: phân trang thập phân chuẩn', () => {
  it('nguoi-dung/don-xin không còn z.coerce, mặc định giữ nguyên', () => {
    const users = read('app/api/nguoi-dung/route.ts');
    const donXin = read('app/api/qc/don-xin/route.ts');
    expect(users).toContain("offset: decimalIntParam(0).default('0'),"); // dot-1993 default chuỗi, vắng param không 400
    expect(users).toContain("limit: decimalIntParam(1, 100).default('20'),");
    expect(donXin).toContain('page: decimalIntParam(1).optional(),');
    expect(donXin).toContain('rows: decimalIntParam(1, 200).optional(),');
    expect(users).not.toContain('z.coerce.'); // dot-1993: 'z.coerce' còn trong comment giải thích, khóa dạng dùng thật z.coerce.<type>
    expect(donXin).not.toContain('z.coerce.');
  });

  it('hành vi thật decimalIntParam: biên + dạng lạ', () => {
    expect(decimalIntParam(0).safeParse('0')).toMatchObject({ success: true, data: 0 });
    expect(decimalIntParam(1, 100).safeParse('100')).toMatchObject({ success: true, data: 100 });
    expect(decimalIntParam(1, 100).safeParse('101').success).toBe(false);
    expect(decimalIntParam(1).safeParse('0').success).toBe(false);
    for (const bad of ['', ' ', '0x10', '1e2', '+1', '1.0', '-1', 'abc']) {
      expect(decimalIntParam(0).safeParse(bad).success).toBe(false);
    }
    expect(isCanonicalIntParam('9007199254740993')).toBe(false);
  });
});

describe('dot-1676 D: nhom-drg batch chỉ 1 hoặc vắng', () => {
  const route = read('app/api/qc/nhom-drg/route.ts');

  it('batch lạ / batch=1 kèm zyh là 400, client cũ giữ nguyên', () => {
    expect(route).toContain(
      "if ((batch !== null && batch !== '1') || (batch === '1' && sp.get('zyh') !== null)) {",
    );
    expect(route).toContain("if (batch === '1') {");
    expect(route).not.toContain("if (sp.get('batch') === '1') {");
  });
});

describe('dot-1676 E: khoảng ngày hiệu lực ngược là 400 (5 route)', () => {
  const routes = [
    'app/api/qc/benh-nhan-trung-tam/route.ts',
    'app/api/qc/patients/route.ts',
    'app/api/qc/can-lam-sang/route.ts',
    'app/api/qc/don-xin/route.ts',
    'app/api/qc/thong-bao/da-gui/route.ts',
  ];

  it('cả 5 route kiểm isInvertedDateRange trên khoảng hiệu lực', () => {
    for (const p of routes) {
      const route = read(p);
      expect(route).toContain('isInvertedDateRange(ksrq, jsrq)');
      expect(route).toContain("error: 'Từ ngày phải trước hoặc bằng Đến ngày' }, { status: 400 }");
    }
  });

  it('hành vi thật: ngược chặn, bằng/trước qua', () => {
    expect(isInvertedDateRange('2024-12-31 00:00:00', '2024-10-01 23:59:59')).toBe(true);
    expect(isInvertedDateRange('2025-06-01 00:00:00', '2024-12-31 23:59:59')).toBe(true);
    expect(isInvertedDateRange('2024-10-01 00:00:00', '2024-12-31 23:59:59')).toBe(false);
    expect(isInvertedDateRange('2024-10-01 00:00:00', '2024-10-01 23:59:59')).toBe(false);
  });
});
