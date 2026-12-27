import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  authorizeModuleButtonWrite,
  FAKE_ROOT_AUTH_ACTIONS,
  FAKE_ROOT_BUTTON_ID,
  isFakeRootOperator,
} from '../../src/lib/module-button-isroot-fake';
import { saveButtonOrgs } from '../../src/app/to-chuc/nut-chuc-nang/module-button';

/**
 * dot-2778 review141 slice3 (A111/A113/A403 IsRoot fake):
 * decisions-vn-group34 mục 7 + lệnh user data fake. Backend không
 * còn đường cấp IsRoot (fake-seed-zzfake139 residual) nên operator
 * fake ZZFAKE chỉ mở panel ủy quyền khi env demo bật tường minh,
 * least-privilege đúng 3 action Organizes trên nút test2
 * (dot-2850 khóa phạm vi ghi), không Submit/Delete,
 * production env tắt = 403 như non-root. Không tạo user DB thật.
 */
const DEMO = { HIS_DEMO_FAKE_ISROOT: '1' };
// dot-2782: gate ghi chặt theo marker seed (userId Id cố định).
const FAKE = {
  userId: '14200000-0000-4000-8000-000000000001',
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quản trị gốc demo',
};
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot2778 IsRoot fake ZZFAKE gate', () => {
  it('fake root qua đúng 3 action ủy quyền khi env demo bật', () => {
    expect(FAKE_ROOT_AUTH_ACTIONS).toEqual([
      'ModuleButton_UpdateAuthOrganizeList',
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
    ]);
    for (const action of FAKE_ROOT_AUTH_ACTIONS) {
      expect(
        authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: DEMO, payload: action.endsWith('UpdateAuthOrganizeList') ? { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org1'] } : { keyValue: FAKE_ROOT_BUTTON_ID } }),
      ).toMatchObject({ allowed: true, status: 200, code: 'FAKE_ROOT_DEMO', fake: true });
    }
  });

  it('least-privilege: fake không Submit nút khác/Delete (dot-2858 chỉ sửa form test2 ghim)', () => {
    for (const action of ['ModuleButton_SubmitForm', 'ModuleButton_DeleteForm']) {
      expect(
        authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: DEMO, payload: { keyValue: 'btn1' } }),
      ).toMatchObject({ allowed: false, status: 403, code: 'FORBIDDEN_FAKE_ROOT_SCOPE' });
    }
  });

  it('non-root + env tắt/thiếu (production) đều 403, kể cả userCode ZZFAKE', () => {
    const action = 'ModuleButton_UpdateAuthOrganizeList';
    const payload = { keyValue: 'btn1', orgList: ['org1'] };
    expect(authorizeModuleButtonWrite({ action, isRealRoot: false, operator: { userCode: '000000', userName: 'Admin' }, env: DEMO, payload }).status).toBe(403);
    expect(authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: {}, payload }).status).toBe(403);
    expect(authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: { HIS_DEMO_FAKE_ISROOT: 'true' }, payload }).status).toBe(403);
    expect(isFakeRootOperator(FAKE, {})).toBe(false);
  });

  it('dấu ZZFAKE phải đủ cả mã chuẩn + tên hiển thị, không nhận biến thể', () => {
    expect(isFakeRootOperator(FAKE, DEMO)).toBe(true);
    expect(isFakeRootOperator({ userCode: 'ZZFAKE_ROOT_141', userName: 'ZZFAKE demo' }, DEMO)).toBe(true);
    for (const op of [
      { userCode: 'zzfake_root', userName: 'ZZFAKE demo' },
      { userCode: 'ZZFAKE', userName: 'ZZFAKE demo' },
      { userCode: 'ZZFAKE_ROOTX', userName: 'ZZFAKE demo' },
      { userCode: 'ZZFAKE_ROOT', userName: 'Quản trị gốc' },
      { userCode: 'ZZFAKE_ROOT' },
      null,
      undefined,
    ]) {
      expect(isFakeRootOperator(op, DEMO)).toBe(false);
    }
  });

  it('root thật qua cả 5 action, không cần env/demo marker', () => {
    for (const action of [...FAKE_ROOT_AUTH_ACTIONS, 'ModuleButton_SubmitForm', 'ModuleButton_DeleteForm']) {
      expect(
        authorizeModuleButtonWrite({ action, isRealRoot: true, operator: { userCode: 'root-real' }, env: {}, payload: action.endsWith('UpdateAuthOrganizeList') ? { keyValue: 'btn1', orgList: [] } : { keyValue: 'btn1' } }),
      ).toMatchObject({ allowed: true, status: 200, code: 'REAL_ROOT', fake: false });
    }
  });

  it('invalid payload UpdateAuthOrganizeList -> 400 trước ghi, saveButtonOrgs 0 fetch', async () => {
    const action = 'ModuleButton_UpdateAuthOrganizeList';
    for (const payload of [
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org 1'] },
      { keyValue: FAKE_ROOT_BUTTON_ID },
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['*'] },
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org,1'] },
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org1', 'org1'] },
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: [123] },
      { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org1'], CreatorCode: 'ZZFAKE_ROOT' },
    ]) {
      expect(
        authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: DEMO, payload }),
      ).toMatchObject({ allowed: false, status: 400, code: 'INVALID_PAYLOAD' });
    }
    // dot-2850: keyValue '*' / nút khác là ngoài phạm vi ghi
    // fake (403 scope trước kiểm payload), không còn 400.
    expect(
      authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: DEMO, payload: { keyValue: '*', orgList: ['org1'] } }),
    ).toMatchObject({ allowed: false, status: 403, code: 'FORBIDDEN_FAKE_ROOT_SCOPE' });
    // [] tường minh = xóa hết như gốc, hợp lệ.
    expect(
      authorizeModuleButtonWrite({ action, isRealRoot: false, operator: FAKE, env: DEMO, payload: { keyValue: FAKE_ROOT_BUTTON_ID, orgList: [] } }).allowed,
    ).toBe(true);
    const fetchFn = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: { message: 'ok' } }) }));
    await expect(saveButtonOrgs(fetchFn, '*', [{ id: 'org1', name: 'Cơ sở', code: '' }], ['org1'])).rejects.toThrow();
    await expect(saveButtonOrgs(fetchFn, 'btn1', [{ id: 'org1', name: 'Cơ sở', code: '' }], ['org-la'])).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('panel: page truyền canAuthOrgs/isFakeRoot, client chỉ hiện ủy quyền + banner ZZFAKE', () => {
    const page = read('src/app/to-chuc/nut-chuc-nang/page.tsx');
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(page).toContain('fakeRootPanelState(operator, process.env)'); // dot-2831: panel 3 mức, cùng marker/env như BFF
    expect(page).toContain('canAuthOrgs={isRoot || isFakeRoot}');
    expect(client).toContain('canAuthOrgs');
    expect(client).toContain('ZZFAKE');
    expect(client).toContain('chỉ ủy quyền cơ sở');
    // Tạo mới vẫn chỉ root thật.
    expect(client).toMatch(/\{isRoot && \(\s*<button[\s\S]*?id="module-button-create-btn"/);
  });

  it('docs isroot-fake: production thật, dọn ZZFAKE=0, residual BFF wiring parent', () => {
    const doc = read('docs/isroot-fake-zzfake141.md');
    expect(doc).toContain('HIS_DEMO_FAKE_ISROOT');
    expect(doc).toContain('ZZFAKE_ROOT');
    expect(doc).toContain('production');
    expect(doc).toContain('base-bff');
    expect(doc).toContain('Không tạo user DB thật');
  });
});
