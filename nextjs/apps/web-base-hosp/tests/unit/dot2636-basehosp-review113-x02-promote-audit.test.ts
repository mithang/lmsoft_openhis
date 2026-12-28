import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2636 review113 slice1 (X-02 promote audit, 184/184):
 * đối chiếu checklist promote gốc-vs-Next (views-matrix +
 * x-coverage-denominators) và sửa defect field thật còn lại.
 *
 * Defect: dot-2573 đã khóa placeholder SysChargeItem/Form.cshtml
 * cho trang thanh-toan/hang-muc-phi, nhưng hai config trùng cùng
 * form/action SysChargeItem_SubmitForm ở du-lieu-co-ban/
 * danh-muc-thu-phi + vat-tu vẫn thiếu placeholder ở 18 field
 * text/number/textarea nên BaseCrudClient mặc định
 * placeholder = nhãn (trùng nhãn, lệch gốc: gốc chỉ sfxmCode
 * "Vui lòng nhập mã", 16 ô placeholder="", sfxmmc/bz không có
 * thuộc tính placeholder).
 * Senior UI/UX tự approve (nghiên cứu charge master
 * Epic/Oracle Health, Bahmni/OpenMRS concept admin: nhãn rõ,
 * placeholder là gợi ý phân biệt nhãn, không trùng nhãn):
 * placeholder nguyên văn gốc, required/flow ghi giữ nguyên,
 * không sửa BaseCrudClient/Shell dùng chung.
 * Residual live chờ web-checker: placeholder form CommonLibrary
 * + cột Mã phòng khám Consult chưa exercised r112 (driver chưa
 * mở form/chọn khoa) — worker không tự promote X-02.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot');
const read = (root: string, rel: string) => readFileSync(join(root, rel), 'utf8');

const CHARGE_PAGES = [
  'src/app/du-lieu-co-ban/danh-muc-thu-phi/page.tsx',
  'src/app/du-lieu-co-ban/vat-tu/page.tsx',
];
// Field form text/number/textarea của SysChargeItem/Form.cshtml
// hiện ở Next; zt render checkbox nên không placeholder.
const EMPTY_PLACEHOLDER_FIELDS = [
  'sfxmmc',
  'py',
  'dj',
  'dw',
  'gg',
  'pzwh',
  'sccj',
  'gjybdm',
  'ybdm',
  'gjybmc',
  'cxjje',
  'wjdm',
  'duration',
  'px',
  'bz',
  'zfbl',
  'dwjls',
];

function fieldBody(page: string, name: string): string {
  const m = page.match(new RegExp(`\\{ name: '${name}', label: '[^']*'([^}]*)\\}`));
  expect(m, `field ${name} phải tồn tại`).not.toBeNull();
  return m![1];
}

describe('dot2636 X-02 promote audit — SysChargeItem placeholder trùng config', () => {
  it('gốc SysChargeItem/Form: chỉ sfxmCode có placeholder chữ, còn lại rỗng/không có', () => {
    const form = read(hospWeb, 'Views/SysChargeItem/Form.cshtml');
    expect(form).toContain(
      'id="sfxmCode" name="sfxmCode" type="text" class="form-control required" placeholder="Vui lòng nhập mã"',
    );
    expect(form.match(/placeholder=""/g)).toHaveLength(16);
    expect(form).not.toMatch(/id="sfxmmc"[^>]*placeholder=/);
    expect(form).not.toMatch(/<textarea id="bz"[^>]*placeholder=/);
  });

  it.each(CHARGE_PAGES)('%s: placeholder nguyên văn gốc, không trùng nhãn mặc định', (rel) => {
    const page = read(appRoot, rel);
    expect(page).toContain("submitAction: 'SysChargeItem_SubmitForm'");
    expect(fieldBody(page, 'sfxmCode')).toContain("placeholder: 'Vui lòng nhập mã'");
    for (const name of EMPTY_PLACEHOLDER_FIELDS) {
      expect(fieldBody(page, name), `${rel} ${name}`).toContain("placeholder: ''");
    }
  });

  it('checklist promote X-02: kiểm kê 184/184 + mẫu số con 184/184 trong docs', () => {
    const countCshtml = (dir: string): number =>
      readdirSync(dir, { withFileTypes: true }).reduce(
        (n, e) =>
          n +
          (e.isDirectory() ? countCshtml(join(dir, e.name)) : e.name.endsWith('.cshtml') ? 1 : 0),
        0,
      );
    expect(countCshtml(hospWeb)).toBe(184);
    const matrix = read(appRoot, 'docs/views-matrix.md');
    expect(matrix.match(/^\| `Newtouch/gm)).toHaveLength(184);
    expect(matrix).toContain('## X-02 họ Shared/Dead/Blocked');
    const denominators = read(appRoot, 'docs/x-coverage-denominators.md');
    expect(denominators).toContain('field-audit nêu đích danh 184/184');
    expect(denominators).toContain('Tiêu chí promote X-02');
    // Residual live r112 chưa exercised — không tự promote.
    expect(existsSync(join(appRoot, 'src/components/CommonLibraryTabs.tsx'))).toBe(true);
    expect(read(appRoot, 'src/app/he-thong/tu-van/ConsultClient.tsx')).toContain('Mã phòng khám');
  });
});
