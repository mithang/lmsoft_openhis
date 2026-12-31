import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 96 slice S3 web-base-web — khuyết a11y còn sót ở
 * AppOrgAuthClient (cặp song sinh vòng 94 SystemAppsClient,
 * vòng 95 OrgsClient): cơ sở chưa đặt tên, không mã.
 *
 * Planning: parser parseAuthOrgNodes chỉ chặn trùng id;
 * name rỗng thành '(chưa đặt tên)' và code rỗng thành null
 * đều qua, nên nhiều dòng chưa đặt tên + không mã cùng tồn
 * tại hợp lệ (id GUID thô không hiện). Nhưng ô tích ủy
 * quyền — thao tác ghi thật — có tên truy cập giống hệt
 * nhau "(chưa đặt tên) — ủy quyền cho ứng dụng X" và chữ
 * hiện cũng giống hệt, nên trình đọc màn hình lẫn người
 * nhìn đều không phân biệt được đang tích cơ sở nào, dễ
 * ủy quyền nhầm cơ sở.
 * Review: không bịa tên/mã, không hiện id GUID — phân biệt
 * bằng vị trí dòng trong danh sách gốc (orgs, ổn định khi
 * lọc tìm kiếm) như vòng 94/95. Dòng có tên hoặc có mã giữ
 * nguyên nhãn/chữ hiện cũ; dòng trùng tên thật có mã vẫn
 * phân biệt bằng mã, trùng tên không mã là residual ghi
 * nhận. Tên ứng dụng chưa đặt tên trùng trong ô chọn ứng
 * dụng cũng là residual ngoài khuyết này.
 * Development: test đỏ trước, chỉ AppOrgAuthClient.
 * Testing: targeted vòng 96 + hồi quy a11y liên quan.
 * Guard cũ dot-r22-s4-a11y khóa nguyên văn aria-label cũ —
 * mã hóa chính mô hình gây lỗi, ngoài phạm vi slice này,
 * parent cập nhật guard khi gộp. Guard quét tĩnh, không
 * thay kiểm chứng trình đọc màn hình thật (BLOCKED trong
 * VM: không có NVDA/VoiceOver/Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const client = read('src/components/AppOrgAuthClient.tsx');
const lib = read('src/lib/app-org-auth.ts');

describe('vòng 96 S3 — cơ sở chưa đặt tên/không mã phân biệt được khi ủy quyền', () => {
  it('parser cho phép nhiều dòng tên rỗng + mã rỗng (nền của khuyết)', () => {
    expect(lib).toContain(
      "out.push({ id, name: name ?? '(chưa đặt tên)', code, checked: checkstate > 0 });",
    );
    expect(lib).toContain('return t === \'\' ? null : t;');
  });

  it('tên truy cập ô tích dòng chưa đặt tên/không mã kèm vị trí dòng gốc', () => {
    expect(client).toContain(
      "aria-label={`${org.name}${org.code ? ` (${org.code})` : org.name === '(chưa đặt tên)' ? ` — dòng ${(orgs ?? []).indexOf(org) + 1} trong danh sách cơ sở` : ''} — ủy quyền cho ứng dụng ${appName || 'đang chọn'}`}",
    );
    expect(client).not.toContain(
      "aria-label={`${org.name}${org.code ? ` (${org.code})` : ''} — ủy quyền cho ứng dụng ${appName || 'đang chọn'}`}",
    );
  });

  it('chữ hiện của dòng chưa đặt tên/không mã nêu cùng vị trí dòng', () => {
    expect(client).toContain(
      "{org.name === '(chưa đặt tên)' && !org.code ? (",
    );
    expect(client).toContain(
      '— dòng {(orgs ?? []).indexOf(org) + 1} trong danh sách cơ sở',
    );
  });

  it('giữ nguyên khóa dòng theo id, đích chạm 44px và một xanh #003087', () => {
    expect(client).toContain('<li key={org.id}>');
    expect(client).toContain('data-testid={`app-org-auth-check-${org.id}`}');
    expect(client).toContain('min-h-[44px]');
    expect(client).toContain('accent-[#003087]');
  });
});
