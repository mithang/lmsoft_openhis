import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  candidatesFromRows,
  deleteProjectMl,
  detailFromMlRows,
  fetchProjectCatalog,
  fetchProjectMx,
  filterProjects,
  insertProjectMx,
  mxFromRows,
  projectsFromTree,
  rootsFromSjdm,
  xmlxLabel,
  type ProjectMxFetch,
} from '@/app/to-chuc/du-an/project-mx';

/**
 * dot-2404 (review vòng 11, cụm Project A150/A151/A152/A158/A160;
 * A157 giữ PARTIAL/BLOCKED-backend, xem dưới):
 * Gốc Web MVC ProjectController (Controllers/Sys) — ProjectType/
 * ProjectTypeForm/ProjectTypeChildForm là View() nhưng repo không có
 * .cshtml Project tương ứng (view mồ côi/thiếu, D8 ma trận), nghiệp
 * vụ thật nằm ở action dữ liệu:
 * - TreeViewdata: Node id=value=kmdm, text="kmdm_kmmc",
 *   parentId=sjkmdm, Ex1 p (gốc, sjkmdm rỗng) / c (con).
 * - getsjdm (A160): gốc sjkmdm null/rỗng -> [{Id=kmdm, Name=kmmc}].
 * - getmlbykmdm: ProjectZbVO của 1 kmdm (xmlx/gmlbz/sl/zt...).
 * - GetProjectMx (A150): sys_kmglmx zt=1 theo kmdm (ProjectMxVO).
 * - GetXmandYp (A151): ứng viên chưa nằm trong bất kỳ Mx zt=1 nào;
 *   xmlx=1 -> xt_sfxm (hạng mục phí), xmlx=2 -> xt_yp (thuốc),
 *   khác/null -> hợp cả hai; xmdm lưu = sfxmid/ypId.
 * - InsertProjectMx (A152): insert sys_kmglmx {kmdm, xmdm, zt=1}.
 * - deleteMl (A158): còn mục con (sjkmdm=kmdm) -> lỗi gốc
 *   "Danh mục vẫn còn mục con..."; không còn -> xóa sys_kmglzb.
 * - UpdateProjectMx (A157, xóa Mx zt=0): KHÔNG mở UI vòng này —
 *   SysItemsDetailRepo.UpdateMx SQL gốc lặp
 *   "where xmdm=@xmdm and xmdm=@xmdm" (tham số @kmdm không dùng)
 *   nên xóa theo xmdm trên mọi dự án của tổ chức, không chỉ dự án
 *   đang chọn. Sửa backend ngoài phạm vi worker (chỉ web-base-hosp)
 *   -> residual BLOCKED-backend-bug cho parent, không nút giả.
 * HOSP.API BaseController.Sys2 Project_* + allowlist BFF /api/base
 * đã có đủ; trước dot này A150/A151/A152/A158/A160 là BFF-only
 * (không UI caller). Test mock fetch/fixture thuần — không login,
 * không ghi DB thật.
 */

const treeRow = (
  kmdm: string,
  kmmc: string,
  parentId: string | null,
  ex1: string,
) => ({
  id: kmdm,
  text: `${kmdm}_${kmmc}`,
  value: kmdm,
  parentId,
  isexpand: ex1 === 'p',
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: ex1 === 'p',
  Ex1: ex1,
});

function mockFetch(
  handler: (input: string, init?: { method?: string; body?: string }) => unknown,
) {
  const fn = vi.fn(async (input: string, init?: { method?: string; body?: string }) => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data: handler(input, init) }),
  }));
  return fn as unknown as ProjectMxFetch & ReturnType<typeof vi.fn>;
}

