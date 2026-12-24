import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2518 review vòng 73 slice 3 (A289
 * SysMedicineAuthorityRelation/SubmitForm, BFF-only residual):
 * gốc Index/Form KHÔNG gọi SubmitForm — Form.submitForm() lưu
 * UpdateAuthority {gh, AuthorityList csv} theo cây checkbox
 * GetAuthorityList; SubmitForm(entity, keyValue) chỉ ép zt
 * "true"->"1" còn lại "0", chặn OrganizeId rỗng, repo
 * Insert/Update entity thô xt_qxkz_rel không kiểm gh/qxId/
 * trùng/tồn tại. Next UI đã có caller đúng flow gốc (Gán quyền
 * -> UpdateAuthority), thêm form SubmitForm là bịa flow + mở
 * đường ghi thô bypass cây gán quyền (đã chốt dot-2411/r56:
 * chờ user ký mới mở). Slice này KHÔNG mở allowlist/UI mới:
 * thêm validator submit fail-closed (cắt audit, chặn field lạ,
 * khóa alias keyValue/id + entity.id, gh/qxId bắt buộc, zt
 * flag) chạy trước chặn tường minh typed
 * BLOCKED_DEAD_AT_ORIGIN ở BFF (mọi hoa-thường, GET/POST),
 * không tới upstream; payload lệch -> 400 không echo giá trị.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseRowSchemaForAction } from '@/lib/base-api';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateSysMedicineAuthorityRelationSubmit } from '@/lib/sys-medicine-authority-submit';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function get(action: string): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
});

