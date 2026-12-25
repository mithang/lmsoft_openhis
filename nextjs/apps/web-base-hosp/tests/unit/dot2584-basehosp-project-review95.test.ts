import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2584 review95 slice3 (A153 ProjectType + A154
 * ProjectTypeChildForm + A155 ProjectTypeForm + A157
 * UpdateProjectMx): gốc ProjectController 3 action View() không
 * .cshtml, nghiệp vụ insertMl/updateMl(kmmc,kmdm,sjkmdm,xmlx,
 * gmlbz,sl,zt) + UpdateProjectMx(kmdm,xmdm) xóa Mx zt=0.
 * GetXmandYp switch xmlx: 1 hạng mục phí, 2 thuốc, khác -> HỢP
 * cả hai nguồn; zt nhãn gốc 1 hiệu lực/0 ngừng; sl số lượng gói.
 * Defect còn lại: xmlx/zt gõ số tự do + BFF nhận mọi int32
 * (xmlx=3/-1 trộn phí+thuốc vào gói, zt=2 trạng thái không
 * nghĩa), sl âm qua; panel Mx đổi dự án trong lúc ghi/reload
 * (select không khóa, reloadAfterWrite không token) -> data dự
 * án cũ đè lựa chọn mới, nút Xóa khỏi gói gửi kmdm mới + xmdm
 * cũ; updateProjectMx client gửi xmdm lạ chờ server 400;
 * mxFromRows/detail/tree nuốt bool/object thành '' (sjkmdm hỏng
 * thành "dự án gốc", audit hỏng thành "—").
 * callBase/fetch mock: không upstream, không ghi DB, không login.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  detailFromMlRows,
  mxFromRows,
  projectsFromTree,
  updateProjectMx,
  type ProjectMxFetch,
} from '@/app/to-chuc/du-an/project-mx';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const ML = {
  kmmc: 'Goi mau 1',
  kmdm: 'GM01',
  sjkmdm: 'GM00',
  xmlx: '1',
  gmlbz: '1',
  sl: '2.5',
  zt: '1',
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

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('ok');
});