describe('dot-2404 projectsFromTree / rootsFromSjdm / filterProjects', () => {
  it('Node gốc: tách kmdm_kmmc, dedupe dòng con lặp, giữ thứ tự', () => {
    const out = projectsFromTree([
      treeRow('KM01', 'Gói khám', null, 'p'),
      treeRow('KM0101', 'Khám tổng quát', 'KM01', 'c'),
      treeRow('KM0101', 'Khám tổng quát', 'KM01', 'c'),
      treeRow('KM02', 'Gói thuốc', null, 'p'),
    ]);
    expect(out).toEqual([
      { kmdm: 'KM01', name: 'Gói khám', parentId: '', isRoot: true },
      { kmdm: 'KM0101', name: 'Khám tổng quát', parentId: 'KM01', isRoot: false },
      { kmdm: 'KM02', name: 'Gói thuốc', parentId: '', isRoot: true },
    ]);
  });

  it('fail-closed: không mảng, id lệch value, Ex1 lạ, trùng kmdm khác tên/cha', () => {
    expect(() => projectsFromTree(null)).toThrow();
    expect(() => projectsFromTree([{ ...treeRow('A', 'a', null, 'p'), value: 'B' }])).toThrow();
    expect(() => projectsFromTree([treeRow('A', 'a', null, 'x')])).toThrow();
    expect(() =>
      projectsFromTree([treeRow('A', 'a', null, 'p'), treeRow('A', 'b', null, 'p')]),
    ).toThrow();
    expect(() =>
      projectsFromTree([treeRow('A', 'a', 'P1', 'c'), treeRow('A', 'a', 'P2', 'c')]),
    ).toThrow();
    expect(() => projectsFromTree([{ id: '', text: 'x', value: '', parentId: null }])).toThrow();
  });

  it('getsjdm {Id,Name} + lọc theo dự án gốc (gốc + con trực tiếp)', () => {
    const roots = rootsFromSjdm([
      { Id: 'KM01', Name: 'Gói khám' },
      { Id: 'KM02', Name: 'Gói thuốc' },
    ]);
    expect(roots).toEqual([
      { kmdm: 'KM01', name: 'Gói khám' },
      { kmdm: 'KM02', name: 'Gói thuốc' },
    ]);
    expect(() => rootsFromSjdm([{ Id: 'KM01' }])).toThrow();
    expect(() => rootsFromSjdm('x')).toThrow();

    const projects = projectsFromTree([
      treeRow('KM01', 'Gói khám', null, 'p'),
      treeRow('KM0101', 'Khám TQ', 'KM01', 'c'),
      treeRow('KM02', 'Gói thuốc', null, 'p'),
    ]);
    expect(filterProjects(projects, '').map((p) => p.kmdm)).toEqual(['KM01', 'KM0101', 'KM02']);
    expect(filterProjects(projects, 'KM01').map((p) => p.kmdm)).toEqual(['KM01', 'KM0101']);
    expect(filterProjects(projects, 'KM02').map((p) => p.kmdm)).toEqual(['KM02']);
  });
});

