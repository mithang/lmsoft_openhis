import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDeniedAutoColumn } from '@/lib/emr-ui-helpers';

/**
 * dot-1360 (residual dot-1356, chồng 79faa0155): hai hiển thị kỹ thuật
 * tường minh còn sót ngoài DetailList/dt — cột mã người sửa cuối ở
 * SysConfigClient và mã tổ chức rút gọn ở RealMenu — bị bỏ/ẩn, khớp
 * denylist dot-1344/1356. Consumer không cần hai trường này để thao tác:
 * SysConfig click dòng/POST chỉ dùng Mã+Giá trị, RealMenu chỉ hiển thị
 * tên tổ chức. Curated HealthCardNo (EmrRecordViews) và kh
 * (PatientFeeViews) giữ nguyên chủ đích — không đụng.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1360 — SysConfig/RealMenu strip hiển thị kỹ thuật', () => {
  it('hai trường đích nằm trong denylist dot-1344/1356', () => {
    expect(isDeniedAutoColumn('LastModifierCode')).toBe(true);
    expect(isDeniedAutoColumn('lastModifierCode')).toBe(true);
    expect(isDeniedAutoColumn('OrganizeId')).toBe(true);
    expect(isDeniedAutoColumn('organizeId')).toBe(true);
  });

  it('SysConfigClient không còn cột mã người sửa cuối, giữ Mã/Giá trị/Sửa cuối lúc + thao tác', () => {
    const src = read('src/components/SysConfigClient.tsx');
    expect(src).not.toContain('LastModifierCode');
    expect(src).not.toContain('lastModifierCode');
    expect(src).not.toContain('Người sửa cuối');
    // Cột còn lại + colSpan khớp 5 cột.
    expect(src).toContain("['Mã', 'Tên', 'Giá trị', 'Ghi chú', 'Sửa cuối lúc']");
    expect(src).toContain('colSpan={5}');
    expect(src).toContain('LastModifyTime');
    // Thao tác không phụ thuộc trường đã bỏ: click điền Mã/Giá trị, POST code/value.
    expect(src).toContain("setCode(pick(row, 'Code', 'code'))");
    expect(src).toContain("setValue(pick(row, 'Value', 'value'))");
    expect(src).toContain('JSON.stringify({ code, value })');
  });

  it('RealMenu không còn mã tổ chức rút gọn, chỉ tên tổ chức hoặc —', () => {
    const src = read('src/components/RealMenu.tsx');
    expect(src).not.toContain('organizeId');
    expect(src).not.toContain('OrganizeId');
    expect(src).not.toContain('.slice(0, 8)');
    expect(src).toContain("payload.organizeName || '—'");
    expect(src).toContain('data-testid="org-status"');
    expect(src).toContain('chỉ có');
  });

  it('curated giữ nguyên: HealthCardNo + kh PatientFeeViews không bị strip', () => {
    expect(read('src/components/EmrRecordViews.tsx')).toContain('HealthCardNo');
    expect(read('src/components/PatientFeeViews.tsx')).toMatch(/\bkh\b/);
  });
});
