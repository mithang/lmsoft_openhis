import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { submitButton } from '../../src/app/to-chuc/nut-chuc-nang/module-button';
import { validateCoreSubmitStrict } from '../../src/lib/core-submit-strict';
import { validateModuleButtonSubmit } from '../../src/lib/module-submit';
import {
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_SEED_USER_ID,
  fakeRootWriteScopeDecision,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2864 review155 slice1 (A403 Form + A404 Details):
 * Form.cshtml gốc luôn post px (rỗng = binder null, Update ghi
 * null) nhưng Next bỏ px khỏi entity khi rỗng — Ent overlay API
 * giữ px cũ, nên sửa Thứ tự rồi xóa để khôi phục nguyên trạng
 * (live-check đảo ngược test2) không đảo ngược được. Senior
 * approve: px rỗng gửi null tường minh (Ent: null = xóa), cả
 * 3 lớp client/strict/tier1 + phạm vi fake phải giữ null,
 * alias px rỗng cạnh giá trị thật vẫn mơ hồ chặn. Kèm hint
 * Details cho fake sửa được test2 + nhãn "Tùy chọn:" ở Form.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const FAKE = {
  userId: FAKE_ROOT_SEED_USER_ID,
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quan tri goc demo (IsRoot=1)',
};
const DEMO = { HIS_DEMO_FAKE_ISROOT: '1' };

function payload(px: unknown) {
  return {
    action: 'ModuleButton_SubmitForm',
    keyValue: FAKE_ROOT_BUTTON_ID,
    entity: {
      ModuleId: '2',
      Name: 'test2',
      Code: 'test2',
      UrlAddress: '',
      zt: 'true',
      Description: '',
      px,
    },
  };
}

describe('dot-2864 A403 px rỗng xóa tường minh đảo ngược được', () => {
  it('client submitButton gửi px:null khi Thứ tự rỗng', async () => {
    let sent: Record<string, unknown> = {};
    const fetchFn = async (_input: string, init?: { body?: string }) => {
      sent = JSON.parse(init?.body ?? '{}');
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: { result: { message: 'ok' } } }),
      };
    };
    await submitButton(fetchFn as never, '2', FAKE_ROOT_BUTTON_ID, {
      name: 'test2',
      code: 'test2',
      urlAddress: '',
      px: '',
      zt: true,
      description: '',
    });
    expect((sent.entity as Record<string, unknown>).px).toBeNull();
  });

  it('strict + tier1 giữ px:null (không prune thành vắng mặt, không 400)', () => {
    const p = payload(null);
    expect(validateCoreSubmitStrict('ModuleButton_SubmitForm', p)).toBeNull();
    expect(p.entity.px).toBeNull();
    expect(validateModuleButtonSubmit(p)).toBeNull();
    expect(p.entity.px).toBeNull();
  });

  it('px:"" trực tiếp BFF cũng thành null tường minh', () => {
    const p = payload('');
    expect(validateCoreSubmitStrict('ModuleButton_SubmitForm', p)).toBeNull();
    expect(p.entity.px).toBeNull();
    expect(validateModuleButtonSubmit(p)).toBeNull();
    expect(p.entity.px).toBeNull();
  });

  it('phạm vi fake cho phép sửa test2 với px:null', () => {
    expect(
      fakeRootWriteScopeDecision({
        action: 'ModuleButton_SubmitForm',
        operator: FAKE,
        env: DEMO,
        payload: payload(null),
      }),
    ).toEqual({ scoped: true, allowed: true });
  });

  it('alias px null cạnh giá trị thật vẫn chặn mơ hồ; px âm vẫn chặn tier1', () => {
    const alias = payload(null) as ReturnType<typeof payload> & {
      entity: Record<string, unknown>;
    };
    alias.entity.PX = 3;
    expect(
      validateCoreSubmitStrict('ModuleButton_SubmitForm', alias),
    ).not.toBeNull();
    const neg = payload(-1);
    expect(validateCoreSubmitStrict('ModuleButton_SubmitForm', neg)).toBeNull();
    expect(validateModuleButtonSubmit(neg)).not.toBeNull();
  });

  it('A404 hint Details hứa Sửa cho fake test2; Form có nhãn Tùy chọn:', () => {
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(client).toContain(
      'isRoot || (isFakeRoot && details.id === FAKE_ROOT_BUTTON_ID)',
    );
    // hint phải xét cùng điều kiện với nút Sửa, không chỉ isRoot
    const hint = client.slice(client.indexOf('dot-2856'), client.indexOf('dot-2856') + 700);
    expect(hint).toContain('isFakeRoot');
    expect(client).toContain('<span>Tùy chọn:</span>');
    // Form panel (sau heading form) cũng có Tùy chọn: như Form.cshtml
    const formPanel = client.slice(client.indexOf('module-button-form-panel'));
    expect(formPanel).toContain('Tùy chọn:');
  });
});
