import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2746 (review136 X-21, slice2): residual ghi nhận ở dot-2740
 * — RoleClient + BaseCrudClient (nav chính + nav quyền qx) chưa có
 * focus-return phân trang, nút phân trang thiếu id/aria-controls.
 *
 * Defect thật trên base 0cd89cb9f: nút "Trang trước/sau" (và nút
 * "Tìm quyền" qx) disabled={loading} — bấm bằng bàn phím, nút đang
 * focus bị disabled suốt chu kỳ tải nên focus rơi BODY; tải xong
 * không ai trả focus (trang biên nút gốc còn disabled vĩnh viễn),
 * người dùng bàn phím/SR mất vị trí, phải Tab lại từ đầu trang mỗi
 * lần sang trang. Announcer đếm aria-live đã có ở cả 3 nav, nhưng
 * nút không khai aria-controls tới panel lưới đích (lưới Role
 * không có id, lưới BaseCrud/qx không có id) nên quan hệ điều
 * khiển không máy đọc được.
 *
 * Quy trình 6 bước — Planning: nghiên cứu mẫu tương tự trong
 * portal (CatalogClient dot-2712, Diagnose/Dictionary dot-2734,
 * 4 board dot-2740) + WAI-ARIA APG focus management vùng kết quả
 * bất đồng bộ. Senior UI/UX tự approve:
 * - Handler ghi pending {nút gốc, nút kề, panel}; effect chỉ tiêu
 *   pending sau chu kỳ loading thật (armed gate: thấy loading=true
 *   mới arm, loading=false mới tiêu) — tải đầu/search/reload khác
 *   không cướp focus.
 * - Đích: nút gốc enabled → nút kề enabled (trang biên) → panel
 *   lưới (lỗi/rỗng cả hai nút disabled); chỉ khi activeElement là
 *   BODY (đã Tab đi nơi khác thì không cướp).
 * - Role: bọc nhánh loading/rỗng/lưới trong panel luôn mounted
 *   id=role-grid-panel (region + tabIndex -1) để aria-controls
 *   luôn trỏ đích tồn tại và fallback focus có đích khi lỗi/rỗng
 *   (lưới tự unmount ở hai nhánh đó). BaseCrud: gắn id panel vào
 *   region cuộn luôn mounted sẵn có (chính + qx), tiền tố useId
 *   theo instance như các panel phụ dot-2667.
 * - Nút "Tìm quyền" qx cùng defect disabled={qxLoading} trong
 *   cùng panel: ghi pending gốc=chính nó, kề=Trang sau qx.
 * - Không đổi nhãn/flow/nghiệp vụ/API/payload/announcer. X-21 giữ
 *   PARTIAL, ma trận không tự promote (chưa live-check sau sửa,
 *   parent/web-checker quyết).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2746 X-21 RoleClient focus phân trang về nút gốc/kề/panel', () => {
  const src = () => read('src/app/to-chuc/vai-tro/RoleClient.tsx');

  it('pending + armed gate: chỉ tiêu sau chu kỳ loading thật', () => {
    const s = src();
    expect(s).toContain(
      'const pageFocusRef = useRef<{ id: string; fallbackId: string } | null>(null)',
    );
    expect(s).toContain('const pageFocusArmedRef = useRef(false)');
    const start = s.indexOf('// dot-2746');
    expect(start).toBeGreaterThan(-1);
    const fx = s.slice(start, s.indexOf('}, [loading]);', start));
    expect(fx).toContain('pageFocusArmedRef.current = true');
    const armGuard = fx.indexOf('if (!pageFocusArmedRef.current) return;');
    const consume = fx.indexOf('pageFocusRef.current = null');
    expect(armGuard).toBeGreaterThan(-1);
    expect(consume).toBeGreaterThan(armGuard);
  });

  it('đích gốc enabled → kề enabled → panel, chỉ khi focus rơi BODY', () => {
    const s = src();
    const start = s.indexOf('// dot-2746');
    const fx = s.slice(start, s.indexOf('}, [loading]);', start));
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('document.getElementById(target.id)');
    expect(fx).toContain('document.getElementById(target.fallbackId)');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!sibling.disabled');
    expect(fx).toContain("document.getElementById('role-grid-panel')?.focus()");
  });

  it('panel lưới luôn mounted (region, tabIndex -1) bọc loading/rỗng/lưới', () => {
    const s = src();
    expect(s).toContain(
      '<div id="role-grid-panel" tabIndex={-1} role="region" aria-label="Danh sách vai trò">',
    );
    const panel = s.indexOf('id="role-grid-panel"');
    expect(s.indexOf('Đang tải danh sách vai trò…')).toBeGreaterThan(panel);
    expect(s.indexOf('aria-label="Bảng Danh sách vai trò (cuộn ngang)"')).toBeGreaterThan(panel);
  });

  it('nút phân trang có id + aria-controls panel + handler ghi gốc/kề', () => {
    const s = src();
    expect(s).toContain('id="role-prev-page-btn"');
    expect(s).toContain('id="role-next-page-btn"');
    expect(s.match(/aria-controls="role-grid-panel"/g)).toHaveLength(2);
    expect(s).toContain("{ id: 'role-prev-page-btn', fallbackId: 'role-next-page-btn' }");
    expect(s).toContain("{ id: 'role-next-page-btn', fallbackId: 'role-prev-page-btn' }");
  });
});

