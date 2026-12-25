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
  it('config tu-dien: ItemId required + placeholder + note them/sua (dot-1441 cay loc)', () => {
    // dot-1441: config chuyen vao ItemsDataByType (cay ItemsType loc theo
    // node.id that); page chi mount component. Note ghi dung ca them/sua.
    const page = readApp('src/app/tu-dien/page.tsx');
    expect(page).toContain('<ItemsDataByType />');
    const src = readApp('src/components/ItemsDataByType.tsx');
    expect(src).toContain("listAction: 'ItemsData_GetGridJson'");
    expect(src).toContain("name: 'ItemId'");
    expect(src).toContain("label: 'Loại từ điển (ItemId)'");
    expect(src).toContain('required: true');
    expect(src).toContain("placeholder: 'Mã loại từ điển (ItemId)'");
    // fixedParams dong tu node da chon, khong bia GUID co dinh
    expect(src).toContain('fixedParams: { itemId: selected.id }');
    expect(src).toContain('khi thêm mới hoặc sửa, ItemId đều bắt buộc');
    // Field/action con lai giu nguyen
    expect(src).toContain("idField: 'Id'");
    expect(src).toContain("{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }"); // dot-2609 placeholder gốc
    expect(src).toContain("{ name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }");
    expect(src).toContain("{ name: 'ParentId', label: 'Mục cha', placeholder: '', hideInTable: true }");
    expect(src).toContain("formAction: 'ItemsData_GetFormJson'");
    expect(src).toContain("submitAction: 'ItemsData_SubmitForm'");
    expect(src).toContain("title: 'Quản trị mục từ điển'");
  });

  it('chi 1 config ItemsData trong app (khong sot trang cung benh)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(appRoot, dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const hits = [...walk('src/app'), ...walk('src/components')]
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => readApp(f).includes("listAction: 'ItemsData_GetGridJson'"));
    expect(hits).toEqual(['src/components/ItemsDataByType.tsx']);
  });

  it('mo phong submitForm: ItemId rong bi chan, co ItemId thi vao entity', () => {
    // Mirror BaseCrudClient.submitForm: required + trim rong -> loi, dung
    // truoc POST; gia tri khac rong vao entity[f.name].
    const fields = [
      { name: 'Name', label: 'Tên', required: true },
      { name: 'Code', label: 'Mã', required: true },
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