describe('dot-2404 detailFromMlRows / mxFromRows / candidatesFromRows', () => {
  it('ProjectZbVO 1 dòng đúng kmdm; 0 dòng / nhiều dòng / lệch kmdm đều ném', () => {
    const row = {
      id: 7, kmmc: 'Khám TQ', kmdm: 'KM0101', sjkmdm: 'KM01',
      xmlx: 1, gmlbz: 1, sl: 2, zt: 1,
    };
    expect(detailFromMlRows([row], 'KM0101')).toEqual({
      kmdm: 'KM0101', kmmc: 'Khám TQ', sjkmdm: 'KM01',
      xmlx: 1, gmlbz: 1, sl: 2, zt: 1,
    });
    expect(() => detailFromMlRows([], 'KM0101')).toThrow();
    expect(() => detailFromMlRows([row, row], 'KM0101')).toThrow();
    expect(() => detailFromMlRows([row], 'KM99')).toThrow();
    expect(() => detailFromMlRows([{ ...row, xmlx: 1.5 }], 'KM0101')).toThrow();
    // xmlx null hợp lệ (repo GetXmandYp rơi nhánh hợp sfxm+yp).
    expect(detailFromMlRows([{ ...row, xmlx: null }], 'KM0101').xmlx).toBeNull();
  });

  it('Mx zt=1 đúng kmdm, gộp trùng xmdm kèm count; lệch kmdm/zt hỏng ném', () => {
    const out = mxFromRows(
      [
        { id: 1, kmdm: 'KM0101', xmdm: '101', CreatorCode: '000000', CreateTime: '2026-01-01T00:00:00', zt: 1 },
        { id: 2, kmdm: 'KM0101', xmdm: 102, CreatorCode: null, CreateTime: null, zt: 1 },
        { id: 3, kmdm: 'KM0101', xmdm: '101', CreatorCode: '000000', CreateTime: '2026-01-02T00:00:00', zt: 1 },
      ],
      'KM0101',
    );
    expect(out).toEqual([
      { xmdm: '101', creatorCode: '000000', createTime: '2026-01-01T00:00:00', count: 2 },
      { xmdm: '102', creatorCode: '', createTime: '', count: 1 },
    ]);
    expect(mxFromRows([], 'KM0101')).toEqual([]);
    expect(() => mxFromRows([{ kmdm: 'KM02', xmdm: '1', zt: 1 }], 'KM0101')).toThrow();
    expect(() => mxFromRows([{ kmdm: 'KM0101', xmdm: '1', zt: 0 }], 'KM0101')).toThrow();
    expect(() => mxFromRows([{ kmdm: 'KM0101', xmdm: '', zt: 1 }], 'KM0101')).toThrow();
    expect(() => mxFromRows(null, 'KM0101')).toThrow();
  });

  it('ứng viên XmandYp: sfxmid->xmdm, loại đã có trong Mx, trùng id gộp', () => {
    const out = candidatesFromRows(
      [
        { sfxmid: 201, sfxmcode: 'XN01', sfxmmc: 'Xét nghiệm máu' },
        { sfxmid: 101, sfxmcode: 'KB01', sfxmmc: 'Khám bệnh' },
        { sfxmid: 201, sfxmcode: 'XN01', sfxmmc: 'Xét nghiệm máu' },
        { sfxmId: 202, sfxmCode: 'CD01', sfxmmc: 'Chẩn đoán hình ảnh' },
      ],
      new Set(['101']),
    );
    expect(out).toEqual([
      { xmdm: '201', code: 'XN01', name: 'Xét nghiệm máu' },
      { xmdm: '202', code: 'CD01', name: 'Chẩn đoán hình ảnh' },
    ]);
    expect(() => candidatesFromRows([{ sfxmid: 0, sfxmcode: 'A', sfxmmc: 'a' }], new Set())).toThrow();
    expect(() => candidatesFromRows([{ sfxmid: 1.5, sfxmcode: 'A', sfxmmc: 'a' }], new Set())).toThrow();
    expect(() =>
      candidatesFromRows([{ sfxmid: 1, sfxmId: 2, sfxmcode: 'A', sfxmmc: 'a' }], new Set()),
    ).toThrow();
    expect(() => candidatesFromRows([{ sfxmid: 1, sfxmcode: '', sfxmmc: 'a' }], new Set())).toThrow();
  });

  it('xmlxLabel đúng switch repo: 1 hạng mục phí, 2 thuốc, khác hợp cả hai', () => {
    expect(xmlxLabel(1)).toContain('hạng mục');
    expect(xmlxLabel(2)).toContain('thuốc');
    expect(xmlxLabel(null)).toContain('cả');
    expect(xmlxLabel(9)).toContain('cả');
  });
});

