import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2589 review vòng 97 slice 2 (A423 Project/Index + A424
 * Project/Form kế thừa + A449 SysChargeClassification/Index):
 * Planning/Review — nghiên cứu app HIS tương tự (OpenMRS/Bahmni
 * admin danh mục, Odoo product category): lưới danh mục tách
 * cột hiển thị khỏi field chỉ-form, tham số đọc (keyword/khóa/
 * chế độ cây) phải fail-closed thay vì lặng lẽ đổi nhánh dữ
 * liệu. Senior UI/UX tự approve: giữ nguyên cột/placeholder
 * gốc đã chốt dot-2580, chỉ thêm validator đọc BFF theo tiền
 * lệ ChargeCategory dot-2496, không nút/field giả.
 *
 * A423/A424: Index/Form kế thừa BaseController.View() nhưng repo
 * không có Views/Project/*.cshtml (r45: thuộc 56 route chết chờ
 * user ký bỏ) — trang Next /to-chuc/du-an phục vụ nghiệp vụ
 * ProjectType thật (A153-A155), không promote A423/A424.
 * A449: Views/SysChargeClassification/Index.cshtml thật; lưới
 * 502 từ r94 do entity xt_sffl (SugarTable) vắng demo DB —
 * vendor DDL/backend, không phải defect Next (header/form live
 * PASS r95/r96, banner lỗi trung thực). Defect Next còn lại:
 * 3 action đọc chưa validator — GetTreeGridJson keyword alias
 * keyword/keyWord/key lệch nhau Keyword(r) ưu tiên lặng lẽ +
 * page/rows rác ép thầm + field lạ lên upstream;
 * GetFormJson thiếu/lệch khóa KeyInt null -> row null giả;
 * GetTreeSelectJson treeidFieldName khác "Code" đều coi là
 * nhánh Id (gõ 'code' thường -> select lưu flId thay flCode).
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(
  action: string,
  params: Record<string, string>,
): Promise<Response> {
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: cookie() },
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2589 A449 SysChargeClassification validator BFF đọc', () => {
  it('GetTreeGridJson hợp lệ: trim keyword, page/rows chuẩn, bỏ field lạ/organizeId client', async () => {
    const res = await get('SysChargeClassification_GetTreeGridJson', {
      keyword: '  Khám ',
      page: '1',
      rows: '20',
      organizeId: 'org-khac',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysChargeClassification_GetTreeGridJson', 'paged')).toEqual(
      { keyword: 'Khám', page: 1, rows: 20 },
    );
  });

  it('GetTreeGridJson keyword alias lệch/quá dài, page/rows rác -> 400, không upstream', async () => {
    const bad: Record<string, string>[] = [
      { keyword: 'Khám', key: 'Thuốc' },
      { keyword: 'Khám', keyWord: 'Thuốc' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: 'abc' },
      { rows: '501' },
      { rows: '1.5' },
    ];
    for (const params of bad) {
      callBaseMock.mockClear();
      const res = await get('SysChargeClassification_GetTreeGridJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('GetFormJson khóa hợp lệ chuẩn hoá keyValue; thiếu/lệch khóa -> 400', async () => {
    callBaseMock.mockResolvedValue({ flId: 7 });
    const res = await get('SysChargeClassification_GetFormJson', {
      id: ' 7 ',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysChargeClassification_GetFormJson', 'row')).toEqual({
      keyValue: 7,
    });

    const bad: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: 'abc' },
      { keyValue: '7', id: '8' },
    ];
    for (const params of bad) {
      callBaseMock.mockClear();
      const badRes = await get('SysChargeClassification_GetFormJson', params);
      expect(badRes.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('GetTreeSelectJson chỉ Code/Id; treeidFieldName lạ -> 400', async () => {
    let res = await get('SysChargeClassification_GetTreeSelectJson', {});
    expect(res.status).toBe(200);
    expect(upstream('SysChargeClassification_GetTreeSelectJson', 'rows')).toEqual(
      {},
    );

    callBaseMock.mockClear();
    res = await get('SysChargeClassification_GetTreeSelectJson', {
      treeidFieldName: 'Id',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysChargeClassification_GetTreeSelectJson', 'rows')).toEqual(
      { treeidFieldName: 'Id' },
    );

    for (const value of ['code', 'id', 'flId', 'ParentId']) {
      callBaseMock.mockClear();
      res = await get('SysChargeClassification_GetTreeSelectJson', {
        treeidFieldName: value,
      });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

describe('dot-2589 lock gốc A423/A424/A449', () => {
  it('A423/A424 route chết: không Views/Project, trang du-an giữ nghiệp vụ ProjectType', () => {
    const webRoot = join(
      process.cwd(),
      '..',
      '..',
      '..',
      'Newtouch.HIS.Base',
      'Newtouch.HIS.Base.HOSP.Web',
    );
    expect(existsSync(join(webRoot, 'Views', 'Project'))).toBe(false);
    const page = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/du-an/page.tsx'),
      'utf8',
    );
    expect(page).toContain("listAction: 'Project_TreeViewdata'");
    expect(page).toContain("submitAction: 'Project_InsertMl'");
    expect(page).toContain('hideKeyword: true');
  });

  it('A449 trang Next khớp Index/Form gốc: keyword, cột, ẩn ParentId/py khỏi lưới', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx'),
      'utf8',
    );
    expect(page).toContain("keywordPlaceholder: 'Tên phân loại/Mã phân loại'");
    expect(page).toContain(
      "listAction: 'SysChargeClassification_GetTreeGridJson'",
    );
    expect(page).toContain("{ name: 'flCode', label: 'Mã phân loại'");
    expect(page).toContain("{ name: 'flmc', label: 'Tên phân loại'");
    expect(page).toContain("name: 'ParentId'");
    expect(page).toContain("name: 'py', label: 'Pinyin'");
    expect(page.match(/hideInTable: true/g)).toHaveLength(2);
    expect(page).toContain("placeholder: 'Vui lòng nhập mã'");
    expect(page).toContain("placeholder: 'Vui lòng nhập tên'");
  });
});
