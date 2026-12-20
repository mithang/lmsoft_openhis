// dot-1372 backend SysMedicine SELECT bo sung cot thuoc trong.
// Scan W179/basehosp-tier2 §4.1: FE danh-muc-thuoc (BaseWeb + BaseHosp x2,
// cung endpoint SysMedicine_GetGridJson/GetFormJson) khai jx/px/jldw/jl/ybbz
// nhung SELECT GetPaginationList khong nap -> cot bang trong, jl luon 0;
// GetFormJson thieu x.px -> sua thuoc khong nhap lai px co the xoa px that
// (SubmitMedicine gan thang modelyp.px = model.px).
// Ca 5 cot deu co nguon that: jx/jl/jldw/px o xt_yp (SysMedicineEntity),
// ybbz o xt_ypsx (SysMedicinePropertyEntity), deu co property SysMedicineVO.
// Fix chi them SELECT (list: x.jx,x.jl,x.jldw,x.px,d.ybbz; form: x.px),
// khong doi SubmitMedicine/payload ghi. isSynch hideInForm (cot-only) chi
// can o list, khong bat buoc o form SELECT.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(unitDir, '../../../../..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const svc = read(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
);
const vo = read(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs',
);
const entity = read(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineEntity.cs',
);
const propertyEntity = read(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicinePropertyEntity.cs',
);

// SELECT clause cua mot method: tu signature den FROM dau tien (khong tinh
// JOIN/WHERE, tranh jx o dieu kien join bi tinh nham la da select).
function selectClause(startMarker: string, endMarker: string): string {
  const start = svc.indexOf(startMarker);
  const end = svc.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  const body = svc
    .slice(start, end)
    .replace(/\/\/.*$/gm, ''); // bo comment C# (co the nhac ten cot)
  const from = body.search(/\bFROM\b/i);
  expect(from).toBeGreaterThan(0);
  return body.slice(0, from);
}

const listSelect = selectClause('GetPaginationList(string', 'GetPaginationListdm');
const formSelect = selectClause('GetFormJson(int', 'SelectMedicineInfo');

const hasColumn = (select: string, name: string) =>
  new RegExp(`\\b${name}\\b`).test(select);
const countQualified = (select: string, qualified: string) =>
  // Bien tu o cuoi: x.jl khong duoc tinh x.jldw
  select.match(new RegExp(`${qualified.replace('.', '\\.')}\\b`, 'g'))
    ?.length ?? 0;

type FeField = { name: string; hideInForm: boolean; hideInTable: boolean; submitExclude: boolean };
function feFields(rel: string): FeField[] {
  const src = read(rel);
  const anchor = src.indexOf("listAction: 'SysMedicine_GetGridJson'");
  expect(anchor).toBeGreaterThanOrEqual(0);
  const seg = src.slice(anchor, src.indexOf('], formAction', anchor));
  // Cắt theo từng field (object lồng showWhen/options có } riêng,
  // regex [^}]* cũ cắt mất submitExclude đứng sau showWhen).
  return seg
    .split("{ name: '")
    .slice(1)
    .map((chunk) => ({
      name: chunk.slice(0, chunk.indexOf("'")),
      hideInForm: /hideInForm:\s*true/.test(chunk),
      hideInTable: /hideInTable:\s*true/.test(chunk),
      submitExclude: /submitExclude:\s*true/.test(chunk),
    }));
}

// Field form-only BaseHosp đóng gói vào kssId (kháng sinh): không phải
// cột VO/SELECT, submitExclude — khóa exact để field lạ không lọt.
const SUBMIT_EXCLUDED = [
  'kssType1', 'kssType2', 'qxjb', 'jlfwks', 'jlfwjs', 'pcfwks',
  'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp',
];

const pages = [
  'nextjs/apps/web-base-web/src/app/danh-muc-thuoc/page.tsx',
  'nextjs/apps/web-base-hosp/src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx',
  'nextjs/apps/web-base-hosp/src/app/du-lieu-co-ban/thuoc/page.tsx',
];

describe('dot-1372 SysMedicine SELECT khop VO/FE', () => {
  it('list SELECT nap du 5 cot tung trong, dung bang nguon, khong trung', () => {
    for (const qualified of ['x.jx', 'x.jl', 'x.jldw', 'x.px', 'd.ybbz']) {
      expect(countQualified(listSelect, qualified), qualified).toBe(1);
    }
  });

  it('form SELECT nap x.px (va giu x.jx/x.jl/x.jldw/d.ybbz da co)', () => {
    for (const qualified of ['x.jx', 'x.jl', 'x.jldw', 'x.px', 'd.ybbz']) {
      expect(countQualified(formSelect, qualified), qualified).toBe(1);
    }
  });

  it('5 cot co property VO + cot entity that (xt_yp / xt_ypsx)', () => {
    expect(entity).toContain('[SugarTable("xt_yp")]');
    expect(propertyEntity).toContain('[SugarTable("xt_ypsx")]');
    for (const name of ['jx', 'jl', 'jldw', 'px', 'ybbz']) {
      expect(vo, `VO ${name}`).toMatch(new RegExp(`public [\\w?]+ ${name} \\{`));
    }
    for (const name of ['jx', 'jl', 'jldw', 'px']) {
      expect(entity, `xt_yp ${name}`).toMatch(
        new RegExp(`public [\\w?]+ ${name} \\{`),
      );
    }
    expect(propertyEntity).toMatch(/public string ybbz \{/);
  });

  it('moi field FE 3 trang thuoc: co VO, cot bang duoc list SELECT nap', () => {
    for (const page of pages) {
      const fields = feFields(page);
      expect(fields.length, page).toBeGreaterThanOrEqual(17);
      expect(
        fields.filter((f) => f.submitExclude).map((f) => f.name),
        `${page} submitExclude exact`,
      ).toEqual(page.includes('web-base-hosp') ? SUBMIT_EXCLUDED : []);
      for (const f of fields.filter((x) => !x.submitExclude)) {
        // VO gốc có dạng `decimal ?cxjje` (khoảng trắng trước ?).
        expect(vo, `${page} VO ${f.name}`).toMatch(
          new RegExp(`public [\\w]+\\s*\\??\\s*${f.name} \\{`),
        );
        // Field form-only hideInTable (dot-1635 mrjl/mrpc/.../isKss) chỉ
        // cần form SELECT (test dưới), list không hiện cột nên không bắt buộc.
        if (!f.hideInTable) {
          expect(hasColumn(listSelect, f.name), `${page} list ${f.name}`).toBe(
            true,
          );
        }
      }
      expect(hasColumn(listSelect, 'ypId'), `${page} idField list`).toBe(true);
    }
  });

  it('field form (khong hideInForm) duoc form SELECT nap, ke ca px', () => {
    for (const page of pages) {
      for (const f of feFields(page).filter(
        (x) => !x.hideInForm && !x.submitExclude,
      )) {
        expect(hasColumn(formSelect, f.name), `${page} form ${f.name}`).toBe(
          true,
        );
      }
      expect(hasColumn(formSelect, 'ypId'), `${page} idField form`).toBe(true);
    }
  });

  it('khong doi duong ghi: SubmitMedicine van gan 5 cot tu model', () => {
    for (const assign of [
      'modelyp.jx = model.jx',
      'modelyp.jl = model.jl',
      'modelyp.jldw = model.jldw',
      'modelyp.px = model.px',
      'modelypsx.ybbz = model.ybbz',
    ]) {
      expect(svc.split(assign).length - 1, assign).toBe(3);
    }
  });
});
