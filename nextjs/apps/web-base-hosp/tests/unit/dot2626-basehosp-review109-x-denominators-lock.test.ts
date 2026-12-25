import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2626 (review109 slice3, X-02/X-21/X-22/X-23): residual của
 * bốn mục cross-cutting này trong ma trận verify386 đều là
 * "chưa đối chiếu từng view/form/entity" — không có mẫu số con
 * nên không đo được còn bao nhiêu. Slice này KHÔNG sửa src,
 * không login/DB: quét code/test/docs thật tại base V2.2
 * 925bc8f7b, lập docs/x-coverage-denominators.md với mẫu số
 * con đo được (view/form/entity đã phủ / tổng), danh sách còn
 * lại từng mục và tiêu chí promote 100%.
 *
 * Senior tự approve định nghĩa (Planning → Review): ba tầng
 * bằng chứng không trộn — kiểm kê (mọi view/page/action có
 * phân loại), khóa tĩnh (nêu đích danh trong field-audit/lock
 * test hoặc validator nối dispatch), live/strict (web thật,
 * probe invalid-only, ghi đảo ngược parent duyệt). Tử số "đã
 * phủ" chỉ là tầng khóa tĩnh; live chưa đo trong repo thì ghi
 * chưa đo, không bịa phần trăm, không tự promote mục X nào.
 *
 * Test này quét lại mọi số đếm trong doc: nếu một slice sau
 * đóng thêm họ view/form/action mà chưa cập nhật doc + số ở
 * đây, test đỏ để buộc cập nhật mẫu số.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const hospWeb = join(
  repoRoot,
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web',
);
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function walk(dir: string, ext: RegExp): string[] {
  return readdirSync(dir)
    .flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return walk(path, ext);
      return ext.test(name) ? [path] : [];
    })
    .sort();
}

const srcFiles = walk(join(appRoot, 'src'), /\.(ts|tsx)$/);
const srcText = new Map(
  srcFiles.map((p) => [relative(appRoot, p), readFileSync(p, 'utf8')]),
);
const doc = read('docs/x-coverage-denominators.md');

/** Action ghi thật từ allowlist BASE_WRITE_ACTIONS. */
function writeActions(): string[] {
  const section = read('src/lib/base-actions.ts').split(
    'BASE_WRITE_ACTIONS',
  )[1];
  return [...section.matchAll(/'([A-Za-z0-9_]+)':\s*'[a-z]+'/g)].map(
    (m) => m[1],
  );
}

/**
 * Action nằm trong khối `if (...)` ngay trước lời gọi validator
 * trong base-bff.ts (dispatch thật, không tính nhắc trong
 * comment/import).
 */
function dispatchBlockActions(fn: string, writes: Set<string>): string[] {
  const bff = read('src/lib/base-bff.ts');
  const out: string[] = [];
  for (const m of bff.matchAll(new RegExp(`\\b${fn}\\(`, 'g'))) {
    const start = bff.lastIndexOf('\n    if (', m.index);
    const seg = bff.slice(start, m.index);
    for (const a of seg.matchAll(/action === '([A-Za-z0-9_]+)'/g)) {
      if (writes.has(a[1])) out.push(a[1]);
    }
  }
  return out;
}

