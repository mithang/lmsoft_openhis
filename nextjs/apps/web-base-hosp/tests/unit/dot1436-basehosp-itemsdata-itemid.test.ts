// dot-1436: BaseHosp tu-dien ItemsData cung benh BaseWeb dot-1399.
// ItemsData: ItemId la Sys_Items.Id (GUID theo DB), goc .NET lay tu
// node cay loai tu dien (ItemsType tree) khi them/sua — khong co gia tri
// co dinh nao de hardcode fixedParams.itemId (bia GUID = vo tren DB benh
// vien that). Backend list itemId optional (rong = toan bo muc dung
// chung), repo ghi khong chan ItemId rong -> form de trong tao muc mo
// coi khong loai. Fix cung chinh sach dot-1399: ItemId required +
// nhan/placeholder ro + note trung thuc pham vi chua loc. Cay chon loai
// (ItemsType tree parity day du) la spec rieng, khong doan trong dot nay.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-1436 ItemsData ItemId bat buoc, khong fixedParams bia', () => {
  it('config tu-dien: ItemId required + placeholder + note pham vi chua loc', () => {
    const src = readApp('src/app/tu-dien/page.tsx');
    expect(src).toContain("listAction: 'ItemsData_GetGridJson'");
    expect(src).toContain(
      "{ name: 'ItemId', label: 'Loại từ điển (ItemId)', required: true, placeholder: 'Mã loại từ điển (ItemId)' }",
    );
    // Khong bia GUID loai tu dien co dinh (gia tri theo DB, goc lay tu cay)
    expect(src).not.toContain('fixedParams');
    expect(src).toContain('không lọc theo loại từ điển');
    expect(src).toContain('phải nhập ItemId là mã loại từ điển');
    // Field/action con lai giu nguyen
    expect(src).toContain("idField: 'Id'");
    expect(src).toContain("{ name: 'Name', label: 'Tên mục' , required: true}");
    expect(src).toContain("{ name: 'Code', label: 'Mã mục' , required: true}");
    expect(src).toContain("{ name: 'ParentId', label: 'Mục cha' }");
    expect(src).toContain("formAction: 'ItemsData_GetFormJson'");
    expect(src).toContain("submitAction: 'ItemsData_SubmitForm'");
    expect(src).toContain('title: "Quản trị mục từ điển"');
  });

  it('chi 1 config ItemsData trong app (khong sot trang cung benh)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(appRoot, dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const hits = walk('src/app')
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => readApp(f).includes("listAction: 'ItemsData_GetGridJson'"));
    expect(hits).toEqual(['src/app/tu-dien/page.tsx']);
  });

  it('mo phong submitForm: ItemId rong bi chan, co ItemId thi vao entity', () => {
    // Mirror BaseCrudClient.submitForm: required + trim rong -> loi, dung
    // truoc POST; gia tri khac rong vao entity[f.name].
    const fields = [
      { name: 'Name', label: 'Tên mục', required: true },
      { name: 'Code', label: 'Mã mục', required: true },
      { name: 'ItemId', label: 'Loại từ điển (ItemId)', required: true },
    ];
    const build = (form: Record<string, string>) => {
      const entity: Record<string, unknown> = {};
      for (const f of fields) {
        const v = (form[f.name] ?? '').trim();
        if (f.required && v === '') return { error: `Vui lòng nhập ${f.label}`, entity };
        if (v !== '') entity[f.name] = v;
      }
      return { error: '', entity };
    };
    // Truoc fix ItemId khong required: form nay qua va tao muc mo coi.
    expect(build({ Name: 'Muc A', Code: 'A01', ItemId: '  ' }).error).toBe(
      'Vui lòng nhập Loại từ điển (ItemId)',
    );
    const ok = build({ Name: 'Muc A', Code: 'A01', ItemId: ' type-guid-1 ' });
    expect(ok.error).toBe('');
    expect(ok.entity).toEqual({ Name: 'Muc A', Code: 'A01', ItemId: 'type-guid-1' });
  });
});

