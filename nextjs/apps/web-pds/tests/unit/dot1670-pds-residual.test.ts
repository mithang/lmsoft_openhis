import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1670 fix-forward bắt buộc từ verify dot-1661 CONDITIONAL
 * (stacked dot-1665): ParityPanel trước đây chỉ render option rỗng
 * khi giá trị đang rỗng, nên chọn một phân loại xong 'Tất cả phân
 * loại' (ypflCode danh-muc-he-thong) biến mất — không quay lại bỏ
 * lọc được nếu không reload, trong khi gốc SysMedicine/Index xóa
 * trắng ypflMc là gửi ypflCode='' bỏ lọc ngay. Cùng pattern fybm
 * chuyen-kho dot-1630 ('Tất cả nhà thuốc phát').
 * Fix: khai emptyOptionLabel thì option rỗng luôn hiện bất kể giá
 * trị hiện tại; không khai (rkbm xuat-kho bắt buộc dot-1603) giữ
 * 'Vui lòng chọn' chỉ khi đang rỗng. Không đụng Shell/HO71/#106.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Mirror đúng điều kiện render trong ParityPanel (ghim literal ở dưới).
const showEmptyOption = (
  emptyOptionLabel: string | undefined,
  value: string,
  staticOptions: { value: string }[] | undefined,
) =>
  Boolean(emptyOptionLabel || !value) &&
  !(staticOptions ?? []).some((o) => o.value === '');

describe('dot-1670 ParityPanel option rỗng emptyOptionLabel luôn hiện', () => {
  it('ghim điều kiện render mới, giữ literal dot1603/dot1630', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain("(f.emptyOptionLabel || !(filters[f.name] ?? '')) &&");
    expect(panel).toContain("!(f.options ?? []).some((o) => o.value === '')");
    expect(panel).toContain(
      `<option value="">{f.emptyOptionLabel ?? 'Vui lòng chọn'}</option>`,
    );
    // Điều kiện cũ (chỉ hiện khi đang rỗng) không còn.
    expect(panel).not.toContain(") : !(filters[f.name] ?? '') &&");
  });

  it('truth-table: Tất cả… quay lại được, rkbm bắt buộc giữ nguyên', () => {
    // ypflCode/fybm: rỗng hiện, đã chọn vẫn hiện để bỏ lọc.
    expect(showEmptyOption('Tất cả phân loại', '', undefined)).toBe(true);
    expect(showEmptyOption('Tất cả phân loại', 'PL01', undefined)).toBe(true);
    expect(showEmptyOption('Tất cả nhà thuốc phát', '', undefined)).toBe(true);
    expect(showEmptyOption('Tất cả nhà thuốc phát', 'K01', undefined)).toBe(true);
    // rkbm không khai emptyOptionLabel: 'Vui lòng chọn' chỉ khi rỗng.
    expect(showEmptyOption(undefined, '', undefined)).toBe(true);
    expect(showEmptyOption(undefined, 'K02', undefined)).toBe(false);
    // Options tĩnh đã có value '' (zt/ffzt 'Tất cả'): không trùng option.
    expect(showEmptyOption(undefined, '', [{ value: '' }, { value: '1' }])).toBe(false);
    expect(showEmptyOption('Tất cả', '1', [{ value: '' }, { value: '1' }])).toBe(false);
  });

  it('hai filter khai emptyOptionLabel + rkbm bắt buộc không khai', () => {
    expect(readApp('src/app/danh-muc-he-thong/page.tsx')).toContain(
      "emptyOptionLabel: 'Tất cả phân loại', emptyOptionsLabel: 'Chưa có phân loại thuốc'",
    );
    expect(readApp('src/app/chuyen-kho/page.tsx')).toContain(
      "{ name: 'fybm', label: 'Nhà thuốc phát thuốc', ...YFBM_OPTIONS, emptyOptionLabel: 'Tất cả nhà thuốc phát' }",
    );
    const xuatKho = readApp('src/app/xuat-kho/page.tsx');
    const rkbmFilter = xuatKho
      .split('\n')
      .find((l) => l.includes("{ name: 'rkbm', label: 'Nhà thuốc đích', optionsEndpoint:"));
    expect(rkbmFilter).toBeTruthy();
    expect(rkbmFilter).not.toContain('emptyOptionLabel');
  });

  it('không hồi quy panel hideSearch/searchParam dot-1653 + zt/ffzt tĩnh', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      "if (!config.hideSearch && (config.paged || config.searchParam)) params[config.searchParam ?? 'keyword'] = kw;",
    );
    expect(panel).toContain("const q = config.searchParam ? '' : foldSearchText(kw.trim());");
    // zt/ffzt option '' tĩnh giữ nguyên (điều kiện some() chặn trùng).
    expect(readApp('src/app/danh-muc-he-thong/page.tsx')).toContain(
      "{ value: '', label: 'Tất cả' }, { value: '0', label: 'Không hiệu lực' },",
    );
    expect(readApp('src/app/chuyen-kho/page.tsx')).toContain(
      "{ value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },",
    );
  });
});