describe('dot-2626 review109 X-02/X-21/X-22/X-23 denominators lock', () => {
  it('X-02: 184 cshtml kiểm kê đủ bucket, field-audit nêu đích danh 184/184, còn 0 view chưa nêu (dot-2627 + dot-2631)', () => {
    const cshtml = walk(hospWeb, /\.cshtml$/).map((p) =>
      relative(hospWeb, p),
    );
    expect(cshtml).toHaveLength(184);
    expect(cshtml.filter((p) => p.startsWith('Views/'))).toHaveLength(131);
    expect(cshtml.filter((p) => p.startsWith('Areas/'))).toHaveLength(53);
    const byName = (name: string) =>
      cshtml.filter((p) => basename(p) === name).length;
    expect(byName('Index.cshtml')).toBe(66);
    expect(byName('Form.cshtml')).toBe(51);
    expect(byName('Details.cshtml')).toBe(8);
    expect(cshtml.filter((p) => basename(p).startsWith('_'))).toHaveLength(16);

    const viewsMatrix = read('docs/views-matrix.md');
    const main = viewsMatrix.split('## X-02 họ')[0];
    const cls = new Map<string, string>();
    for (const m of main.matchAll(
      /\| `Newtouch\.HIS\.Base\/Newtouch\.HIS\.Base\.HOSP\.Web\/([^`]+)` \| ([A-Z-]+) \|/g,
    )) {
      cls.set(m[1], m[2]);
    }
    expect(cls.size).toBe(184);
    const bucket = (name: string) =>
      [...cls.values()].filter((v) => v === name).length;
    expect(bucket('PASS-REDIRECT')).toBe(126);
    expect(bucket('PARTIAL-ROUTE')).toBe(25);
    expect(bucket('DETAILS')).toBe(7);
    expect(bucket('SHARED')).toBe(16);
    expect(bucket('DEAD-AT-ORIGIN')).toBe(9);
    expect(bucket('BLOCKED')).toBe(1);

    // Giải quyết tham chiếu view rút gọn về file thật duy nhất;
    // mơ hồ/không giải quyết được thì không tính đã phủ.
    const relSet = new Set(cshtml);
    const resolve = (raw: string): string[] => {
      const r = raw
        .trim()
        .replace('${AREAS}', 'Areas/PharmacyDrugStorage/Views')
        .replace('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/', '');
      if (r.includes('${')) return [];
      if (relSet.has(r)) return [r];
      const area = r.match(/^(Areas\/[^/]+)\/(.+)$/);
      if (area && !area[2].startsWith('Views/')) {
        const cand = `${area[1]}/Views/${area[2]}`;
        if (relSet.has(cand)) return [cand];
      }
      const suffix = cshtml.filter((p) => p.endsWith(`/${r}`));
      return suffix.length === 1 ? suffix : [];
    };
    const covered = new Set<string>();
    const fieldSections = viewsMatrix.slice(
      viewsMatrix.indexOf('## X-02 họ'),
    );
    expect(fieldSections.match(/^## X-02 họ/gm)).toHaveLength(15);
    for (const m of fieldSections.matchAll(/`([^`]+\.cshtml)`/g)) {
      for (const p of resolve(m[1])) covered.add(p);
    }
    const viewTests = walk(join(appRoot, 'tests/unit'), /views-fields\.test\.ts$/);
    expect(viewTests).toHaveLength(16);
    for (const t of viewTests) {
      const text = readFileSync(t, 'utf8');
      for (const m of text.matchAll(/['"`]([^'"`]+\.cshtml)['"`]/g)) {
        for (const p of resolve(m[1])) covered.add(p);
      }
    }
    expect(covered.size).toBe(184);
    const coveredByName = (name: string) =>
      [...covered].filter((p) => basename(p) === name).length;
    expect(coveredByName('Index.cshtml')).toBe(66);
    expect(coveredByName('Form.cshtml')).toBe(51);
    expect(coveredByName('Details.cshtml')).toBe(8);

    const remaining = cshtml.filter((p) => !covered.has(p));
    expect(remaining).toHaveLength(0);
    const actionable = remaining.filter((p) =>
      ['PASS-REDIRECT', 'PARTIAL-ROUTE', 'DETAILS'].includes(cls.get(p)!),
    );
    expect(actionable).toHaveLength(0);
    expect(remaining.length - actionable.length).toBe(0);
    // Mọi view còn lại đều có tên trong doc (hàng đợi đo được).
    for (const p of remaining) expect(doc).toContain(p);
    for (const needle of ['184/184', '22/22', '0 view chưa nêu']) {
      expect(doc).toContain(needle);
    }
  });

  it('X-21: 68 page/ma trận/title, th scope 123/123, bảng có tên 26/26, form aria-invalid 17/40 triage 28/28 còn 23 phân loại', () => {
    const pages = walk(join(appRoot, 'src/app'), /^page\.tsx$/);
    expect(pages).toHaveLength(68);
    expect(
      pages.filter((p) =>
        readFileSync(p, 'utf8').includes('export const metadata'),
      ),
    ).toHaveLength(68);
    const a11y = read('docs/a11y-responsive-matrix.md');
    const pageSection = a11y.slice(a11y.indexOf('## Ma trận trang'));
    expect(
      pageSection.split('\n').filter((l) => l.startsWith('| /')),
    ).toHaveLength(68);
    expect(walk(join(appRoot, 'tests/unit'), /a11y.*\.test\.ts$/)).toHaveLength(
      13,
    );

    const tsx = [...srcText.entries()].filter(([p]) => p.endsWith('.tsx'));
    const allTsx = tsx.map(([, t]) => t).join('\n');
    expect(allTsx.match(/<th[\s>]/g)).toHaveLength(123);
    expect(allTsx.match(/<th[^>]*scope=/g)).toHaveLength(123);
    let tables = 0;
    let namedTables = 0;
    for (const [, text] of tsx) {
      for (const m of text.matchAll(/<table\b[^>]*>(.{0,300})/gs)) {
        tables += 1;
        if (
          m[0].includes('aria-label') ||
          m[0].includes('aria-labelledby') ||
          m[1].includes('<caption')
        ) {
          namedTables += 1;
        }
      }
    }
    expect(tables).toBe(26);
    expect(namedTables).toBe(26);

    const formFiles = tsx.filter(([, t]) =>
      /<(input|select|textarea)[\s>]/.test(t),
    );
    expect(formFiles).toHaveLength(40);
    const withAriaInvalid = formFiles.filter(([, t]) =>
      t.includes('aria-invalid'),
    );
    expect(withAriaInvalid).toHaveLength(17);
    const remaining = formFiles
      .filter(([, t]) => !t.includes('aria-invalid'))
      .map(([p]) => p);
    expect(remaining).toHaveLength(23);
    for (const p of remaining) expect(doc).toContain(p);
    // Live toàn trang ghi chưa đo, không khai tử số từ shots cũ.
    for (const needle of ['17/40', 'triage 28/28', '136 lượt', 'chưa đo trong repo']) {
      expect(doc).toContain(needle);
    }
  });

  it('X-22: 100 action ghi có validator dispatch 100/100, strict 83/100, SubmitForm strict 48/48 còn 17 (dot-2630 + dot-2633 slice1 review112)', () => {
  it('X-22: 100 action ghi có validator dispatch 100/100, strict 85/100, SubmitForm strict 48/48 còn 15 (dot-2630/2634)', () => {
  it('X-22: 100 action ghi có validator dispatch 100/100, strict 82/100, SubmitForm strict 48/48 còn 18 (dot-2630 + dot-2635 slice3)', () => {
    const writes = writeActions();
    expect(writes).toHaveLength(100);
    const submitForms = writes.filter((a) => a.includes('SubmitForm'));
    expect(submitForms).toHaveLength(48);

    // Tầng một: mọi action ghi nằm trong khối điều kiện gọi
    // một validate* trong base-bff (cửa sổ 3000 ký tự trước
    // lời gọi, như quét tay trong doc).
    const bff = read('src/lib/base-bff.ts');
    const tier1 = new Set<string>();
    for (const m of bff.matchAll(/validate\w+\(/g)) {
      const window = bff.slice(Math.max(0, m.index - 3000), m.index);
      for (const a of window.matchAll(/action === '([A-Za-z0-9_]+)'/g)) {
        tier1.add(a[1]);
      }
    }
    expect(writes.filter((a) => !tier1.has(a))).toEqual([]);

    // Tầng strict: 8 validator *-audit-submit + 5 validator
    // generic đã khóa allowlist/cắt audit-identity + dot-2629
    // bulk catalog-submit-strict 18 SubmitForm họ danh mục +
    // dot-2630 bulk core-submit-strict 21 SubmitForm còn lại +
    // dot-2633 review112 slice1 relation-delete-export-strict
    // 8 action (3 DeleteForm + DeptWard + 3 Staff relation +
    // Export); 17 còn lại thuộc 2 slice kia, parent union.
    // dot-2634 relation-project-strict 10 action quan hệ/dự
    // án/mật khẩu cá nhân (75 -> 85, còn 15).
    // dot-2635 review112 slice3 pharmacy-write-strict 7 action
    // họ thuốc/ủy quyền (riêng slice3 75 -> 82, parent union
    // 3 slice hướng 100/100).
    expect(
      walk(join(appRoot, 'src/lib'), /-audit-submit\.ts$/),
    ).toHaveLength(8);
    const writeSet = new Set(writes);
    const strict = new Set<string>();
    for (const fn of [
      'validatePharmacyWindowAuditWrite',
      'validateDutyAuditWrite',
      'validateProductUnitAuditWrite',
      'validateProductTypeAuditWrite',
      'validateProductCrkfsAuditWrite',
      'validateWardAuditWrite',
      'validateSysGlobalConfigAuditWrite',
      'validateSysChargeItemAuditWrite',
      'validateReportManagementWrite',
      'validateConsultWrite',
      'validateAuthOrganizeWrite',
      'validateDeleteFormWrite',
      'validateDeptUserWrite',
      'validateCatalogSubmitStrict',
      'validateCoreSubmitStrict',
      'validateRelationDeleteExportStrict',
    ]) {
      for (const a of dispatchBlockActions(fn, writeSet)) strict.add(a);
    }
    expect(strict.size).toBe(83);
    expect(submitForms.filter((a) => strict.has(a))).toHaveLength(48);
    const remaining = writes.filter((a) => !strict.has(a));
    expect(remaining).toHaveLength(17);
      'validateRelationProjectStrict',
    ]) {
      for (const a of dispatchBlockActions(fn, writeSet)) strict.add(a);
    }
    expect(strict.size).toBe(85);
    expect(submitForms.filter((a) => strict.has(a))).toHaveLength(48);
    const remaining = writes.filter((a) => !strict.has(a));
    expect(remaining).toHaveLength(15);
      'validatePharmacyWriteStrict',
    ]) {
      for (const a of dispatchBlockActions(fn, writeSet)) strict.add(a);
    }
    expect(strict.size).toBe(82);
    expect(submitForms.filter((a) => strict.has(a))).toHaveLength(48);
    const remaining = writes.filter((a) => !strict.has(a));
    expect(remaining).toHaveLength(18);
    expect(remaining.filter((a) => a.includes('SubmitForm'))).toHaveLength(0);
    expect(remaining.filter((a) => a.endsWith('_DeleteForm'))).toHaveLength(0);
    for (const a of remaining) expect(doc).toContain(a);

    // Số hỗ trợ trong doc.
    const validateExports = [...srcText.values()].reduce(
      (n, t) => n + (t.match(/export (?:async )?function validate\w+/g)?.length ?? 0),
      0,
    );
    expect(validateExports).toBe(126);
    expect(walk(join(appRoot, 'src/lib'), /submit.*\.ts$/)).toHaveLength(43);
    expect(
      walk(join(appRoot, 'tests/unit'), /validation-audit.*\.test\.ts$/),
    ).toHaveLength(17);
    const appComp = [...srcText.entries()].filter(
      ([p]) => p.startsWith('src/app/') || p.startsWith('src/components/'),
    );
    const countIn = (pat: RegExp) =>
      appComp.reduce((n, [, t]) => n + (t.match(pat)?.length ?? 0), 0);
    expect(countIn(/required:\s*true/g)).toBe(283);
    expect(countIn(/optionsAction/g)).toBe(79);
    expect(countIn(/dictCode/g)).toBe(33);
    for (const needle of ['100/100', '83/100', '48/48', '17 action']) {
    for (const needle of ['100/100', '85/100', '48/48', '15 action']) {
    for (const needle of ['100/100', '82/100', '48/48', '18 action']) {
      expect(doc).toContain(needle);
    }
  });

  it('X-23: cột audit page.tsx 38/một phần 6/không 24, hiển thị thật 41/8/19 triage 31/31 (dot-2632), 184 cấu hình cột, auditShape 39', () => {
    const pages = walk(join(appRoot, 'src/app'), /^page\.tsx$/);
    const auditCols = [
      'CreatorCode',
      'LastModifierCode',
      'CreateTime',
      'LastModifyTime',
    ];
    let full = 0;
    let partial = 0;
    let none = 0;
    for (const p of pages) {
      const text = readFileSync(p, 'utf8');
      const cols = auditCols.filter((c) => text.includes(`name: '${c}'`));
      if (cols.length === 4) full += 1;
      else if (cols.length > 0) partial += 1;
      else none += 1;
    }
    // dot-2632: Staff thêm 4 cột (37->38 đủ); hiển thị thật cộng
    // client component 3 đủ + 2 một phần = 41/8/19, khóa dot2632.
    expect([full, partial, none]).toEqual([38, 6, 24]);

    const colCount = (c: string) =>
      [...srcText.values()].reduce(
        (n, t) => n + (t.match(new RegExp(`name:\\s*'${c}'`, 'g'))?.length ?? 0),
        0,
      );
    expect(colCount('CreateTime')).toBe(49);
    expect(colCount('LastModifyTime')).toBe(48);
    expect(colCount('CreatorCode')).toBe(44);
    expect(colCount('LastModifierCode')).toBe(43);
    expect(
      read('src/lib/base-api.ts').match(/\.\.\.auditShape/g),
    ).toHaveLength(39);
    for (const needle of ['41/68', '8/68', '19/68', 'triage 31/31']) {
      expect(doc).toContain(needle);
    }
  });

  it('doc trung thực: bốn mục giữ PARTIAL, có tiêu chí promote từng mục, không khai PASS toàn mục', () => {
    for (const x of ['X-02', 'X-21', 'X-22', 'X-23']) {
      expect(doc).toContain(`Tiêu chí promote ${x}`);
    }
    expect(doc).toContain('cả bốn vẫn PARTIAL');
    expect(doc).toContain('không tự promote');
    expect(doc).not.toMatch(/X-(02|21|22|23)[^\n]*\bPASS toàn mục\b/);
    expect(doc).not.toContain('461/461');
  });
});