describe('dot-2404 fetch/write qua BFF /api/base', () => {
  it('fetchProjectCatalog: TreeViewdata + GetSjdm, gốc sjdm phải có trong cây', async () => {
    const fetchFn = mockFetch((input) => {
      if (input.includes('Project_TreeViewdata')) {
        return [treeRow('KM01', 'Gói khám', null, 'p'), treeRow('KM0101', 'Khám TQ', 'KM01', 'c')];
      }
      if (input.includes('Project_GetSjdm')) return [{ Id: 'KM01', Name: 'Gói khám' }];
      throw new Error(`unexpected ${input}`);
    });
    const out = await fetchProjectCatalog(fetchFn);
    expect(out.projects.map((p) => p.kmdm)).toEqual(['KM01', 'KM0101']);
    expect(out.roots).toEqual([{ kmdm: 'KM01', name: 'Gói khám' }]);

    const bad = mockFetch((input) =>
      input.includes('Project_TreeViewdata')
        ? [treeRow('KM01', 'Gói khám', null, 'p')]
        : [{ Id: 'KM99', Name: 'Lạ' }],
    );
    await expect(fetchProjectCatalog(bad)).rejects.toThrow();
  });

  it('fetchProjectMx: detail trước để lấy xmlx, rồi Mx + ứng viên loại trùng Mx', async () => {
    const calls: string[] = [];
    const fetchFn = mockFetch((input) => {
      calls.push(input);
      if (input.includes('Project_GetMlByKmdm')) {
        return [{ kmmc: 'Khám TQ', kmdm: 'KM0101', sjkmdm: 'KM01', xmlx: 1, gmlbz: 1, sl: 1, zt: 1 }];
      }
      if (input.includes('Project_GetProjectMx')) {
        return [{ kmdm: 'KM0101', xmdm: '101', CreatorCode: '000000', CreateTime: null, zt: 1 }];
      }
      if (input.includes('Project_GetXmandYp')) {
        return [
          { sfxmid: 101, sfxmcode: 'KB01', sfxmmc: 'Khám bệnh' },
          { sfxmid: 201, sfxmcode: 'XN01', sfxmmc: 'Xét nghiệm' },
        ];
      }
      throw new Error(`unexpected ${input}`);
    });
    const out = await fetchProjectMx(fetchFn, 'KM0101');
    expect(out.detail.xmlx).toBe(1);
    expect(out.mx.map((m) => m.xmdm)).toEqual(['101']);
    expect(out.candidates.map((c) => c.xmdm)).toEqual(['201']);
    expect(calls[0]).toContain('action=Project_GetMlByKmdm');
    expect(calls[0]).toContain('kmdm=KM0101');
    const candCall = calls.find((c) => c.includes('Project_GetXmandYp')) ?? '';
    expect(candCall).toContain('kmdm=KM0101');
    expect(candCall).toContain('xmlx=1');
    await expect(fetchProjectMx(fetchFn, '  ')).rejects.toThrow();
  });

  it('insert/delete POST đúng action + payload phẳng {kmdm,xmdm}/{kmdm}', async () => {
    const bodies: unknown[] = [];
    const fetchFn = mockFetch((_input, init) => {
      bodies.push(JSON.parse(init?.body ?? '{}'));
      return { result: { message: 'ok' } };
    });
    await insertProjectMx(fetchFn, 'KM0101', '201');
    await deleteProjectMl(fetchFn, 'KM0101');
    expect(bodies).toEqual([
      { action: 'Project_InsertProjectMx', kmdm: 'KM0101', xmdm: '201' },
      { action: 'Project_DeleteMl', kmdm: 'KM0101' },
    ]);
    await expect(insertProjectMx(fetchFn, '', '201')).rejects.toThrow();
    await expect(insertProjectMx(fetchFn, 'KM0101', '')).rejects.toThrow();
    await expect(deleteProjectMl(fetchFn, '')).rejects.toThrow();
  });

  it('BFF lỗi (ok=false) ném message server, không nuốt thành rỗng', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: false,
      status: 502,
      json: async () => ({ ok: false, error: 'Danh mục vẫn còn mục con, không thể xóa danh mục này!' }),
    })) as unknown as ProjectMxFetch;
    await expect(deleteProjectMl(fetchFn, 'KM01')).rejects.toThrow('mục con');
  });
});

describe('dot-2404 wiring trang du-an (tĩnh)', () => {
  const srcDir = join(process.cwd(), 'src');
  const page = readFileSync(join(srcDir, 'app/to-chuc/du-an/page.tsx'), 'utf8');
  const client = readFileSync(join(srcDir, 'app/to-chuc/du-an/ProjectMxClient.tsx'), 'utf8');
  const lib = readFileSync(join(srcDir, 'app/to-chuc/du-an/project-mx.ts'), 'utf8');
  const actions = readFileSync(join(srcDir, 'lib/base-actions.ts'), 'utf8');

  it('panel Mx gắn dưới CRUD cây, CRUD cũ giữ nguyên action', () => {
    expect(page).toContain('ProjectMxClient');
    expect(page).toContain("listAction: 'Project_TreeViewdata'");
    expect(page).toContain("submitAction: 'Project_InsertMl'");
    expect(page).toContain("updateAction: 'Project_UpdateMl'");
  });

  it('allowlist BFF đủ 5 action mở vòng này (không cần sửa base-actions)', () => {
    for (const a of [
      "'Project_GetProjectMx': 'rows'",
      "'Project_GetXmandYp': 'rows'",
      "'Project_GetSjdm': 'rows'",
      "'Project_InsertProjectMx': 'ack'",
      "'Project_DeleteMl': 'ack'",
    ]) {
      expect(actions).toContain(a);
    }
  });

  it('A157 đã mở ở dot-2520: caller UpdateProjectMx trong lib/client, hết banner chưa mở', () => {
    // dot-2404 giữ A157 đóng vì SQL gốc xóa theo xmdm mọi gói;
    // backend dot-2406 đã sửa lọc kmdm+xmdm+OrganizeId nên
    // dot-2520 mở nút "Xóa khỏi gói" (chi tiết ở test dot2520).
    expect(lib).toContain("'Project_UpdateProjectMx'");
    expect(client).toContain('updateProjectMx');
    expect(client).toContain('Xóa khỏi gói');
    expect(page).not.toContain('Project_UpdateProjectMx');
    expect(client).not.toContain('chưa mở ở cổng mới');
  });
});
