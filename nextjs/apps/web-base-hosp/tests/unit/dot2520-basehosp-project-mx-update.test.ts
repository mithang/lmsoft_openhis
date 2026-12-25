import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2520 review vòng 74 slice 2 (A157 Project/UpdateProjectMx):
 * gốc Web MVC ProjectController.UpdateProjectMx(kmdm, xmdm) là XÓA
 * chi tiết Mx (zt=0) + nhãn "Xóa thành công!", không phải form sửa.
 * Backend dot-2406 đã sửa UpdateMx lọc kmdm+xmdm+OrganizeId nhưng
 * Next.js chưa có UI caller và banner panel còn stale "chưa mở";
 * validator Mx dùng chung Insert/Update chưa cắt audit/identity/
 * field lạ, kmdm chưa chặn độ dài, xmdm "+12"/"0012" chưa chuẩn hoá.
 * Fix: nút "Xóa khỏi gói" từng dòng + confirm nêu gói/kmdm/xmdm
 * (count>1 nêu tắt cả N dòng trùng) + reload sau ghi, gỡ banner,
 * upstream BFF đúng {kmdm, xmdm}. Residual: bản sửa A157 chưa
 * deploy runtime 5333 (parent-only) + bảng vendor sys_kmglzb/
 * sys_kmglmx vắng demo DB — A157 giữ PARTIAL, không promote sớm.
 * callBase/fetch mock: không upstream, không ghi DB, không login.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import * as projectMx from '@/app/to-chuc/du-an/project-mx';
import type { ProjectMxFetch } from '@/app/to-chuc/du-an/project-mx';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { validateProjectMxSubmit } from '@/lib/project-submit';
import { createSession } from '@/lib/session';

type UpdateProjectMx = (
  fetchFn: ProjectMxFetch,
  kmdm: string,
  xmdm: string,
) => Promise<void>;
// Truy cập qua namespace để FAIL-on-base hiện cả lỗi validator/UI,
// không chỉ lỗi import hàm chưa tồn tại.
const updateProjectMx = (
  projectMx as unknown as { updateProjectMx?: UpdateProjectMx }
).updateProjectMx;

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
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

function upstreamPayload(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Xoa thanh cong');
});

