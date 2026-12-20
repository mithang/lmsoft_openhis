import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1825 Sett residual (stacked dot-1819 74e96a4b2, base V2.2
 * 544f734ca; dot-1819-verify-report.md xuat hien truoc commit: PASS
 * tinh, khong fix-forward bat buoc — UsersClient consumer da trim
 * duoc ghi khong phai loi cung ho, vong nay chi chuan hoa state). Residual cung ho trim-blank dot-1819/1810 con
 * sot sau khi ra het form/search: SettParityPanel Section run(values)
 * gui field keyword nguyen van (54 section tra cuu dung field keyword)
 * nen tu khoa toan khoang trang thanh khoa that gui xuong Sett.API
 * (rong gia) va quanh khoang trang khong khop — SelectorBlock trong
 * cung file va moi search khac cua portal deu trim keyword; chi trim
 * dung field keyword, field ghi tien/BHYT/khoa khac giu nguyen payload.
 * UsersClient la board thu 3 con setAppliedKeyword(keyword) chua trim
 * nhu QueueBoard/CashierDesk dot-1819 (noi dung da trim khi gui/hien
 * nen chi chuan hoa state, het tai lai thua). DepartmentCatalog nut
 * Xoa tim kiem hien ca khi tu khoa toan khoang trang du foldVi trim
 * nen khong loc gi. Khoa/tu khoa that, URL, payload khac khong doi.
 * Residual ghi parent: catalogue select-* denylist, svcOrganizeId,
 * formatCellValue package, hosp-api token/code/msg type.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1825 SettParityPanel keyword trim, payload khac giu', () => {
  const s = src('src/components/SettParityPanel.tsx');
  it('run trim dung field keyword truoc callParity', () => {
    expect(s).toContain('async (rawParams: Record<string, unknown>): Promise<boolean> => {');
    expect(s).toContain("typeof rawParams.keyword === 'string'");
    expect(s).toContain('? { ...rawParams, keyword: rawParams.keyword.trim() }');
    expect(s).toContain('const json = await callParity(section.action, params);');
    expect(s).toContain('setSubmitted(params);');
  });
  it('call site run(values) va selector keyword trim giu nguyen', () => {
    expect(s).toContain('await run(values);');
    expect(s).toContain('void run(values).finally(() => {');
    expect(s).toContain('if (await run(values)) setMsg(actionMsg);');
    expect(s).toContain('const kw = keyword.trim();');
    expect(s).toContain("keyword: selector.loadAll ? '' : kw,");
  });
  it('replica: keyword trang thanh rong, quanh trang trim, field khac nguyen', () => {
    const norm = (rawParams: Record<string, unknown>) =>
      typeof rawParams.keyword === 'string'
        ? { ...rawParams, keyword: rawParams.keyword.trim() }
        : rawParams;
    expect(norm({ keyword: '   ' })).toEqual({ keyword: '' });
    expect(norm({ keyword: ' 2410120860003 ', jsnm: ' 123 ' })).toEqual({
      keyword: '2410120860003',
      jsnm: ' 123 ',
    });
    expect(norm({ jsnm: '123' })).toEqual({ jsnm: '123' });
    expect(norm({ keyword: '' })).toEqual({ keyword: '' });
  });
});

describe('dot-1825 UsersClient appliedKeyword + DepartmentCatalog nut xoa', () => {
  it('UsersClient setAppliedKeyword(keyword.trim()), gui/hien giu', () => {
    const s = src('src/app/nguoi-dung/UsersClient.tsx');
    expect(s).toContain('setAppliedKeyword(keyword.trim());');
    expect(s).not.toContain('setAppliedKeyword(keyword);');
    expect(s).toContain("if (appliedKeyword.trim()) params.set('keyword', appliedKeyword.trim());");
    expect(s).toContain('/api/nguoi-dung?');
  });
  it('DepartmentCatalog nut Xoa chi khi tu khoa that', () => {
    const s = src('src/components/DepartmentCatalog.tsx');
    expect(s).toContain('{keyword.trim() && (');
    expect(s).not.toContain('{keyword && (');
    expect(s).toContain('Xóa tìm kiếm');
    expect(s).toContain('searchDepartments(rows, keyword)');
  });
  it('replica tu khoa trang: cu truthy, moi rong', () => {
    expect(Boolean('   ')).toBe(true);
    expect('   '.trim()).toBe('');
    expect(' KS01 '.trim()).toBe('KS01');
  });
});
