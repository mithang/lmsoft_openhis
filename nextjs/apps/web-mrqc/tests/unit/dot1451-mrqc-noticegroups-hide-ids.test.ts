import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeNoticeGroups } from '@/lib/notice-group';

function read(rel: string): string {
  return readFileSync(join(process.cwd(), rel), 'utf8');
}

/** Chỉ dòng hiển thị (bỏ comment) để không cấm identifier trong ghi chú kỹ thuật. */
function displayed(rel: string): string {
  return read(rel)
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/)/.test(line))
    .join('\n');
}

describe('dot-1451 MRQC ẩn ID kỹ thuật còn lại NoticeGroups/dashboard (residual dot-1415)', () => {
  it('NoticeGroups: bỏ AppId/DefaultContentData/DefaultOpenPath khỏi cột + chi tiết, giữ nghiệp vụ/rowKey/tìm kiếm', () => {
    const groups = displayed('src/components/NoticeGroups.tsx');
    for (const banned of [
      "field: 'AppId'",
      "field: 'DefaultContentData'",
      "field: 'DefaultOpenPath'",
      "label: 'Ứng dụng'",
      "label: 'Dữ liệu mẫu'",
      "label: 'Đường dẫn mở'",
    ]) {
      expect(groups, `NoticeGroups còn ${banned}`).not.toContain(banned);
    }
    for (const kept of [
      "field: 'GroupTag'",
      "field: 'GroupName'",
      "field: 'DefaultTitle'",
      "field: 'DefaultContent'",
      "field: 'CreatorCode'",
      "map: { '1': 'Đang dùng', '0': 'Ngừng dùng' }",
      "rowKeyFields={['GroupTag']}",
      "clientSearchFields={['GroupTag', 'GroupName', 'GroupDesc']}",
      'apiPath="/api/qc/thong-bao/nhom"',
    ]) {
      expect(groups).toContain(kept);
    }
  });

  it('payload/strip giữ nguyên: normalize không xóa trường kỹ thuật, manage-api vẫn preserve + strip JSON như dot-1361/1375/1387', () => {
    const row = {
      GroupTag: 'ZKNotice01',
      GroupName: 'Tin nhan to kiem soat benh an',
      AppId: 'MRQC',
      DefaultContentData: '{"AppId":"MRQC"}',
      DefaultOpenPath: '/MRQC/Index',
      zt: '1',
    };
    expect(normalizeNoticeGroups([row])).toEqual([row]);
    const api = displayed('src/lib/manage-api.ts');
    // dot-2248: GetNoticeGroup bo .nullable() (rong -> FAIL) nen data khong con ?? [].
    expect(api).toContain("stripPayload(data, ['AppId', 'CreatorCode']).map((g) => ({");
    expect(api).toContain(
      "DefaultContentData: stripJsonString(g.DefaultContentData, ['AppId', 'CreatorCode'])",
    );
  });

  it('dashboard: không còn “mã truy cập dịch vụ”, nhãn quyền truy cập đúng nghĩa', () => {
    const home = displayed('src/app/page.tsx');
    expect(home).not.toContain('mã truy cập dịch vụ');
    expect(home).toContain('quyền truy cập của hệ thống');
    expect(home).toContain('trang chủ đã kết nối bằng quyền này');
  });

  it('organizeName rỗng/khoảng trắng hiện “—” ở danh sách + chi tiết người dùng, tên thật giữ nguyên', () => {
    const list = displayed('src/app/nguoi-dung/UsersClient.tsx');
    expect(list).not.toContain("r.organizeName ?? '—'");
    expect(list).toContain("(r.organizeName?.trim() ? r.organizeName : '—')");
    const detail = displayed('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).not.toContain('row.organizeName ??');
    expect(detail).toContain(
      "row.organizeName?.trim() ? row.organizeName : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'",
    );
    const show = (organizeName: string | null) => (organizeName?.trim() ? organizeName : '—');
    expect(show('')).toBe('—');
    expect(show('   ')).toBe('—');
    expect(show(null)).toBe('—');
    expect(show('Bệnh viện mẫu')).toBe('Bệnh viện mẫu');
  });

  it('không đụng chính sách Sfzh/HealthCardNo', () => {
    const patient = displayed('src/app/benh-nhan-trung-tam/page.tsx');
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
  });
});
