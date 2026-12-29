import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isPositiveInteger } from '../../src/lib/positive-integer';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1745 — zycls/mzcls/bzs SysMedicine phải số nguyên dương đúng
 * regex submitForm gốc SysMedicineAdd (`/^[1-9]\d*$/`, kiểm trước
 * formValid; sai thì modalMsg "Hệ số … phải lớn hơn 0 số nguyên!",
 * xóa ô, dừng lưu). Residual dot-1733 để lại; dot-1733-verify chưa
 * xuất hiện nên không fix-forward. FE trước đây chỉ number step=1 +
 * required nên 0/01/1.5 gõ tay vẫn qua validate số không âm và gửi
 * decimal xuống entity. Nay 3 field khai
 * `positiveInteger: '<message gốc>'`, client kiểm trước vòng
 * validate required, sai thì xóa ô + báo đúng message, input min=1.
 * Không grandfather bản ghi cũ (gốc cũng chặn tới khi sửa đúng).
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 */
const FORM =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/SysMedicineAdd.cshtml';
const CASES: Array<[string, string]> = [
  ['zycls', 'Hệ số chuyển đổi nội trú phải lớn hơn 0 số nguyên!'],
  ['mzcls', 'Hệ số chuyển đổi ngoại trú phải lớn hơn 0 số nguyên!'],
  ['bzs', 'Hệ số chuyển đổi kho thuốc phải lớn hơn 0 số nguyên!'],
];

describe('dot-1745 zycls/mzcls/bzs số nguyên dương như submitForm gốc', () => {
  it('provenance: regex + test/message/xóa ô từng field, trước formValid', () => {
    const orig = readRepo(FORM);
    expect(orig).toContain('var reg = /^[1-9]\\d*$/;');
    for (const [field, message] of CASES) {
      expect(orig, field).toContain(`if (!reg.test($("#${field}").val()))`);
      expect(orig, field).toContain(`$.modalMsg("${message}"`);
      expect(orig, field).toContain(`$("#${field}").val("");`);
    }
    expect(orig.indexOf('var reg =')).toBeLessThan(
      orig.indexOf("if (!$('#form1').formValid())"),
    );
  });

  it('FE: đúng 3 positiveInteger với message gốc, blocked vắng mặt, client wiring', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    expect(page.match(/positiveInteger:/g)).toHaveLength(3);
    for (const [field, message] of CASES) {
      expect(page, field).toContain(`name: '${field}'`);
      expect(page, field).toContain(`positiveInteger: '${message}'`);
    }
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(page, blocked).not.toContain(`name: '${blocked}'`);
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('positiveInteger?: string;');
    expect(client).toContain("from '@/lib/positive-integer'");
    expect(client).toContain(
      "if (!isPositiveInteger((form[f.name] ?? '').trim())) {",
    );
    expect(client).toContain("setForm({ ...form, [f.name]: '' });");
    // dot-3417: dot-3351 failField(f.name, ...) thay setError trực tiếp.
    expect(client).toContain('failField(f.name, f.positiveInteger);');
    expect(client).toContain('f.positiveInteger ? 1');
    // Kiểm positiveInteger đứng trước vòng validate required/entity.
    expect(client.indexOf('isPositiveInteger((form[f.name]')).toBeLessThan(
      client.indexOf('const entity: Record<string, unknown> = {};'),
    );
  });

  it('helper: nguyên văn regex gốc', () => {
    for (const ok of ['1', '9', '10', '123']) {
      expect(isPositiveInteger(ok), ok).toBe(true);
    }
    for (const bad of ['0', '01', '1.5', '-1', '+1', '1e3', '', ' 1', '1 ', 'abc']) {
      expect(isPositiveInteger(bad), bad).toBe(false);
    }
  });

  it('guard: trang khác không khai positiveInteger', () => {
    for (const page of [
      'danh-muc-thu-phi',
      'du-lieu-co-ban/khoa',
      'du-lieu-co-ban/chan-doan',
      'cau-hinh-toan-cuc',
      'quan-tri/nguoi-dung',
    ]) {
      expect(read(`src/app/${page}/page.tsx`), page).not.toContain(
        'positiveInteger',
      );
    }
  });
});