describe('dot-2746 X-21 BaseCrudClient focus phân trang (chính + qx)', () => {
  const src = () => read('src/components/BaseCrudClient.tsx');

  it('hai pending/armed riêng cho nav chính và nav qx', () => {
    const s = src();
    expect(s).toContain(
      'const pageFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
    );
    expect(s).toContain(
      'const qxFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
    );
    expect(s).toContain('const pageFocusArmedRef = useRef(false)');
    expect(s).toContain('const qxFocusArmedRef = useRef(false)');
    expect(s).toContain('}, [loading]);');
    expect(s).toContain('}, [qxLoading]);');
  });

  it('helper tiêu pending: armed gate trước, BODY-only, gốc → kề → panel', () => {
    const s = src();
    const start = s.indexOf('// dot-2746');
    expect(start).toBeGreaterThan(-1);
    const helper = s.slice(start, s.indexOf('useEffect(() => {', start));
    expect(helper).toContain('armedRef.current = true');
    const armGuard = helper.indexOf('if (!armedRef.current) return;');
    const consume = helper.indexOf('pendingRef.current = null');
    expect(armGuard).toBeGreaterThan(-1);
    expect(consume).toBeGreaterThan(armGuard);
    expect(helper).toContain('document.activeElement === document.body');
    expect(helper).toContain('!origin.disabled');
    expect(helper).toContain('!sibling.disabled');
    expect(helper).toContain('document.getElementById(target.panelId)?.focus()');
  });

  it('panel lưới chính + qx có id theo instance, nút khai aria-controls', () => {
    const s = src();
    expect(s).toContain('id={`${datalistIdPrefix}-grid-panel`}');
    expect(s).toContain('id={`${datalistIdPrefix}-qx-grid-panel`}');
    expect(s.match(/aria-controls=\{`\$\{datalistIdPrefix\}-grid-panel`\}/g)).toHaveLength(2);
    expect(s.match(/aria-controls=\{`\$\{datalistIdPrefix\}-qx-grid-panel`\}/g)).toHaveLength(3);
  });

  it('handler phân trang chính/qx + Tìm quyền ghi gốc/kề/panel', () => {
    const s = src();
    expect(s).toContain('id={`${datalistIdPrefix}-prev-page-btn`}');
    expect(s).toContain('id={`${datalistIdPrefix}-next-page-btn`}');
    expect(s).toContain('id={`${datalistIdPrefix}-qx-prev-page-btn`}');
    expect(s).toContain('id={`${datalistIdPrefix}-qx-next-page-btn`}');
    expect(s).toContain('id={`${datalistIdPrefix}-qx-search-btn`}');
    expect(s).toContain("id: `${datalistIdPrefix}-next-page-btn`");
    expect(s).toContain("fallbackId: `${datalistIdPrefix}-prev-page-btn`");
    expect(s).toContain("panelId: `${datalistIdPrefix}-grid-panel`");
    expect(s).toContain("id: `${datalistIdPrefix}-qx-search-btn`");
    expect(s).toContain("panelId: `${datalistIdPrefix}-qx-grid-panel`");
  });
});
