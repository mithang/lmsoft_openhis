import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-3350 parity nhóm B vòng 2 — mục 32 ma trận dot-3343
 * Organize/GetGridJson: trước đây allowlist BFF có action nhưng
 * caller UI = 0 (trang /co-so chỉ dùng biến thể cây HOSP
 * Organize_GetTreeGridJson + panel API.Manage chỉ trả tên). Nay lưới
 * chỉ-đọc đúng màn hình gốc Base Web nối caller thật; cây CRUD quản
 * trị giữ nguyên vì SubmitForm qua API bắt buộc cơ sở cấp trên.
 */
const app = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const repo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

describe('dot-3350 Organize/GetGridJson parity', () => {
  it('gốc: lưới phẳng cấp cao nhất, keyword Tên/Mã, cột đúng Index.cshtml', () => {
    const view = repo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Organize/Index.cshtml',
    );
    expect(view).toContain('url: "/Organize/GetGridJson"');
    expect(view).toContain('placeholder="Tên/Mã"');
    const cols = [...view.matchAll(/label: ['"]([^'"]+)['"], name: ['"](\w+)['"]/g)].map(
      (m) => [m[2], m[1]],
    );
    expect(cols).toEqual([
      ['Id', 'Khóa chính'], // hidden: true ở gốc, Next dùng idField
      ['Name', 'Tên'],
      ['Code', 'Mã'],
      ['ShortName', 'Tên viết tắt'],
      ['CategoryCode', 'Phân loại cơ sở'],
      ['TelePhone', 'Điện thoại'],
      ['WeChat', 'WeChat'],
      ['Fax', 'Fax'],
      ['Email', 'Email'],
      ['Address', 'Địa chỉ'],
      ['Description', 'Ghi chú'],
      ['px', 'Thứ tự'],
      ['zt', 'Hiệu lực'],
      ['CreateTime', 'Thời gian tạo'],
      ['LastModifyTime', 'Thời gian sửa cuối'],
    ]);
    const ctrl = repo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Sys/OrganizeController.cs',
    );
    expect(ctrl).toContain('GetPagintionListByTopOrg(pagination, keyword)');
    const repoCs = repo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysOrganizeRepo.cs',
    );
    expect(repoCs).toContain('where ParentId is null');
  });

  it('/co-so: caller thật GetGridJson chỉ-đọc, cột đúng thứ tự gốc, hết panel thiếu dữ liệu', () => {
    const page = app('src/app/co-so/page.tsx');
    expect(page).toContain('<TopOrgsClient />');
    expect(page).not.toContain('<OrgsClient');
    expect(page).not.toContain('chỉ trả 1 cơ sở');
    const grid = app('src/components/TopOrgsClient.tsx');
    expect(grid).toContain("listAction: 'Organize_GetGridJson'");
    expect(grid).toContain("keywordPlaceholder: 'Tên/Mã'");
    // Chỉ đọc: không khai submit/delete/form cho lưới cấp cao nhất,
    // không nút thêm/sửa/xóa giả trên phạm vi API không ghi được.
    expect(grid).not.toContain('submitAction');
    expect(grid).not.toContain('deleteAction');
    expect(grid).not.toContain('formAction');
    const fields = [...grid.matchAll(/\{ name: '(\w+)', label: '([^']+)'/g)].map(
      (m) => [m[1], m[2]],
    );
    expect(fields).toEqual([
      ['Name', 'Tên'],
      ['Code', 'Mã'],
      ['ShortName', 'Tên viết tắt'],
      ['CategoryCode', 'Phân loại cơ sở'],
      ['TelePhone', 'Điện thoại'],
      ['WeChat', 'WeChat'],
      ['Fax', 'Fax'],
      ['Email', 'Email'],
      ['Address', 'Địa chỉ'],
      ['Description', 'Ghi chú'],
      ['px', 'Thứ tự'],
      ['zt', 'Hiệu lực'],
      ['CreateTime', 'Thời gian tạo'],
      ['LastModifyTime', 'Thời gian sửa cuối'],
    ]);
    // Phân loại cơ sở hiện nhãn OrganizeType như formatter gốc.
    expect(grid).toContain("params: { code: 'OrganizeType' }");
  });

  it('cây quản trị CRUD giữ nguyên (SubmitForm bắt buộc cấp trên)', () => {
    const page = app('src/app/co-so/page.tsx');
    expect(page).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(page).toContain("formAction: 'Organize_GetFormJson'");
    expect(page).toContain("submitAction: 'Organize_SubmitForm'");
    expect(page).toContain("deleteAction: 'Organize_DeleteForm'");
    expect(BASE_READ_ACTIONS['Organize_GetGridJson']).toBe('paged');
    expect(BASE_READ_ACTIONS['Organize_GetTreeGridJson']).toBe('paged');
  });

  it('envelope paged gốc {rows,total,page,records} qua normalizeRows, lệch spec -> null', () => {
    const row = { Id: 'org-1', Name: 'Bệnh viện A', Code: 'BV01', ParentId: null, zt: '1' };
    expect(normalizeRows({ rows: [row], total: 1, page: 1, records: 1 })).toEqual({
      rows: [row],
      total: 1,
    });
    expect(normalizeRows({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
    });
    expect(normalizeRows({ rows: [null], total: 1, page: 1, records: 1 })).toBeNull();
    expect(normalizeRows({ rows: [row], total: 1, page: 1 })).toBeNull();
  });
});
