import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { JZLX_LABELS, ZFXZ_LABELS, jzlxLabel, zfxzLabel } from '@/lib/code-labels';
import { cellDisplayValue } from '@/components/BaseCrudClient';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1427 BaseWeb mã residual zfxz/jzlx/dllx + Users organizeName rỗng', () => {
  it('zfxz 0-6 theo formatter gốc SysMedicine/SysChargeItem + EnumZiFuXingZhi; lạ/rỗng trung thực', () => {
    expect(zfxzLabel('0')).toBe('Được thanh toán');
    expect(zfxzLabel(1)).toBe('Tự trả');
    expect(zfxzLabel('2')).toBe('Tự trả theo loại');
    expect(zfxzLabel('3')).toBe('Tự túc hoàn toàn');
    expect(zfxzLabel('4')).toBe('Loại A');
    expect(zfxzLabel('5')).toBe('Loại B');
    expect(zfxzLabel('6')).toBe('Loại C');
    expect(zfxzLabel('9')).toBe('9');
    expect(zfxzLabel('')).toBe('—');
    expect(zfxzLabel(null)).toBe('—');
  });

  it('jzlx 1/2 theo EnumBQJZQZ/form gốc; 0 mâu thuẫn nguồn giữ mã', () => {
    expect(jzlxLabel('1')).toBe('Làm tròn theo ngày');
    expect(jzlxLabel('2')).toBe('Làm tròn theo lần');
    expect(jzlxLabel('0')).toBe('0');
    expect(JZLX_LABELS).not.toHaveProperty('0');
    expect(jzlxLabel(null)).toBe('—');
  });

  it('bảng thuốc: valueLabels zfxz chỉ hiển thị, select payload giữ value 1/4/5/6', () => {
    expect(cellDisplayValue({ name: 'zfxz', valueLabels: ZFXZ_LABELS }, '4')).toBe('Loại A');
    expect(cellDisplayValue({ name: 'zfxz', valueLabels: ZFXZ_LABELS }, '0')).toBe('Được thanh toán');
    expect(cellDisplayValue({ name: 'zfxz', valueLabels: ZFXZ_LABELS }, '9')).toBe('9');
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    for (const v of ['1', '4', '5', '6']) expect(page).toContain(`{ value: '${v}', label:`);
    expect(page).toContain("valueLabels: { '0': 'Được thanh toán'");
  });

  it('chi tiết dùng helper + nhãn gốc; dllx là Name sẵn không map; mã chưa lookup ghi (mã)', () => {
    const med = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain("label: 'Loại ghi sổ khu bệnh', value: jzlxLabel(row.jzlx)");
    expect(med).not.toContain('Loại kê đơn');
    expect(med).toContain('value: zfxzLabel(row.zfxz)');
    // dot-1506: 4 mã đầu đã lookup tên thật (khóa ở test dot-1506),
    // chỉ ypcd không nguồn tên còn "(mã)".
    for (const l of ['Dạng bào chế (mã)', 'Nhóm thuốc (mã)', 'Đường dùng (mã)', 'Phân loại thuốc (mã)'])
      expect(med).not.toContain(l);
    expect(med).toContain('Xuất xứ (mã)');
    const chg = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(chg).toContain('value: zfxzLabel(row.zfxz)');
    expect(chg).toContain("label: 'Loại hạng mục', value: fmtDetail(row.dllx)");
    expect(read('src/components/ChargeFeeBrowse.tsx')).toContain(
      "{ key: 'dllx', label: 'Loại hạng mục', field: 'dllx' }",
    );
  });

  it("Users/UserDetail organizeName ''/khoảng trắng -> '—' (mô phỏng biểu thức thật)", () => {
    const render = (organizeName: string | null) => organizeName?.trim() || '—';
    expect(render('')).toBe('—');
    expect(render('   ')).toBe('—');
    expect(render(null)).toBe('—');
    expect(render('Bệnh viện A')).toBe('Bệnh viện A');
    // Vòng 30 S2: chip tổ chức premium, trống vẫn '—'.
    expect(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx')).toContain(
      'r.organizeName?.trim() ? (',
    );
    expect(read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx')).toContain(
      "row.organizeName?.trim() || '— (dữ liệu gốc trống",
    );
  });
});
