import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { currentOrgOf } from '@/lib/current-org';
import { createSession, getSession, updateSessionOperator } from '@/lib/session';

/**
 * Vòng 19 S4 (mục 44/45 SwithOrg/UserOrgChoose, 43 Home/Default,
 * 30 PersonalInfo, 31 Roles, 38 ClientsData — phía web-mrqc):
 * rà code vòng 18 thấy các defect live sau, sửa tại vòng này:
 * - OrgList trả cơ sở con ZZFAKE137 (TopOrganizeId = cơ sở phiên)
 *   trước chính cơ sở phiên; khớp một lượt organizeId/topOrganizeId
 *   hiện tên cơ sở con như cơ sở hiện tại (Shell qua /api/menu,
 *   thông tin cá nhân) — bằng chứng live vòng 18. Khớp
 *   organizeId trước (lib/current-org).
 * - Trang chủ/thông tin cá nhân lấy thẳng topOrganizeId (trắng
 *   chặn organizeId thật) thay vì chuẩn hóa top -> organize.
 * - Chuyển cơ sở chỉ router.refresh: Shell nạp menu/tên cơ sở một
 *   lần khi mount nên dòng tổ chức hiện tại trên cùng trang vẫn
 *   cũ; nay tải lại toàn trang như gốc, thông báo qua
 *   sessionStorage. Danh tính phiên so hoa/thường + trim như gốc.
 * - Danh sách/chi tiết người dùng + thông tin cá nhân còn ghi
 *   gán/đổi vai trò "chờ quyết mở khóa ghi" trong khi vòng 18 S2
 *   đã mở gán vai trò ở chi tiết người dùng.
 * - Trang chọn cơ sở: hệ thống trả đúng 1 cơ sở khác cơ sở hiện
 *   tại vẫn ghi "không có lựa chọn khác để chuyển đổi" dù nút
 *   chuyển hiện ngay dưới.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

// Thứ tự dòng OrgList thật của dữ liệu demo (DB): cơ sở con
// ZZFAKE137 trước cơ sở phiên DY.
const DEMO_ORGS = [
  {
    organizeId: '13700000-0000-4000-8000-000000000003',
    topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    name: 'ZZFAKE137 Co so gia demo (khong dung that)',
  },
  {
    organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    topOrganizeId: 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8',
    name: 'Benh vien Newtouch HIS',
  },
];

describe('mrqc-r19-s4 cơ sở hiện tại khớp organizeId trước topOrganizeId', () => {
  it('cơ sở con đứng trước không che chính cơ sở phiên', () => {
    expect(currentOrgOf(DEMO_ORGS, '6d5752a7-234a-403e-aa1c-df8b45d3469f')?.name).toBe(
      'Benh vien Newtouch HIS',
    );
    // Sau khi chuyển sang ZZFAKE137, chính nó là cơ sở hiện tại.
    expect(currentOrgOf(DEMO_ORGS, '13700000-0000-4000-8000-000000000003')?.name).toContain(
      'ZZFAKE137',
    );
  });

  it('không có dòng organizeId khớp mới nhận topOrganizeId khớp (dot-1851 giữ)', () => {
    const orgs = [{ organizeId: 'khoa-con', topOrganizeId: 'ORG-B', name: 'Cơ sở B' }];
    expect(currentOrgOf(orgs, 'org-b')?.name).toBe('Cơ sở B');
    expect(currentOrgOf(DEMO_ORGS, 'org-khac')).toBeUndefined();
    expect(currentOrgOf(DEMO_ORGS, null)).toBeUndefined();
    expect(currentOrgOf(DEMO_ORGS, '   ')).toBeUndefined();
    expect(currentOrgOf([], 'org-a')).toBeUndefined();
  });

  it('menu/thông tin cá nhân/chọn cơ sở dùng chung helper, org phiên chuẩn hóa', () => {
    expect(read('app/api/menu/route.ts')).toContain('currentOrgOf(orgs, organizeId)');
    const personal = read('app/thong-tin-ca-nhan/page.tsx');
    expect(personal).toContain('currentOrgOf(orgsRes.value, orgId)');
    expect(personal).toContain('normalizedUserOrganizeId(operator)');
    expect(read('app/chon-co-so/page.tsx')).toContain(
      'currentOrgOf(orgListResult.orgs, currentOrgId)',
    );
    // Vòng 63 S1: trang chủ bỏ fallback DEMO_ORGANIZE_ID —
    // thiếu tổ chức thì chỉ số QC hiện lỗi, không đếm tổ chức
    // demo; assertion cũ cập nhật vòng 64.
    const home = read('app/page.tsx');
    expect(home).toContain('const organizeId = normalizedUserOrganizeId(operator);');
    expect(home).not.toContain('DEMO_ORGANIZE_ID');
  });
});

describe('mrqc-r19-s4 chuyển cơ sở + vai trò không còn trạng thái cũ', () => {
  it('chuyển thành công tải lại toàn trang, thông báo qua sessionStorage', () => {
    const list = read('components/OrgSwitchList.tsx');
    expect(list).toContain('window.location.reload()');
    expect(list).toContain('mrqc-org-switched-name');
    expect(list).not.toContain('router.refresh()');
  });

  it('danh tính phiên khác hoa/đệm vẫn cập nhật, lệch thật vẫn chặn', () => {
    const session = createSession({
      userId: 'b245a633-1976-4dae-9153-58afed9d2b70',
      userCode: 'Admin01',
      organizeId: 'org-a',
      topOrganizeId: 'org-a',
    });
    expect(
      updateSessionOperator(session.id, {
        userId: 'B245A633-1976-4DAE-9153-58AFED9D2B70',
        userCode: ' admin01 ',
        organizeId: 'org-b',
        topOrganizeId: 'org-b',
      }),
    ).toBe(true);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-b');
    expect(
      updateSessionOperator(session.id, {
        userId: 'b245a633-1976-4dae-9153-58afed9d2b70',
        userCode: 'nguoi-khac',
        organizeId: 'org-c',
        topOrganizeId: 'org-c',
      }),
    ).toBe(false);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-b');
  });

  it('không còn ghi gán/đổi vai trò chờ mở khóa ghi ở các trang người dùng', () => {
    for (const p of [
      'app/nguoi-dung/page.tsx',
      'app/nguoi-dung/[account]/page.tsx',
      'app/thong-tin-ca-nhan/page.tsx',
    ]) {
      const s = read(p);
      expect(s).not.toContain('gán/đổi vai trò, đặt lại mật khẩu');
      expect(s).not.toContain('gán/đổi vai trò chờ quyết mở khóa ghi');
      expect(s).toContain('chi tiết người dùng');
    }
  });

  it('một cơ sở khác cơ sở hiện tại vẫn nói chuyển được', () => {
    const page = read('app/chon-co-so/page.tsx');
    expect(page).toContain('switchable[0].isCurrent');
    expect(page).toContain('khác cơ sở hiện tại của phiên');
  });
});
