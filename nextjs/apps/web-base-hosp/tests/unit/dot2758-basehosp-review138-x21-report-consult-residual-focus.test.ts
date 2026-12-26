import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2758 (review138 X-21, slice2): residual thật còn lại của
 * dot-2752 trên đúng 2 file ReportClient + ConsultClient.
 *
 * Report: nút dòng Bật/Vô hiệu/Xóa disabled={saving} nên focus
 * rơi BODY ngay khi bấm; thành công thì reload() làm cây
 * unmount ở nhánh loading, cây hiện lại không ai trả focus.
 * Lưu trong panel cũng vậy: panel unmount + reload làm nút mở
 * (đích returnFocusToOpener dot-2664) unmount trước rAF, focus
 * rơi BODY; lưu lỗi thì nút Lưu hiện lại nhưng focus vẫn BODY.
 * Consult: 3 nút "Tải lại" còn lại (phòng khám/chuyên gia/
 * thường) unmount cùng nhánh lỗi khi bấm, focus rơi BODY, lỗi
 * tiếp nút hiện lại nhưng focus không về, thành công không đích
 * kề/panel; nút Tạo disabled={saving}, tạo lỗi focus cũng BODY.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2731/2740/2746/2752 (pending {gốc, kề} + armed
 * gate theo chu kỳ tải/ghi thật, chỉ trả khi focus đã rơi BODY,
 * gốc enabled -> kề enabled -> panel luôn mounted tabIndex -1).
 * Senior UI/UX tự approve (quy trình 6 bước): Report dùng lại
 * pending dot-2752, armed theo loading||saving (lỗi ghi không
 * reload vẫn trả về nút gốc; thành công chờ hết reload mới trả);
 * id nút dòng theo row.id (không theo chỉ số) để Xóa thành công
 * nút gốc biến mất thật -> về panel, không nhảy sang nút Xóa
 * của dòng kế tiếp; Lưu ghi {nút Lưu, nút mở} (lỗi -> Lưu,
 * thành công panel unmount -> nút mở). Consult mỗi chu kỳ một
 * pending riêng (room/expert/normal/submit) để chu kỳ phòng
 * khám chạy kèm openExpert không trả focus sớm; panel đích
 * tabIndex={-1} + aria-busy theo chu kỳ của nó, nút Tải lại
 * aria-controls tới panel đó. Không ghi pending khi chọn khoa/
 * mở panel/đổi loại báo cáo nên không cướp focus; không đổi
 * nhãn/flow/nghiệp vụ/API/payload/announcer. X-21 giữ PARTIAL,
 * không tự promote ma trận (chưa live-check sau sửa).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const report = () => read('src/app/he-thong/bao-cao/ReportClient.tsx');
const consult = () => read('src/app/he-thong/tu-van/ConsultClient.tsx');

describe('dot-2758 X-21 ReportClient thao tác dòng + Lưu', () => {
  it('pending armed theo loading||saving, trả gốc -> kề -> panel chỉ khi BODY', () => {
    const src = report();
    expect(src).toContain('if (loading || saving) {');
    expect(src).toContain('}, [loading, saving]);');
    expect(src).toContain('const sibling = document.getElementById(target.fallbackId)');
    expect(src).toContain('else if (sibling && !sibling.disabled) sibling.focus();');
    expect(src).toContain('document.activeElement === document.body');
  });

  it('nút Bật/Vô hiệu/Xóa có id theo row.id + aria-controls cây + ghi pending trước runAction', () => {
    const src = report();
    expect(src).toContain('id={`report-status-btn-${row.id}`}');
    expect(src).toContain('id={`report-delete-btn-${row.id}`}');
    // Tìm + Bật + Vô hiệu + Xóa chính + Xóa chi tiết.
    expect(src.match(/aria-controls="report-tree-panel"/g)).toHaveLength(5);
    expect(src).toContain(
      "searchFocusRef.current = { id: `report-status-btn-${row.id}`, fallbackId: 'report-tree-panel' };",
    );
    expect(src).toContain(
      "searchFocusRef.current = { id: `report-delete-btn-${row.id}`, fallbackId: 'report-tree-panel' };",
    );
    // Xóa chỉ ghi pending sau khi confirm (hủy confirm không cướp focus).
    const confirmIdx = src.indexOf("if (!window.confirm('Bạn có chắc muốn xóa báo cáo hiện tại?')) return;");
    const pendingIdx = src.indexOf('report-delete-btn-${row.id}`');
    expect(confirmIdx).toBeGreaterThan(-1);
    expect(pendingIdx).toBeGreaterThan(confirmIdx);
  });

  it('Lưu ghi pending {nút Lưu, nút mở}: lỗi về Lưu, thành công về nút mở sau reload', () => {
    const src = report();
    expect(src).toContain('id="report-save-btn"');
    expect(src).toContain("id: 'report-save-btn',");
    expect(src).toContain("fallbackId: panelOpenerRef.current ?? 'report-tree-panel',");
  });
});