describe('dot2520 updateProjectMx logic thuần', () => {
  it('POST đúng payload gốc {action,kmdm,xmdm} đã trim, không audit/identity', async () => {
    expect(typeof updateProjectMx).toBe('function');
    const bodies: unknown[] = [];
    const fetchFn = vi.fn(
      async (_input: string, init?: { method?: string; body?: string }) => {
        bodies.push(JSON.parse(init?.body ?? '{}'));
        return { ok: true, status: 200, json: async () => ({ ok: true, data: null }) };
      },
    ) as unknown as ProjectMxFetch & ReturnType<typeof vi.fn>;
    await updateProjectMx!(fetchFn, ' GM01 ', ' 12 ');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0][0]).toBe('/api/base');
    expect(bodies).toEqual([
      { action: 'Project_UpdateProjectMx', kmdm: 'GM01', xmdm: '12' },
    ]);
  });

  it('thiếu kmdm/xmdm ném lỗi chọn, 0 gọi fetch', async () => {
    expect(typeof updateProjectMx).toBe('function');
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: null }),
    })) as unknown as ProjectMxFetch & ReturnType<typeof vi.fn>;
    await expect(updateProjectMx!(fetchFn, '  ', '12')).rejects.toThrow(
      'Vui lòng chọn một dự án/gói mẫu',
    );
    await expect(updateProjectMx!(fetchFn, 'GM01', ' ')).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('dot2520 BFF/validator Mx fail-closed (Insert + Update dùng chung)', () => {
  it('thiếu kmdm/xmdm, xmdm 0/âm/thập phân/chuỗi lạ, kmdm quá dài -> 400, 0 upstream', async () => {
    for (const action of ['Project_InsertProjectMx', 'Project_UpdateProjectMx']) {
      const bodies: Record<string, unknown>[] = [
        {},
        { kmdm: 'GM01' },
        { xmdm: '12' },
        { kmdm: ' ', xmdm: '12' },
        { kmdm: 'GM01', xmdm: '' },
        { kmdm: 'GM01', xmdm: '0' },
        { kmdm: 'GM01', xmdm: '-3' },
        { kmdm: 'GM01', xmdm: '1.5' },
        { kmdm: 'GM01', xmdm: 'abc' },
        { kmdm: 'GM01', xmdm: true },
        { kmdm: ['GM01'], xmdm: '12' },
        { kmdm: 'G'.repeat(201), xmdm: '12' },
      ];
      for (const body of bodies) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
        expect(((await res.json()) as { ok?: unknown }).ok).toBe(false);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('audit/identity/entity/keyValue/id/zt/field lạ bị cắt, upstream đúng {kmdm,xmdm}', async () => {
    for (const action of ['Project_InsertProjectMx', 'Project_UpdateProjectMx']) {
      callBaseMock.mockClear();
      const res = await post(action, {
        kmdm: ' GM01 ',
        xmdm: '0012',
        CreatorCode: 'hacker',
        CreateTime: '2026-01-01',
        LastModifierCode: 'hacker',
        LastModifyTime: '2026-01-02',
        OrganizeId: 'org-khac',
        Organizeld: 'org-khac',
        entity: { kmdm: 'GM99', xmdm: '99' },
        keyValue: 'GM99',
        id: 99,
        zt: 0,
        fieldLa: 'x',
      });
      expect(res.status).toBe(200);
      expect(upstreamPayload(action)).toEqual({ kmdm: 'GM01', xmdm: '12' });
    }
  });

  it('xmdm "+12"/số nguyên chuẩn hoá; trùng khóa khác case lệch -> 400, khớp -> qua', async () => {
    expect(validateProjectMxSubmit({ kmdm: 'GM01', xmdm: '+12' })).toBeNull();
    const plus: Record<string, unknown> = { kmdm: 'GM01', xmdm: '+12' };
    expect(validateProjectMxSubmit(plus)).toBeNull();
    expect(plus).toEqual({ kmdm: 'GM01', xmdm: '12' });

    const num: Record<string, unknown> = { KMDM: 'GM01', XMDM: 12 };
    expect(validateProjectMxSubmit(num)).toBeNull();
    expect(num).toEqual({ kmdm: 'GM01', xmdm: '12' });

    for (const body of [
      { kmdm: 'GM01', KMDM: 'GM02', xmdm: '12' },
      { kmdm: 'GM01', xmdm: '12', XMDM: '13' },
    ]) {
      const res = await post('Project_UpdateProjectMx', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await post('Project_UpdateProjectMx', {
      kmdm: 'GM01',
      KMDM: 'GM01',
      xmdm: '12',
      XMDM: '12',
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload('Project_UpdateProjectMx')).toEqual({
      kmdm: 'GM01',
      xmdm: '12',
    });
  });
});

describe('dot2520 wiring UI panel Mx (tĩnh)', () => {
  const srcDir = join(process.cwd(), 'src');
  const client = readFileSync(
    join(srcDir, 'app/to-chuc/du-an/ProjectMxClient.tsx'),
    'utf8',
  );
  const lib = readFileSync(join(srcDir, 'app/to-chuc/du-an/project-mx.ts'), 'utf8');

  it('nút Xóa khỏi gói từng dòng + confirm ngữ cảnh + reload, hết banner stale', () => {
    expect(lib).toContain("'Project_UpdateProjectMx'");
    expect(client).toContain('updateProjectMx');
    expect(client).toContain('Xóa khỏi gói');
    expect(client).toContain('xóa chi tiết khỏi gói');
    // Confirm nêu count>1 tắt cả N dòng trùng (SQL gốc theo kmdm+xmdm).
    expect(client).toContain('dòng trùng');
    // dot-2625: kmdm từ dữ liệu hiển thị + verify-after-write
    expect(client).toContain(
      "reloadAfterWrite(data.detail.kmdm, 'Xóa thành công!', { xmdm, mode: 'removed' })",
    );
    expect(client).not.toContain('chưa mở ở cổng mới');
    expect(client).not.toContain('Cần sửa máy chủ trước khi mở');
    expect(client).not.toContain('border-amber-300');
  });
});
