import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildCodeNameMap,
  enrichSysItemTypeLabels,
  lookupLabel,
} from '@/lib/code-lookups';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1433 — lookup tên type (Sys_Items.Code→Name) + zxks (Code khoa→
 * tên khoa); zhxz không dictionary gốc nên giữ mã "(mã)".
 * Node mẫu đúng contract backend: ItemsType_GetTreeJson
 * Node(Id, Name, Code) → {id, text, value}; Department_GetTreeSelectJson
 * Node(Code, Name, Code) → {id, text, value}.
 */
describe('dot-1433 BaseWeb lookup type/zxks, zhxz giữ mã', () => {
  it('type: map lấy value=Code (không lấy id=Id), hiện "Tên (mã)"', () => {
    const names = buildCodeNameMap(
      [
        { id: 'guid-1', text: 'Loại cơ sở', value: 'OrganizeType', parentId: null },
        { id: 'guid-2', text: 'Thuộc tính đặc biệt thuốc', value: 'XT_YP_TSSX', parentId: null },
      ],
      ['value', 'Code', 'code'],
      ['text', 'Name', 'name'],
    );
    expect(lookupLabel('OrganizeType', names)).toBe('Loại cơ sở (OrganizeType)');
    expect(lookupLabel('XT_YP_TSSX', names)).toBe('Thuộc tính đặc biệt thuốc (XT_YP_TSSX)');
    // id không phải khóa: tra theo Id phải giữ nguyên, không khớp nhầm
    expect(lookupLabel('guid-1', names)).toBe('guid-1');
    const rows = enrichSysItemTypeLabels(
      [{ type: 'OrganizeType', items: [] }, { type: 'LoaiLa', items: null }],
      names,
    );
    expect(rows[0]).toEqual({ type: 'OrganizeType', items: [], typeLabel: 'Loại cơ sở (OrganizeType)' });
    expect(rows[1].typeLabel).toBe('LoaiLa');
  });

  it('zxks: map lấy id=Code khoa; mã lạ/rỗng/trùng mơ hồ giữ trung thực', () => {
    const names = buildCodeNameMap(
      [
        { id: 'K01', text: 'Khoa Nội', value: 'K01' },
        { id: 'K02', text: 'Khoa Ngoại', value: 'K02' },
        { id: 'K02', text: 'Khoa Ngoại khác tên', value: 'K02' },
        { id: 'K03', text: 'K03', value: 'K03' },
        { id: '', text: 'Không mã', value: '' },
        null,
        'rác',
      ],
      ['id', 'value', 'Code', 'code'],
      ['text', 'Name', 'name'],
    );
    expect(lookupLabel('K01', names)).toBe('Khoa Nội (K01)');
    expect(lookupLabel(' K01 ', names)).toBe('Khoa Nội (K01)');
    // trùng mã khác tên = mơ hồ → bỏ lookup, giữ mã
    expect(lookupLabel('K02', names)).toBe('K02');
    // tên trùng mã → chỉ hiện mã, không "K03 (K03)"
    expect(lookupLabel('K03', names)).toBe('K03');
    expect(lookupLabel('K99', names)).toBe('K99');
    expect(lookupLabel('', names)).toBe('—');
    expect(lookupLabel(null, names)).toBe('—');
    expect(lookupLabel(undefined, names)).toBe('—');
  });

  it('lookup lỗi/shape lạ → map rỗng, giữ mã (không vỡ trang)', () => {
    for (const bad of [null, undefined, {}, 'x', 42]) {
      const names = buildCodeNameMap(bad, ['value'], ['text']);
      expect(names.size).toBe(0);
      expect(lookupLabel('OrganizeType', names)).toBe('OrganizeType');
    }
    const server = read('src/lib/code-lookups-server.ts');
    expect(server).toContain("callBase(\n      'ItemsType_GetTreeJson'");
    expect(server).toContain("callBase(\n      'Department_GetTreeSelectJson'");
    // dot-1506 thêm 4 fetcher fail-soft + fetchItemsDataNameMap sau đó: tổng đúng 7
    expect(server).toContain('export async function fetchItemsDataNameMap(');
    expect(server.match(/catch \{\s*return new Map\(\);/g)).toHaveLength(7);
  });

  it('wire đúng chỗ; zhxz vẫn "(mã)" không map đoán; payload không đổi', () => {
    const route = read('src/app/api/danh-muc/sys-items/route.ts');
    expect(route).toContain('enrichSysItemTypeLabels(rows, typeNames)');
    expect(route).toContain('fetchItemsTypeNameMap(operator)');
    const sysItems = read('src/app/du-lieu-co-ban/sys-items/page.tsx');
    expect(sysItems).toContain("{ key: 'typeLabel', header: 'Loại' }");
    expect(sysItems).toContain("searchKeys={['type', 'typeLabel']}");
    // CRUD loại từ điển bên dưới nguyên action/payload
    expect(sysItems).toContain("listAction: 'ItemsType_GetTreeGridJson'");
    expect(sysItems).toContain("submitAction: 'ItemsType_SubmitForm'");
    const charge = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(charge).toContain('fetchDepartmentNameMap(operator, row.OrganizeId)');
    expect(charge).toContain("label: 'Khoa thực hiện mặc định', value: lookupLabel(row.zxks, deptNames)");
    expect(charge).not.toContain('Khoa thực hiện mặc định (mã)');
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
    // dot-1995: valueLabels duy nhất là AllowEdit dot-1815; zhxz giữ mã.
    expect(cash.match(/valueLabels/g)).toHaveLength(1);
    expect(cash).toContain("{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels:");
  });
});
