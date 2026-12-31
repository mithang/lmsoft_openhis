import { describe, expect, it } from 'vitest';
import {
  BaseRowsSchema,
  DosageTreeNodesSchema,
  PharmacyTreeNodesSchema,
  RehabSfflTreeNodesSchema,
  RoleListTreeNodesSchema,
  SysUserSelectorTreeNodesSchema,
  baseRowsSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 42 S1 — typed fail-closed cho năm selector dạng cây Node()
 * còn lại trong allowlist web-base-web (vòng 41 S5 đã siết sáu
 * action cây chọn/ItemsType_GetTreeJson). Spec gốc HOSP.API
 * BaseController: mọi trường Node luôn có mặt; Rehab sffl
 * Node(Code, Name, Code, "0"); DosageTree/RoleList checkstate là
 * int Count không âm, parentId null; cây chọn người dùng hỗn hợp
 * nút cơ sở/khoa (showcheck=false, checkstate 0) với nút người
 * dùng lá (showcheck=true, checkstate 0/1, Ex3=cơ sở); cây dược
 * phòng nút lá value null/isexpand=false/id mang dấu nối gốc lẫn
 * nút cơ sở showcheck=false. Payload lệch phải fail để caller
 * hiện lỗi rõ (BAD_SCHEMA), không lọc lặng thành cây thiếu/rỗng
 * giả; [] thật và text/value null thật giữ nguyên.
 */

const node = {
  id: 'nut-01',
  text: 'Nút cây',
  value: 'nut-01',
  parentId: null as string | null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null as string | null,
  Ex3: null as string | null,
};

const rehabNode = { ...node, id: 'SFFL01', text: 'Phân loại phí', value: 'SFFL01', parentId: '0' };
const dosageNode = { ...node, id: '12', text: 'Uống sau ăn', value: 'UA', checkstate: 2 };
const roleNode = { ...node, id: 'role-01', text: 'Bác sĩ', value: 'BS', checkstate: 1 };
const orgNode = {
  ...node,
  id: 'org-01',
  text: 'Bệnh viện',
  value: 'BV01',
  showcheck: false,
  hasChildren: true,
};
const deptNode = {
  ...orgNode,
  id: 'dept-01',
  text: 'Khoa Nội',
  value: 'KNOI',
  parentId: 'org-01',
  isexpand: false,
};
const userNode = {
  ...node,
  id: 'staff-01',
  text: 'Nguyễn Văn A',
  value: 'user-01',
  parentId: 'dept-01',
  checkstate: 1,
  Code: 'NV01',
  Ex3: 'org-01',
};
const pharmacyNode = {
  ...node,
  id: 'org-01a88123jkjfwe13120jYP01',
  text: 'Kho dược',
  value: null,
  parentId: 'org-01',
  isexpand: false,
  checkstate: 1,
};

describe('vòng 42 S1 selector cây Node() typed fail-closed', () => {
  it('payload thật từng họ và [] rỗng thật giữ nguyên', () => {
    expect(RehabSfflTreeNodesSchema.parse([])).toEqual([]);
    expect(RehabSfflTreeNodesSchema.parse([rehabNode, { ...rehabNode, id: 'SFFL02', value: 'SFFL02', text: null }])).toHaveLength(2);

    expect(DosageTreeNodesSchema.parse([])).toEqual([]);
    expect(DosageTreeNodesSchema.parse([dosageNode, { ...dosageNode, id: '13', value: null, text: null, checkstate: 0 }])).toHaveLength(2);

    expect(RoleListTreeNodesSchema.parse([])).toEqual([]);
    expect(RoleListTreeNodesSchema.parse([roleNode, { ...roleNode, id: 'role-02', value: null, checkstate: 0 }])).toHaveLength(2);

    expect(SysUserSelectorTreeNodesSchema.parse([])).toEqual([]);
    expect(SysUserSelectorTreeNodesSchema.parse([orgNode, deptNode, userNode])).toHaveLength(3);

    expect(PharmacyTreeNodesSchema.parse([])).toEqual([]);
    expect(PharmacyTreeNodesSchema.parse([orgNode, pharmacyNode])).toHaveLength(2);
  });

  it('định tuyến schema theo action, action rows khác giữ nguyên', () => {
    expect(baseRowsSchemaForAction('RehabChargeItem_GetsfflBindSelect')).toBe(RehabSfflTreeNodesSchema);
    expect(baseRowsSchemaForAction('SysMedicineFormulation_GetDosageTree')).toBe(DosageTreeNodesSchema);
    expect(baseRowsSchemaForAction('Role_GetRoleList')).toBe(RoleListTreeNodesSchema);
    expect(baseRowsSchemaForAction('User_GetSysUserSelectorTree')).toBe(SysUserSelectorTreeNodesSchema);
    expect(baseRowsSchemaForAction('User_GetPharmacyTree')).toBe(PharmacyTreeNodesSchema);
    // Vòng 59 S4b: Duty_GetDutyList đã typed riêng nên khóa
    // action rows còn dùng chung chuyển sang Ward_Selectzccx.
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(BaseRowsSchema);
  });

  it('Rehab sffl: parentId phải đúng "0", value phải bằng id, checkstate cố định 0', () => {
    for (const bad of [
      [{ ...rehabNode, parentId: null }],
      [{ ...rehabNode, parentId: 'SFFL00' }],
      [{ ...rehabNode, value: 'KHAC' }],
      [{ ...rehabNode, checkstate: 1 }],
      [{ ...rehabNode, showcheck: false }],
      [rehabNode, rehabNode],
    ]) {
      expect(RehabSfflTreeNodesSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('DosageTree/RoleList: checkstate Count nguyên không âm, parentId null, đủ trường Node', () => {
    for (const bad of [
      [{ ...dosageNode, id: 'yf-12' }],
      [{ ...dosageNode, id: '2147483648' }],
      [{ ...dosageNode, checkstate: '2' }],
      [{ ...dosageNode, checkstate: -1 }],
      [{ ...dosageNode, checkstate: 0.5 }],
      [{ ...dosageNode, parentId: '0' }],
      [{ ...dosageNode, hasChildren: true }],
      [dosageNode, { ...dosageNode, text: 'Trùng id' }],
      [Object.fromEntries(Object.entries(dosageNode).filter(([k]) => k !== 'checkstate'))],
    ]) {
      expect(DosageTreeNodesSchema.safeParse(bad).success).toBe(false);
    }
    for (const bad of [
      [{ ...roleNode, id: '  ' }],
      [{ ...roleNode, id: '*' }],
      [{ ...roleNode, checkstate: true }],
      [{ ...roleNode, value: 1 }],
      [{ ...roleNode, Code: 'BS' }],
      [roleNode, { ...roleNode, id: ' role-01 ' }],
    ]) {
      expect(RoleListTreeNodesSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('cây chọn người dùng: nút lá/nút cha không lẫn hình, checkstate chỉ 0/1', () => {
    for (const bad of [
      [{ ...userNode, hasChildren: true }],
      [{ ...userNode, parentId: null }],
      [{ ...userNode, Ex3: null }],
      [{ ...userNode, checkstate: 2 }],
      [{ ...orgNode, checkstate: 1 }],
      [{ ...deptNode, img: 'anh.png' }],
      [orgNode, deptNode, { ...userNode, id: 'dept-01' }],
      'khong-phai-mang',
      [null],
    ]) {
      expect(SysUserSelectorTreeNodesSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('cây dược phòng: nút lá đúng hình gốc, nút cơ sở không checkstate', () => {
    for (const bad of [
      [{ ...pharmacyNode, value: 'YP01' }],
      [{ ...pharmacyNode, isexpand: true }],
      [{ ...pharmacyNode, hasChildren: true }],
      [{ ...pharmacyNode, parentId: null }],
      [{ ...pharmacyNode, id: 'org-01-YP01' }],
      [{ ...pharmacyNode, checkstate: '1' }],
      [{ ...orgNode, checkstate: 1 }],
      [{ ...orgNode, isexpand: false }],
      [orgNode, pharmacyNode, pharmacyNode],
    ]) {
      expect(PharmacyTreeNodesSchema.safeParse(bad).success).toBe(false);
    }
  });
});
