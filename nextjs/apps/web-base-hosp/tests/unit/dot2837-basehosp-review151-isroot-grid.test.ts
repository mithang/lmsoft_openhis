import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_MODULE_ID,
  FAKE_ROOT_READ_ACTIONS,
  FAKE_ROOT_SEED_USER_ID,
  fakeRootReadScopeDecision,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2837 review151 slice1 (A111/A113 lưới nút ZZFAKE_ROOT 0 nút r150):
 * chẩn đoán bằng chứng thật, không theo giả thuyết quyền đọc —
 * SQL GetMenuButtonListByTopOrg moduleId=2 trả 3 nút (12/test2/
 * testtttttt) bất kể TopOrganizeId (nhánh union thứ hai trả mọi
 * nút chưa mở cho cơ sở), probe svc-envelope đúng identity
 * ZZFAKE_ROOT + org demo qua HOSP.API 5333 (trước và sau deploy
 * dot-2833) trả code 10000 rows=3 gồm test2, Module_GetTreeSelectJson
 * 47 menu gồm Id '2', schema BFF + parser client nhận 3 dòng thật.
 * Backend/BFF không chặn fake đọc lưới; r150 driver chọn tay 40
 * menu chờ 2,5s/menu dưới tải (mỗi call BFF r150 cách nhau 5-8s)
 * nên load module 2 bị token buttonsRef hủy khi chọn menu kế,
 * menu cuối legit 0 nút — không phân biệt được với lưới rỗng
 * thật. Sửa least-privilege + quan sát được: BFF nhận diện
 * seeded-fake (marker + env demo) chỉ cho đọc đúng phạm vi panel
 * (lưới module chứa test2, form test2, cây cơ sở test2), ngoài
 * phạm vi 403 tường minh FORBIDDEN_FAKE_ROOT_SCOPE + audit thay
 * vì lang thang 40 menu/0 nút im lặng; user thật không đổi.
 * Live-check r151: goto ?moduleId=2 (dot-2831 tự nạp) và chờ
 * nhãn đếm module-button-count 'Tổng 3' trước khi assert nút.
 */
const FAKE = {
  userId: FAKE_ROOT_SEED_USER_ID,
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quan tri goc demo (IsRoot=1)',
};
const ENV_ON = { HIS_DEMO_FAKE_ISROOT: '1' };
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot2837 IsRoot grid read scope r151', () => {
  it('hằng số phạm vi khớp seed grant149 (module 2, nút test2)', () => {
    expect(FAKE_ROOT_MODULE_ID).toBe('2');
    expect(FAKE_ROOT_BUTTON_ID).toBe('c4f91a9b-a583-41fc-85f0-49334a41e40a');
    expect([...FAKE_ROOT_READ_ACTIONS]).toEqual([
      'ModuleButton_GetGridJson',
      'ModuleButton_GetFormJson',
      'Organize_GetAuthOrganizeList',
    ]);
  });

  it('fake đọc lưới đúng module test2 qua; module khác/mở hồ bị chặn tường minh', () => {
    const ok = fakeRootReadScopeDecision({
      action: 'ModuleButton_GetGridJson',
      operator: FAKE,
      env: ENV_ON,
      payload: { moduleId: '2', page: '1', rows: '500' },
    });
    expect(ok).toEqual({ scoped: true, allowed: true });
    for (const payload of [
      { moduleId: '1' },
      { moduleId: '*' },
      { moduleId: '' },
      { moduleId: ' 2' },
      { moduleId: 2 },
      {},
      null,
    ]) {
      expect(
        fakeRootReadScopeDecision({
          action: 'ModuleButton_GetGridJson',
          operator: FAKE,
          env: ENV_ON,
          payload,
        }),
      ).toEqual({ scoped: true, allowed: false });
    }
  });

  it('fake đọc form/cây cơ sở chỉ đúng nút test2 + authType modulebutton', () => {
    expect(
      fakeRootReadScopeDecision({
        action: 'ModuleButton_GetFormJson',
        operator: FAKE,
        env: ENV_ON,
        payload: { keyValue: FAKE_ROOT_BUTTON_ID },
      }).allowed,
    ).toBe(true);
    expect(
      fakeRootReadScopeDecision({
        action: 'ModuleButton_GetFormJson',
        operator: FAKE,
        env: ENV_ON,
        payload: { keyValue: '385fd611-5d94-474f-816d-fde9e8c3cbcb' },
      }).allowed,
    ).toBe(false);
    expect(
      fakeRootReadScopeDecision({
        action: 'Organize_GetAuthOrganizeList',
        operator: FAKE,
        env: ENV_ON,
        payload: { authType: 'modulebutton', keyValue: FAKE_ROOT_BUTTON_ID },
      }).allowed,
    ).toBe(true);
    for (const payload of [
      { authType: 'module', keyValue: FAKE_ROOT_BUTTON_ID },
      { authType: 'modulebutton', keyValue: '385fd611-5d94-474f-816d-fde9e8c3cbcb' },
      { keyValue: FAKE_ROOT_BUTTON_ID },
    ]) {
      expect(
        fakeRootReadScopeDecision({
          action: 'Organize_GetAuthOrganizeList',
          operator: FAKE,
          env: ENV_ON,
          payload,
        }).allowed,
      ).toBe(false);
    }
  });

  it('user thật/env tắt/action ngoài phạm vi không bị scope này đổi hành vi', () => {
    for (const input of [
      {
        action: 'ModuleButton_GetGridJson',
        operator: { userId: 'x', userCode: '000000', userName: 'Quan tri' },
        env: ENV_ON,
        payload: { moduleId: '1' },
      },
      {
        action: 'ModuleButton_GetGridJson',
        operator: FAKE,
        env: {},
        payload: { moduleId: '1' },
      },
      {
        action: 'Module_GetTreeSelectJson',
        operator: FAKE,
        env: ENV_ON,
        payload: { justTop: 'false' },
      },
      {
        action: 'ModuleButton_AuthAllOrganize',
        operator: FAKE,
        env: ENV_ON,
        payload: { keyValue: FAKE_ROOT_BUTTON_ID },
      },
    ]) {
      expect(fakeRootReadScopeDecision(input)).toEqual({
        scoped: false,
        allowed: true,
      });
    }
  });

  it('BFF dispatch wiring gate đọc fake 403 + audit trước upstream', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('fakeRootReadScopeDecision');
    expect(bff).toContain('FORBIDDEN_FAKE_ROOT_SCOPE');
    expect(bff).toContain('dot-2837');
  });
});
