import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDeniedAutoColumn } from '@/lib/emr-ui-helpers';

/**
 * dot-1363 (residual dot-1360, chồng d9f8018fc): hiển thị mã tổ chức ở
 * UsersClient/UserDetailClient bị bỏ/ẩn — chỉ hiện tên tổ chức, khớp
 * denylist dot-1344/1356/1360 (OrganizeId + TopOrganizeId). Consumer
 * không cần mã tổ chức để thao tác: link chi tiết + getRowKey dùng
 * account/id, lọc khoa dùng departmentCode; payload BFF giữ nguyên
 * (client chỉ không khai/đọc mã tổ chức). Comment stale fallback GUID
 * ở api/menu/route.ts sửa theo hành vi dot-1360 (UI hiện '—').
 * Curated HealthCardNo (EmrRecordViews) và kh (PatientFeeViews) giữ
 * nguyên chủ đích — không đụng.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1363 — Users/UserDetail ẩn mã tổ chức', () => {
  it('hai trường đích nằm trong denylist dot-1344/1356', () => {
    expect(isDeniedAutoColumn('OrganizeId')).toBe(true);
    expect(isDeniedAutoColumn('organizeId')).toBe(true);
    expect(isDeniedAutoColumn('TopOrganizeId')).toBe(true);
    expect(isDeniedAutoColumn('topOrganizeId')).toBe(true);
  });

  it('UsersClient không còn mã tổ chức rút gọn/title GUID, cột Tổ chức chỉ tên hoặc —', () => {
    const src = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(src).not.toContain('organizeId');
    expect(src).not.toContain('topOrganizeId');
    expect(src).not.toContain('shortOrgId');
    expect(src).not.toContain('.slice(0, 8)');
    expect(src).not.toContain('mã rút gọn khi');
    expect(src).toContain("header: 'Tổ chức'");
    expect(src).toContain('render: (r: UserRow) => text(r.organizeName)');
    expect(src).toContain('Chỉ hiển thị tên tổ chức');
    // Thao tác không phụ thuộc mã tổ chức: link/key account+id, lọc khoa departmentCode.
    expect(src).toContain('href={`/nguoi-dung/${encodeURIComponent(r.account ?? \'\')}`}');
    expect(src).toContain('getRowKey={(row) => row.account ?? row.id ?? \'\'}');
    expect(src).toContain("params.set('departmentCode', dept)");
  });

  it('UserDetailClient bỏ Mã tổ chức/Tổ chức cấp trên, giữ Tên tổ chức + trường còn lại', () => {
    const src = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(src).not.toContain('row.organizeId');
    expect(src).not.toContain('row.topOrganizeId');
    expect(src).not.toContain('label="Mã tổ chức"');
    expect(src).not.toContain('label="Tổ chức cấp trên"');
    expect(src).toContain('label="Tên tổ chức"');
    expect(src).toContain("row.organizeName || '— (dữ liệu gốc trống");
    expect(src).toContain('label="Tài khoản"');
    expect(src).toContain('label="Mã người dùng"');
    expect(src).toContain('label="Trạng thái khóa"');
  });

  it('api/menu/route.ts comment không còn stale fallback GUID, payload giữ nguyên', () => {
    const src = read('src/app/api/menu/route.ts');
    expect(src).not.toContain('fallback GUID cắt ngắn');
    expect(src).toContain("organizeName=null để UI hiện '—'");
    // Hợp đồng BFF không đổi ở dot này: organizeId/organizeName vẫn trả kèm.
    expect(src).toContain('organizeId,');
    expect(src).toContain('organizeName,');
  });

  it('curated giữ nguyên: HealthCardNo + kh PatientFeeViews không bị strip', () => {
    expect(read('src/components/EmrRecordViews.tsx')).toContain('HealthCardNo');
    expect(read('src/components/PatientFeeViews.tsx')).toMatch(/\bkh\b/);
  });
});
