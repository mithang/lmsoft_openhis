import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2828 (review149 X-21, slice4): residual họ focus chu kỳ bất
 * đồng bộ ở components sau dot-2823 (quan hệ/phân quyền) — nút
 * disabled={busy} hoặc unmount cùng nhánh lỗi/loading nên focus
 * rơi BODY suốt chu kỳ, chu kỳ xong không ai trả (WCAG
 * 2.4.3/4.1.2/4.1.3), nút không id/aria-controls, panel không
 * aria-busy:
 * - BaseDot160Tools ChargeItemYbblForm: Tải tỉ lệ + Lưu tỉ lệ
 *   BHYT disabled={busy} — 2 instance.
 * - BaseDot160Tools StaffExportForm: Xuất Excel
 *   disabled={busy||!chosen.length} — 1 instance.
 * - ItemsDataByType: Tải lại cây unmount khi bấm (loading) — 1.
 * - WardBedClient: Thử lại unmount khi bấm (loading) — 1.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2752/2811/2823 (pending {gốc, kề, panel} + armed
 * gate theo chu kỳ busy thật, chỉ trả khi focus đã rơi BODY,
 * gốc enabled -> kề enabled -> panel luôn mounted tabIndex -1,
 * aria-controls tới panel đích, aria-busy theo chu kỳ). Senior
 * UI/UX tự approve (quy trình 6 bước): pending chỉ ghi khi chu
 * kỳ thật bắt đầu (sau validate tỉ lệ/cột xuất — lỗi validate
 * giữ focus ô sai dot-2620, không cướp); không đổi
 * nhãn/flow/nghiệp vụ/API/payload/announcer. X-21 giữ PARTIAL,
 * không tự promote ma trận (chưa live-check sau sửa).
 * Mẫu số con: bề mặt trọn focus-return components 0/4 -> 4/4
 * (5/5 instance).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const tools = () => read('src/components/BaseDot160Tools.tsx');
const items = () => read('src/components/ItemsDataByType.tsx');
const ward = () => read('src/components/WardBedClient.tsx');

function expectPendingEffect(src: string, deps: string) {
  expect(src).toContain(
    'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
  );
  expect(src).toContain('const pendingFocusArmedRef = useRef(false)');
  const start = src.indexOf('// dot-2828');
  expect(start).toBeGreaterThan(-1);
  const fx = src.slice(start, src.indexOf(deps, start));
  expect(fx).toContain('pendingFocusArmedRef.current = true');
  expect(fx).toContain('document.activeElement === document.body');
  expect(fx).toContain('!origin.disabled');
  expect(fx).toContain('!fallback.disabled');
}

describe('dot-2828 X-21 BaseDot160Tools: Tải/Lưu tỉ lệ + Xuất Excel trả focus', () => {
  it('2 form pending {gốc,kề,panel} + armed theo busy, chỉ trả khi BODY', () => {
    const src = tools();
    // Cả hai form (Ybbl + StaffExport) đều có pending riêng.
    expect(
      src.split(
        'const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null)',
      ).length - 1,
    ).toBe(2);
    expectPendingEffect(src, '}, [busy]);');
  });

  it('pending Ybbl ghi khi tải + sau validate khi lưu; nút id/aria-controls, section aria-busy', () => {
    const src = tools();
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'ybbl-load-btn', fallbackId: 'ybbl-save-btn', panelId: 'ybbl-panel' }",
    );
    const validateIdx = src.indexOf('for (let i = 0; i < rows.length; i++)');
    const pendingSaveIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'ybbl-save-btn', fallbackId: 'ybbl-load-btn', panelId: 'ybbl-panel' }",
    );
    const setBusyIdx = src.indexOf('setBusy(true);', validateIdx);
    expect(validateIdx).toBeGreaterThan(-1);
    expect(pendingSaveIdx).toBeGreaterThan(validateIdx);
    expect(pendingSaveIdx).toBeLessThan(setBusyIdx);
    expect(src).toContain('id="ybbl-load-btn"');
    expect(src).toContain('id="ybbl-save-btn"');
    expect(src).toContain('aria-controls="ybbl-panel"');
    expect(src).toContain('id="ybbl-panel"');
    expect(src).toContain('aria-busy={busy}');
  });

  it('pending Xuất Excel ghi sau kiểm cột; nút id/aria-controls, section aria-busy', () => {
    const src = tools();
    const colsIdx = src.indexOf('if (!cols.length)');
    const pendingIdx = src.indexOf(
      "pendingFocusRef.current = { id: 'staff-export-btn', fallbackId: 'staff-export-select-all', panelId: 'staff-export-panel' }",
    );
    const setBusyIdx = src.indexOf('setBusy(true);', colsIdx);
    expect(colsIdx).toBeGreaterThan(-1);
    expect(pendingIdx).toBeGreaterThan(colsIdx);
    expect(pendingIdx).toBeLessThan(setBusyIdx);
    expect(src).toContain('id="staff-export-btn"');
    expect(src).toContain('aria-controls="staff-export-panel"');
    expect(src).toContain('id="staff-export-panel"');
  });
});

describe('dot-2828 X-21 ItemsDataByType: Tải lại cây trả focus', () => {
  it('pending armed theo loading, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(items(), '}, [loading]);');
  });

  it('pending ghi khi bấm Tải lại; nút id/aria-controls, section id/aria-busy/tabIndex, ô lọc id làm kề', () => {
    const src = items();
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'items-type-reload-btn', fallbackId: 'items-type-filter', panelId: 'items-type-panel' }",
    );
    expect(src).toContain('id="items-type-reload-btn"');
    expect(src).toContain('aria-controls="items-type-panel"');
    expect(src).toContain('id="items-type-panel"');
    expect(src).toContain('aria-busy={loading}');
    expect(src).toContain('id="items-type-filter"');
  });
});

describe('dot-2828 X-21 WardBedClient: Thử lại trả focus', () => {
  it('pending armed theo loading, chỉ trả khi BODY, chuỗi gốc->kề->panel', () => {
    expectPendingEffect(ward(), '}, [loading]);');
  });

  it('pending ghi khi bấm Thử lại; nút id/aria-controls, panel id/aria-busy/tabIndex', () => {
    const src = ward();
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'ward-bed-retry-btn', fallbackId: 'ward-bed-area', panelId: 'ward-bed-panel' }",
    );
    expect(src).toContain('id="ward-bed-retry-btn"');
    expect(src).toContain('aria-controls="ward-bed-panel"');
    expect(src).toContain('id="ward-bed-panel"');
    expect(src).toContain('aria-busy={loading}');
  });
});
