import { describe, expect, it } from 'vitest';
import {
  AuthOrgNodesSchema,
  BASE_TREE_SELECT_ACTIONS,
  BaseRowsSchema,
  ItemsTypeTreeNodesSchema,
  TreeSelectNodesSchema,
  baseRowsSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 41 S5 — typed fail-closed cho họ nút cây Node() của
 * HOSP.API (BaseController.cs): sáu action kind 'rows' trước đây
 * qua BaseRowsSchema record lỏng, chỉ kiểm dòng là đối tượng.
 * Spec gốc: mọi trường Node luôn có mặt; năm action chọn cây
 * dùng mặc định showcheck=true, hasChildren=false, value=id;
 * ItemsType_GetTreeJson truyền showcheck=false, hasChildren
 * tính theo cây, value=Code. Không action nào truyền
 * checkstate/img/ex1/code/ex3/isexpand nên các trường đó cố
 * định 0/null/true, complete luôn true. Payload lệch phải fail
 * để caller hiện lỗi tường minh; [] và text/parentId null thật
 * giữ nguyên.
 */

const selectNode = {
  id: 'khoa-01',
  text: 'Khoa Nội',
  value: 'khoa-01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

const treeJsonNode = {
  ...selectNode,
  id: 'loai-01',
  text: 'Nhóm từ điển',
  value: 'TD01',
  showcheck: false,
  hasChildren: true,
};

describe('vòng 41 S5 cây chọn Node() typed fail-closed', () => {
  it('nút thật, [] rỗng, text/parentId null và trường lạ giữ nguyên', () => {
    expect(TreeSelectNodesSchema.parse([])).toEqual([]);
    const rows = TreeSelectNodesSchema.parse([
      selectNode,
      { ...selectNode, id: 'khoa-02', value: 'khoa-02', text: null, parentId: 'khoa-01' },
      { ...selectNode, id: 'khoa-03', value: 'khoa-03', truongLa: 'giữ nguyên' },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[1].text).toBeNull();
    expect(rows[2]).toMatchObject({ truongLa: 'giữ nguyên' });
  });

  it('ItemsType_GetTreeJson: showcheck=false, hasChildren thật, value=Code hoặc null', () => {
    const rows = ItemsTypeTreeNodesSchema.parse([
      treeJsonNode,
      { ...treeJsonNode, id: 'loai-02', value: null, hasChildren: false, parentId: 'loai-01' },
    ]);
    expect(rows).toHaveLength(2);
    expect(ItemsTypeTreeNodesSchema.parse([])).toEqual([]);
  });

  it('định tuyến schema theo action, action rows khác giữ nguyên', () => {
    expect(BASE_TREE_SELECT_ACTIONS).toEqual([
      'ItemsType_GetTreeSelectJson',
      'Organize_GetTreeSelectJson',
      'Organize_GetChildTreeSelectJson',
      'Department_GetTreeSelectJson',
      'ChargeCategory_GetTreeSelectJson',
    ]);
    for (const action of BASE_TREE_SELECT_ACTIONS) {
      expect(baseRowsSchemaForAction(action), action).toBe(TreeSelectNodesSchema);
    }
    expect(baseRowsSchemaForAction('ItemsType_GetTreeJson')).toBe(ItemsTypeTreeNodesSchema);
    expect(baseRowsSchemaForAction('Organize_GetAuthOrganizeList')).toBe(AuthOrgNodesSchema);
    // Vòng 59 S4b: Duty_GetDutyList đã typed riêng nên khóa
    // action rows còn dùng chung chuyển sang Ward_Selectzccx.
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(BaseRowsSchema);
  });

  it('từ chối payload lệch hình Node()', () => {
    const bad: unknown[] = [
      null,
      {},
      'khoa-01',
      [null],
      [['khoa-01']],
      [{ ...selectNode, id: '' }],
      [{ ...selectNode, id: '   ', value: '   ' }],
      [{ ...selectNode, id: 1, value: 1 }],
      [{ ...selectNode, id: '*', value: '*' }],
      [{ ...selectNode, id: 'NaN', value: 'NaN' }],
      [{ ...selectNode, id: 'Infinity', value: 'Infinity' }],
      [{ ...selectNode, value: 'khoa-khac' }],
      [{ ...selectNode, value: null }],
      [{ ...selectNode, text: 1 }],
      [{ ...selectNode, parentId: 1 }],
      [{ ...selectNode, isexpand: false }],
      [{ ...selectNode, complete: false }],
      [{ ...selectNode, showcheck: false }],
      [{ ...selectNode, checkstate: 1 }],
      [{ ...selectNode, checkstate: '0' }],
      [{ ...selectNode, hasChildren: true }],
      [{ ...selectNode, img: 'anh.png' }],
      [{ ...selectNode, Ex1: 'x' }],
      [{ ...selectNode, Code: 'TD01' }],
      [{ ...selectNode, Ex3: 'x' }],
      // Thiếu hẳn một trường Node cũng là lệch spec.
      [Object.fromEntries(Object.entries(selectNode).filter(([k]) => k !== 'checkstate'))],
      // Trùng khóa cây, kể cả khác khoảng trắng bao.
      [selectNode, selectNode],
      [selectNode, { ...selectNode, id: ' khoa-01 ', value: ' khoa-01 ' }],
    ];
    for (const payload of bad) {
      expect(TreeSelectNodesSchema.safeParse(payload).success, JSON.stringify(payload)).toBe(false);
    }
    // Mảng thưa có lỗ không thành danh sách thiếu lặng.
    const sparse: unknown[] = [];
    sparse.length = 1;
    expect(TreeSelectNodesSchema.safeParse(sparse).success).toBe(false);
  });

  it('từ chối lệch riêng của ItemsType_GetTreeJson', () => {
    const bad: unknown[] = [
      [{ ...treeJsonNode, showcheck: true }],
      [{ ...treeJsonNode, hasChildren: 'true' }],
      [{ ...treeJsonNode, value: 1 }],
      [{ ...treeJsonNode, checkstate: 2 }],
      [treeJsonNode, treeJsonNode],
    ];
    for (const payload of bad) {
      expect(ItemsTypeTreeNodesSchema.safeParse(payload).success, JSON.stringify(payload)).toBe(false);
    }
  });
});