describe('dot-2758 X-21 ConsultClient Tải lại còn lại + Tạo lỗi', () => {
  it('phòng khám: nút Tải lại id/aria-controls, panel tabIndex/aria-busy, pending theo roomLoading', () => {
    const src = consult();
    expect(src).toContain('id="consult-room-retry-btn"');
    expect(src).toContain('aria-controls="consult-room-panel"');
    expect(src).toContain(
      "roomFocusRef.current = { id: 'consult-room-retry-btn', fallbackId: 'consult-room-panel' };",
    );
    expect(src).toContain('aria-busy={roomLoading}');
    expect(src).toContain('}, [roomLoading]);');
  });

  it('chuyên gia: nút Tải lại id/aria-controls, panel tabIndex/aria-busy, pending theo expertLoading', () => {
    const src = consult();
    expect(src).toContain('id="consult-expert-retry-btn"');
    expect(src).toContain('aria-controls="consult-expert-panel"');
    expect(src).toContain(
      "expertFocusRef.current = { id: 'consult-expert-retry-btn', fallbackId: 'consult-expert-panel' };",
    );
    expect(src).toContain('aria-busy={expertLoading}');
    expect(src).toContain('}, [expertLoading]);');
  });

  it('thường: nút Tải lại id/aria-controls, panel tabIndex/aria-busy, pending theo initLoading', () => {
    const src = consult();
    expect(src).toContain('id="consult-normal-retry-btn"');
    expect(src).toContain('aria-controls="consult-normal-panel"');
    expect(src).toContain(
      "normalFocusRef.current = { id: 'consult-normal-retry-btn', fallbackId: 'consult-normal-panel' };",
    );
    expect(src).toContain('aria-busy={initLoading}');
    expect(src).toContain('}, [initLoading]);');
  });

  it('panel đích luôn focusable tabIndex -1 (phòng/chuyên gia/thường)', () => {
    const src = consult();
    expect(src).toContain(
      '<section id="consult-room-panel" tabIndex={-1} aria-busy={roomLoading}',
    );
    expect(src).toContain(
      '<section id="consult-expert-panel" tabIndex={-1} aria-busy={expertLoading}',
    );
    expect(src).toContain(
      '<section id="consult-normal-panel" tabIndex={-1} aria-busy={initLoading}',
    );
  });

  it('Tạo chuyên gia/thường: id nút + pending theo saving, lỗi trả về nút Tạo', () => {
    const src = consult();
    expect(src).toContain('id="consult-expert-submit-btn"');
    expect(src).toContain('id="consult-normal-submit-btn"');
    expect(src).toContain(
      "submitFocusRef.current = { id: 'consult-expert-submit-btn', fallbackId: 'consult-expert-panel' };",
    );
    expect(src).toContain(
      "submitFocusRef.current = { id: 'consult-normal-submit-btn', fallbackId: 'consult-normal-panel' };",
    );
    expect(src).toContain('}, [saving]);');
    expect(src).toContain('document.activeElement === document.body');
  });
});