describe('dot-2518 A289 validator SubmitForm quan hệ (fail-closed)', () => {
  it('tạo mới hợp lệ: trim gh/qxId/memo, cắt audit/OrganizeId client khai', () => {
    const payload: Record<string, unknown> = {
      CreatorCode: 'ke-gian',
      OrganizeId: 'org-khac',
      entity: {
        gh: ' BS01 ',
        qxId: ' qx-1 ',
        zt: 'true',
        memo: ' ghi chú ',
        CreatorCode: 'ke-gian',
        CreateTime: '2020-01-01',
        LastModifyTime: '2020-01-02',
        LastModifierCode: 'ke-gian',
        OrganizeId: 'org-khac',
      },
    };
    expect(validateSysMedicineAuthorityRelationSubmit(payload)).toBeNull();
    expect(payload).toEqual({
      entity: { gh: 'BS01', qxId: 'qx-1', zt: 'true', memo: 'ghi chú' },
    });
  });

  it('sửa hợp lệ: alias keyValue/id + Entity/Id nhất quán gộp khóa chuẩn', () => {
    const payload: Record<string, unknown> = {
      keyValue: ' rel-1 ',
      id: 'rel-1',
      Entity: { Id: 'rel-1', GH: 'BS01', QXID: 'qx-1', zt: 0 },
    };
    expect(validateSysMedicineAuthorityRelationSubmit(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'rel-1',
      entity: { id: 'rel-1', gh: 'BS01', qxId: 'qx-1', zt: 0 },
    });
  });

  it('gh/qxId thiếu, trắng, lệch dạng, quá dài -> chặn', () => {
    for (const entity of [
      { qxId: 'qx-1' },
      { gh: 'BS01' },
      { gh: '  ', qxId: 'qx-1' },
      { gh: 'BS01', qxId: '' },
      { gh: 1, qxId: 'qx-1' },
      { gh: 'BS01', qxId: ['qx-1'] },
      { gh: 'x'.repeat(201), qxId: 'qx-1' },
      { gh: 'BS01', qxId: 'x'.repeat(201) },
    ]) {
      expect(
        validateSysMedicineAuthorityRelationSubmit({ entity }),
        JSON.stringify(entity),
      ).not.toBeNull();
    }
    expect(validateSysMedicineAuthorityRelationSubmit({})).not.toBeNull();
    expect(
      validateSysMedicineAuthorityRelationSubmit({ entity: 'BS01' }),
    ).not.toBeNull();
  });

  it('khóa alias lệch nhau/trắng, entity trùng, entity.id sai nhánh -> chặn', () => {
    const base = { gh: 'BS01', qxId: 'qx-1' };
    for (const payload of [
      { keyValue: 'rel-1', id: 'rel-2', entity: base },
      { keyValue: 'rel-1', id: ' ', entity: base },
      { keyValue: '', entity: base },
      { keyValue: 1, entity: base },
      { entity: base, Entity: { gh: 'BS02', qxId: 'qx-2' } },
      { entity: { ...base, id: 'rel-1' } },
      { keyValue: 'rel-1', entity: { ...base, id: 'rel-2' } },
      { keyValue: 'rel-1', entity: { ...base, id: ' ' } },
    ]) {
      expect(
        validateSysMedicineAuthorityRelationSubmit(
          payload as Record<string, unknown>,
        ),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('field lạ cấp cao nhất/entity (VO, cây gán quyền) -> chặn, không bỏ qua lặng lẽ', () => {
    const base = { gh: 'BS01', qxId: 'qx-1' };
    for (const payload of [
      { entity: base, keyword: 'x' },
      { entity: base, AuthorityList: 'qx-1' },
      { entity: { ...base, qxCode: 'QX01' } },
      { entity: { ...base, name: 'Họ tên' } },
      { entity: { ...base, rel_lxcode: '1' } },
      { entity: { ...base, departmentCode: 'K01' } },
    ]) {
      expect(
        validateSysMedicineAuthorityRelationSubmit(payload),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('zt ngoài flag set / memo lệch dạng-quá dài -> chặn; zt vắng mặt giữ nguyên', () => {
    const base = { gh: 'BS01', qxId: 'qx-1' };
    for (const entity of [
      { ...base, zt: '2' },
      { ...base, zt: 'yes' },
      { ...base, zt: 2 },
      { ...base, zt: '' },
      { ...base, memo: 1 },
      { ...base, memo: 'x'.repeat(501) },
    ]) {
      expect(
        validateSysMedicineAuthorityRelationSubmit({ entity }),
        JSON.stringify(entity),
      ).not.toBeNull();
    }
    const payload: Record<string, unknown> = { entity: { ...base } };
    expect(validateSysMedicineAuthorityRelationSubmit(payload)).toBeNull();
    expect(payload).toEqual({ entity: base });
  });
});

describe('dot-2518 A289 BFF chặn tường minh typed, không upstream', () => {
  it('payload hợp lệ -> 403 BLOCKED_DEAD_AT_ORIGIN, không echo gh/qxId', async () => {
    const res = await post('SysMedicineAuthorityRelation_SubmitForm', {
      entity: { gh: 'BS01', qxId: 'qx-1', zt: '1' },
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(false);
    expect(body.kind).toBe('BLOCKED_DEAD_AT_ORIGIN');
    expect(String(body.error)).not.toContain('BS01');
    expect(String(body.error)).not.toContain('qx-1');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sai hoa-thường action + GET cũng chặn typed, không lọt allowlist', async () => {
    for (const action of [
      'sysmedicineauthorityrelation_submitform',
      'SYSMEDICINEAUTHORITYRELATION_SUBMITFORM',
    ]) {
      const res = await post(action, {
        entity: { gh: 'BS01', qxId: 'qx-1' },
      });
      expect(res.status, action).toBe(403);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body.kind).toBe('BLOCKED_DEAD_AT_ORIGIN');
    }
    const res = await get('SysMedicineAuthorityRelation_SubmitForm');
    expect(res.status).toBe(403);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.kind).toBe('BLOCKED_DEAD_AT_ORIGIN');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('payload lệch -> 400 validator, không upstream, không echo giá trị', async () => {
    const res = await post('SysMedicineAuthorityRelation_SubmitForm', {
      entity: { gh: 'BS01' },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(false);
    expect(String(body.error)).not.toContain('BS01');
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('allowlist vẫn không khai SubmitForm; UI caller đúng flow gốc UpdateAuthority', () => {
    expect(
      Object.hasOwn(
        BASE_WRITE_ACTIONS,
        'SysMedicineAuthorityRelation_SubmitForm',
      ),
    ).toBe(false);
    expect(
      Object.hasOwn(
        BASE_READ_ACTIONS,
        'SysMedicineAuthorityRelation_SubmitForm',
      ),
    ).toBe(false);
    const client = readFileSync(
      join(process.cwd(), 'src/components/BaseCrudClient.tsx'),
      'utf8',
    );
    expect(client).toContain(
      "bffPost('SysMedicineAuthorityRelation_UpdateAuthority'",
    );
    expect(client).not.toContain(
      "bffPost('SysMedicineAuthorityRelation_SubmitForm'",
    );
    const page = readFileSync(
      join(
        process.cwd(),
        'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx',
      ),
      'utf8',
    );
    expect(page).not.toContain('SysMedicineAuthorityRelation_SubmitForm');
  });

  it('typed entity quan hệ 10 field (GetFormJson row) giữ fail-closed', () => {
    const schema = baseRowSchemaForAction(
      'SysMedicineAuthorityRelation_GetFormJson',
    );
    const row = {
      id: 'rel-1',
      qxId: 'qx-1',
      gh: 'BS01',
      OrganizeId: 'org-top',
      CreatorCode: '000000',
      CreateTime: '2026-12-25T00:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
      memo: null,
    };
    expect(schema.safeParse(row).success).toBe(true);
    for (const bad of [
      { ...row, id: ' ' },
      { ...row, CreateTime: null },
      { ...row, zt: 1 },
      { ...row, gh: 1 },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});
