import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2655 (review119 X-21, slice2): residual sau dot-2652 (phân
 * trang landmark). Audit tĩnh tại base fe914b8a5: section/form/nav
 * đã đủ tên, đếm chính đã aria-live; họ còn sót thật:
 * 1. Nút dòng CatalogClient (onSelectRow, vd "Xem bác sĩ" ở
 *    ChucVuClient) trùng tên mọi dòng, không aria-label định danh
 *    dòng như Orgs/SystemApps/BaseCrud (WCAG 2.4.6/4.1.2).
 * 2. Panel chi tiết inline OrgsClient/SystemAppsClient mở từ nút
 *    dòng nhưng nút không aria-expanded/aria-controls, section
 *    landmark tên chung "Chi tiết …" không gắn heading, và bấm
 *    "Đóng chi tiết" thì nút đóng unmount nên focus rơi về BODY
 *    (mẫu trả focus dot-2578 hộp chọn người dùng).
 * 3. Cây loại từ điển ItemsDataByType role=tree nhưng mọi
 *    treeitem đều là điểm dừng Tab (thiếu roving tabindex theo
 *    APG tree pattern; mũi tên/Home/End đã có dot-2649).
 * 4. Dòng trạng thái đổi sau thao tác chưa live: "Đã chọn: …"
 *    OrganizeLookup (role=status), đếm ký tự NoticeSendForm
 *    (aria-live polite, mẫu GOV.UK character count; vẫn là
 *    aria-describedby của textarea).
 * Residual: Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 ghi nhận theo route —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot-2655 X-21 disclosure + tree roving + row label + live status', () => {
  it('nút dòng CatalogClient aria-label gồm selectLabel + định danh dòng', () => {
    const src = read('src/components/CatalogClient.tsx');
    expect(src).toContain('aria-label={`${selectLabel} ${rowIdentity(r)}`}');
    // Định danh lấy từ 2 cột đầu đang hiện (mã + tên), bỏ ô trống '—'.
    expect(src).toContain('const rowIdentity = (r: Row): string =>');
    expect(src).toContain('.slice(0, 2)');
  });

  it('OrgsClient: nút dòng expanded/controls, panel gắn heading, đóng trả focus', () => {
    const src = read('src/components/OrgsClient.tsx');
    expect(src).toContain('aria-expanded={selectedIdx === (orgs ?? []).indexOf(r)}');
    expect(src).toContain("? 'org-detail-panel' : undefined");
    expect(src).toContain('id="org-detail-panel"');
    expect(src).toContain('aria-labelledby="org-detail-heading"');
    expect(src).toContain('id="org-detail-heading"');
    expect(src).toContain('id={`org-detail-btn-${(orgs ?? []).indexOf(r)}`}');
    // dot-2712: fallback ô tìm khi dòng đã bị lọc khỏi lưới.
    expect(src).toContain("document.getElementById(`org-detail-btn-${selectedIdx}`)");
  });

  it('SystemAppsClient: nút dòng expanded/controls, panel gắn heading, đóng trả focus', () => {
    const src = read('src/components/SystemAppsClient.tsx');
    expect(src).toContain('aria-expanded={selectedId === r.appId}');
    expect(src).toContain("? 'app-detail-panel' : undefined");
    expect(src).toContain('id="app-detail-panel"');
    expect(src).toContain('aria-labelledby="app-detail-heading"');
    expect(src).toContain('id="app-detail-heading"');
    expect(src).toContain('id={`app-detail-btn-${(apps ?? []).indexOf(r)}`}');
    // dot-2712: fallback ô tìm khi dòng đã bị lọc khỏi lưới.
    expect(src).toContain('document.getElementById(`app-detail-btn-${selectedIdx}`)');
  });

  it('cây loại từ điển roving tabindex: một treeitem tabbable', () => {
    const src = read('src/components/ItemsDataByType.tsx');
    expect(src).toContain('const tabbableId =');
    expect(src).toContain('tabIndex={node.id === tabbableId ? 0 : -1}');
    // Mũi tên/Home/End + aria-selected/aria-level giữ nguyên.
    expect(src).toContain('aria-selected={node.id === selectedId}');
    expect(src).toContain('aria-level={depth + 1}');
  });

  it('dòng trạng thái còn sót live: Đã chọn OrganizeLookup + đếm ký tự NoticeSendForm', () => {
    const org = read('src/app/to-chuc/OrganizeLookup.tsx');
    // dot-2698: thêm id org-selected-status để select aria-controls tới.
    expect(org).toMatch(
      /<p id="org-selected-status" role="status" className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800">\s*Đã chọn:/,
    );
    const notice = read('src/components/NoticeSendForm.tsx');
    expect(notice).toMatch(
      /<span id="notice-message-count" aria-live="polite" className="mt-1 block text-xs text-slate-500">/,
    );
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2655');
  });
});