describe('dot2584 A153/A154/A155 miền giá trị form fail-closed', () => {
  it('xmlx ngoài {1,2} / zt ngoài {0,1} / sl âm -> 400 cả tạo+sửa, không upstream', async () => {
    const bad: Record<string, unknown>[] = [
      { ...ML, xmlx: '0' },
      { ...ML, xmlx: '3' },
      { ...ML, xmlx: '-1' },
      { ...ML, zt: '2' },
      { ...ML, zt: '-1' },
      { ...ML, sl: '-1' },
      { ...ML, sl: '-0,5' },
      { ...ML, entity: { ...ML, xmlx: '3' }, xmlx: '3' },
    ];
    for (const body of bad) {
      for (const action of ['Project_InsertMl', 'Project_UpdateMl']) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('xmlx 1/2, zt 0/1, sl 0/thập phân phẩy vẫn qua đúng upstream', async () => {
    for (const patch of [
      { xmlx: '2', zt: '0', sl: '0' },
      { xmlx: '+1', zt: '1', sl: '2,5' },
    ]) {
      const res = await post('Project_UpdateMl', { ...ML, ...patch, keyValue: 'GM01' });
      expect(res.status, JSON.stringify(patch)).toBe(200);
      callBaseMock.mockClear();
    }
    // Tạo mới vắng mặt số giữ mặc định API gốc (dot-2467) không đổi.
    expect(
      (await post('Project_InsertMl', { kmmc: 'Goi goc', kmdm: 'GM00', sjkmdm: '' }))
        .status,
    ).toBe(200);
  });

  it('trang du-an: xmlx select 1/2 có placeholder, sl/gmlbz placeholder rõ', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/du-an/page.tsx'),
      'utf8',
    );
    const xmlx = page.slice(page.indexOf("name: 'xmlx'"), page.indexOf("name: 'xmlx'") + 400);
    expect(xmlx).toContain("type: 'select'");
    expect(xmlx).toContain("value: '1'");
    expect(xmlx).toContain("value: '2'");
    expect(xmlx).toContain('==Vui lòng chọn==');
    expect(page).toContain("placeholder: 'VD: 1'");
    // Nhãn miền giá trị cũ giữ nguyên (dot-2467).
    expect(page).toContain('1: hạng mục phí, 2: thuốc');
    expect(page).toContain('1: hiệu lực, 0: ngừng');
  });
});

describe('dot2584 A157 UpdateProjectMx caller fail-closed', () => {
  it('xmdm không phải id nguyên dương -> ném trước khi gọi BFF', async () => {
    const fetchFn = vi.fn<ProjectMxFetch>();
    for (const xmdm of ['', ' ', '0', '-3', '1.5', 'abc', '12a']) {
      await expect(updateProjectMx(fetchFn, 'GM01', xmdm)).rejects.toThrow();
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('xmdm hợp lệ chuẩn hoá +12/0012 -> 12, payload đúng {action,kmdm,xmdm}', async () => {
    const fetchFn = vi.fn<ProjectMxFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: 'ok' }),
    }));
    await updateProjectMx(fetchFn, ' GM01 ', '0012');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchFn.mock.calls[0][1]?.body)) as unknown;
    expect(body).toEqual({
      action: 'Project_UpdateProjectMx',
      kmdm: 'GM01',
      xmdm: '12',
    });
  });

  it('mxFromRows audit bool/object -> hỏng, null/thiếu -> rỗng (hiện —)', () => {
    const row = { kmdm: 'GM01', xmdm: '12', zt: 1, CreatorCode: '000000', CreateTime: '2026-12-25' };
    expect(mxFromRows([row], 'GM01')[0].creatorCode).toBe('000000');
    expect(
      mxFromRows([{ ...row, CreatorCode: null, CreateTime: undefined }], 'GM01')[0],
    ).toMatchObject({ creatorCode: '', createTime: '' });
    for (const bad of [
      { ...row, CreatorCode: true },
      { ...row, CreateTime: { t: 1 } },
      { ...row, CreatorCode: ['000000'] },
    ]) {
      expect(() => mxFromRows([bad], 'GM01')).toThrow();
    }
  });

  it('detail/tree sjkmdm-parentId bool/object -> hỏng, không giả dự án gốc', () => {
    const zb = {
      kmdm: 'GM01', kmmc: 'Goi 1', sjkmdm: 'GM00',
      xmlx: 1, gmlbz: 1, sl: 1, zt: 1,
    };
    expect(detailFromMlRows([zb], 'GM01').sjkmdm).toBe('GM00');
    expect(detailFromMlRows([{ ...zb, sjkmdm: null }], 'GM01').sjkmdm).toBe('');
    expect(() => detailFromMlRows([{ ...zb, sjkmdm: true }], 'GM01')).toThrow();
    expect(() => detailFromMlRows([{ ...zb, sjkmdm: { id: 'GM00' } }], 'GM01')).toThrow();

    const node = { id: 'GM01', value: 'GM01', text: 'GM01_Goi 1', parentId: 'GM00', Ex1: 'c' };
    expect(projectsFromTree([node])[0].parentId).toBe('GM00');
    expect(() => projectsFromTree([{ ...node, parentId: false }])).toThrow();
    expect(() => projectsFromTree([{ ...node, Ex1: true }])).toThrow();
  });

  it('panel Mx khóa chọn dự án khi đang ghi + reload có token chống đè', () => {
    const client = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/du-an/ProjectMxClient.tsx'),
      'utf8',
    );
    // Cả 2 select (gốc lọc + dự án) disabled khi busy.
    expect(client.match(/disabled=\{busy\}/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    // reloadAfterWrite nhận/giữ token requestRef như loadMx.
    expect(client).toContain('reloadAfterWrite');
    expect(client).toMatch(/reloadAfterWrite[\s\S]{0,400}requestRef/);
  });
});
