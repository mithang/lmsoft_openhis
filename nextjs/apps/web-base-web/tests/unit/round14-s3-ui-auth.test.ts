import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APP_ORG_AUTH_CHANGED_EVENT,
  buildUpdateAuthPayload,
  isAppOrgAuthAllAction,
  parseAuthOrgNodes,
} from '@/lib/app-org-auth';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { buildBaseEnvelope } from '@/lib/base-api';

/**
 * Vòng 14 slice S3 web-base-web — phía Next UI/BFF trang
 * /ung-dung/co-so, mục LC-036 đến LC-039 (ủy quyền cơ sở cho ứng
 * dụng). Quy trình sáu bước ghi ở docs/round14-s3-workflow.md.
 *
 * Gốc lỗi chính: `appid` là tham số nghiệp vụ của
 * Organize_GetAuthOrganizeList (gốc Areas Organizes.cshtml gửi
 * {appid: keyValue}) nhưng lại nằm trong danh sách khóa identity
 * cấm của BFF, bị cắt ở cả sanitizeBasePayload lẫn
 * buildBaseEnvelope. Backend thiếu appid rơi nhánh non-Areas:
 * chỉ tổ chức cấp cao nhất, checkstate luôn 0 — trạng thái tích
 * luôn rỗng giả, lưu tiếp sẽ ghi đè ủy quyền thật, cấp tất cả
 * xong đọc lại vẫn 0. Nay chỉ đúng action này được giữ appid
 * chuỗi cấp cao nhất ở cả hai lớp; thiếu/trắng/trùng appid thì
 * BFF chặn 400, không hiện trạng thái rỗng giả.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const client = read('src/components/AppOrgAuthClient.tsx');
const crud = read('src/components/BaseCrudClient.tsx');
const page = read('src/app/ung-dung/co-so/page.tsx');
const bff = read('src/lib/base-bff.ts');

describe('vòng 14 S3 — mapping checkstate LC-036', () => {
  it('Node backend thật: id/text/value/parentId/showcheck/checkstate số nguyên', () => {
    // Shape đúng object ẩn danh Node(...) của HOSP.API: checkstate
    // là int Count, field chữ thường; thêm field lạ vẫn qua.
    expect(
      parseAuthOrgNodes(
        [
          {
            id: 'org-1',
            text: 'Bệnh viện A',
            value: 'BV01',
            parentId: null,
            isexpand: true,
            complete: true,
            showcheck: true,
            checkstate: 1,
            hasChildren: false,
            img: null,
            ex1: null,
            code: null,
            ex3: null,
          },
          {
            id: 'org-2',
            text: 'Phòng khám B',
            value: null,
            parentId: null,
            showcheck: true,
            checkstate: 0,
          },
          {
            id: 'org-3',
            text: 'Cơ sở C',
            value: 'CS03',
            parentId: null,
            showcheck: true,
            checkstate: 2,
          },
        ],
        3,
      ),
    ).toEqual([
      { id: 'org-1', name: 'Bệnh viện A', code: 'BV01', checked: true },
      { id: 'org-2', name: 'Phòng khám B', code: null, checked: false },
      { id: 'org-3', name: 'Cơ sở C', code: 'CS03', checked: true },
    ]);
    expect(parseAuthOrgNodes([], 0)).toEqual([]);
  });

  it('checkstate chuỗi/boolean/lẻ/âm/thiếu hoặc sai tên field -> null, không đoán', () => {
    const node = {
      id: 'org-1',
      text: 'Bệnh viện A',
      value: 'BV01',
      parentId: null,
      showcheck: true,
      checkstate: 1,
    };
    for (const checkstate of ['1', '0', true, false, 0.5, -1, null, [1], {}]) {
      expect(parseAuthOrgNodes([{ ...node, checkstate }], 1)).toBeNull();
    }
    const { checkstate: _drop, ...noState } = node;
    expect(parseAuthOrgNodes([noState], 1)).toBeNull();
    // Tên field khác hoa-thường không phải spec Node backend.
    expect(
      parseAuthOrgNodes([{ ...noState, checkState: 1 }], 1),
    ).toBeNull();
    expect(
      parseAuthOrgNodes([{ ...noState, Checked: true }], 1),
    ).toBeNull();
  });
});

describe('vòng 14 S3 — appid qua BFF đúng một action', () => {
  it('sanitize giữ appid/appId cấp cao nhất chỉ cho Organize_GetAuthOrganizeList', () => {
    expect(
      sanitizeBasePayload({ appid: 'app-1' }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({ appid: 'app-1' });
    expect(
      sanitizeBasePayload({ appId: 'app-1' }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({ appId: 'app-1' });
    // Cùng action vẫn cắt khóa cấm khác và appid lồng sâu.
    expect(
      sanitizeBasePayload(
        {
          appid: 'app-1',
          OrganizeId: 'org-khac',
          userCode: 'gia',
          entity: { appid: 'app-2', Name: 'Cơ sở' },
          items: [{ AppId: 'app-3', px: 1 }],
        },
        'Organize_GetAuthOrganizeList',
      ),
    ).toEqual({
      appid: 'app-1',
      entity: { Name: 'Cơ sở' },
      items: [{ px: 1 }],
    });
    // appid không phải chuỗi bị cắt, BFF sẽ chặn 400 ở dispatch.
    expect(
      sanitizeBasePayload({ appid: 1 }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({});
    expect(
      sanitizeBasePayload({ appid: true }, 'Organize_GetAuthOrganizeList'),
    ).toEqual({});
  });

  it('action khác / không khai action: appid vẫn bị cắt như cũ', () => {
    expect(
      sanitizeBasePayload({ appid: 'app-1', keyword: 'a' }, 'Organize_GetGridJson'),
    ).toEqual({ keyword: 'a' });
    expect(
      sanitizeBasePayload(
        { appId: 'app-1', keyValue: 'app-1', orgList: ['org-1'] },
        'Application_UpdateAuthOrganizeList',
      ),
    ).toEqual({ keyValue: 'app-1', orgList: ['org-1'] });
    expect(sanitizeBasePayload({ appid: 'app-1' })).toEqual({});
  });

  it('envelope giữ appid chỉ cho đúng action, identity server vẫn ghi đè', () => {
    const env = buildBaseEnvelope(
      { appid: 'app-1', OrganizeId: 'org-khac', userCode: 'gia' },
      'tok-1',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      new Date('2026-12-30T01:00:00Z'),
      'Organize_GetAuthOrganizeList',
    );
    expect(env.appid).toBe('app-1');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');

    const other = buildBaseEnvelope(
      { appid: 'app-1', keyword: 'a' },
      'tok-1',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      new Date('2026-12-30T01:00:00Z'),
      'Organize_GetGridJson',
    );
    expect('appid' in other).toBe(false);
    expect(other.keyword).toBe('a');
  });

  it('dispatch truyền action vào sanitize và chặn appid thiếu/trắng/trùng bằng 400', () => {
    expect(bff).toContain('sanitizeBasePayload(rawInput, action)');
    expect(bff).toContain("action === 'Organize_GetAuthOrganizeList'");
    expect(bff).toContain('Vui lòng chọn ứng dụng cần xem ủy quyền cơ sở');
    expect(bff).toContain('payload.appid = appIdValue.trim()');
  });
});

describe('vòng 14 S3 — lưu, cấp/thu tất cả, nút hàng, refetch LC-037..039', () => {
  it('payload lưu từng cơ sở: rỗng/trùng/trắng bị chặn, hợp lệ giữ nguyên thứ tự', () => {
    expect(buildUpdateAuthPayload('app-1', [])).toBeNull();
    expect(buildUpdateAuthPayload(' ', ['org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', ['org-1', ' org-1 '])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', ['org-1', ''])).toBeNull();
    expect(buildUpdateAuthPayload(' app-1 ', [' org-2 ', 'org-1'])).toEqual({
      keyValue: 'app-1',
      orgList: ['org-2', 'org-1'],
    });
  });

  it('sau ghi đọc lại checkstate thật, lỗi nhóm cũ bị xóa, đọc lại lỗi nói rõ', () => {
    expect(client).toContain('let reloaded = await loadOrgs(appId)'); // vòng 16 S1: đọc lại thêm khi có thay đổi bên ngoài lúc đang ghi
    expect(client).toContain('Chưa tải lại được trạng thái ủy quyền mới nhất');
    expect(client).toContain("void runWrite('Application_UpdateAuthOrganizeList'");
    expect(client).toContain("void runWrite('Application_AuthAllOrganize'");
    expect(client).toContain("void runWrite('Application_AuthCancelAllOrganize'");
    // runWrite xóa groupError trước khi ghi.
    const runWrite = client.slice(client.indexOf('async function runWrite'));
    expect(runWrite.indexOf('setGroupError(null)')).toBeLessThan(
      runWrite.indexOf('await bffPost'),
    );
  });

  it('nút hàng có xác nhận như gốc và phát sự kiện để mục 01 tải lại', () => {
    expect(page).toContain(
      "confirm: 'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.'",
    );
    expect(page).toContain(
      "confirm: 'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.'",
    );
    expect(isAppOrgAuthAllAction('Application_AuthAllOrganize')).toBe(true);
    expect(isAppOrgAuthAllAction('Application_AuthCancelAllOrganize')).toBe(true);
    expect(isAppOrgAuthAllAction('Application_UpdateAuthOrganizeList')).toBe(false);
    expect(crud).toContain('APP_ORG_AUTH_CHANGED_EVENT');
    expect(crud).toContain('isAppOrgAuthAllAction(a.action)');
    expect(client).toContain('APP_ORG_AUTH_CHANGED_EVENT');
    expect(APP_ORG_AUTH_CHANGED_EVENT).toBe('his:app-org-auth-changed');
  });

  it('đang sửa dở mà nút hàng ghi: khóa Lưu + ô tích, có nút tải lại trạng thái', () => {
    expect(client).toContain('data-testid="app-org-auth-stale"');
    expect(client).toContain('data-testid="app-org-auth-stale-reload"');
    expect(client).toContain('aria-disabled={busy || !dirty || staleAuth}'); // vòng 32 S3: aria-disabled thay disabled gốc, cùng điều kiện khóa
    expect(client).toContain('aria-disabled={busy || staleAuth}'); // vòng 32 S3: aria-disabled thay disabled gốc, cùng điều kiện khóa
    expect(client).toContain('Tải lại trạng thái ủy quyền');
  });

  it('đọc danh sách cơ sở lỗi: có nút tải lại tại chỗ, không kẹt trang', () => {
    expect(client).toContain('data-testid="app-org-auth-orgs-retry"');
    expect(client).toContain('Tải lại danh sách cơ sở');
  });
});

describe('vòng 14 S3 — probe rỗng group-error', () => {
  it('bỏ tích hết rồi lưu: lỗi gắn nhóm, hướng sang Hủy tất cả, focus ô tích', () => {
    expect(client).toContain('data-testid="app-org-auth-group-error"');
    expect(client).toContain('aria-describedby={groupError ? groupErrorId : undefined}');
    expect(client).toContain(
      'Chưa chọn cơ sở nào. Hệ thống gốc không lưu danh sách rỗng — muốn thu hết quyền, dùng nút “Hủy tất cả”.',
    );
    expect(client).toContain('[data-testid^="app-org-auth-check-"]');
    // Từ khóa ẩn hết ô tích thì xóa từ khóa trước khi focus.
    expect(client).toContain('if (filtered.length === 0 && query) setQuery(\'\')');
  });

  it('premium ocean, tiếng Việt có dấu, mobile không tràn trong phạm vi sửa', () => {
    const scope = client + page;
    expect(scope).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(scope).not.toMatch(/[぀-ヿ㐀-䶿一-鿿]/);
    expect(client).toContain('overflow-y-auto overflow-x-hidden');
    expect(client).toContain('[overflow-wrap:anywhere]');
    expect(client).toContain('min-h-[44px]');
  });
});
