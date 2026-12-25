import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2661 (review121 X-21, slice2): residual sau dot-2658
 * (panel chọn-dòng/xem-trước). Audit tĩnh tại base 5be2f48c8:
 * họ master-detail/panel-open còn sót — AntibioticTypeClient
 * chọn nhóm lớn (pressed sẵn) nạp panel chi tiết cấp 2,
 * ConsultClient chọn khoa (pressed sẵn) nạp phòng khám + nút
 * dòng mở panel chuyên gia/thường, ReportClient nút dòng mở
 * panel form dưới cây: cả ba thiếu aria-controls tới panel
 * đích, nút mở panel thiếu aria-expanded, và không announcer
 * nào báo panel đã hiện/đổi (focus ở nút dòng, panel có thể
 * ngoài viewport — WCAG 4.1.3). Residual dot-2658 nêu thêm:
 * MedicineBhyt "Loại hiện tại" (gõ sfdlCode) + hệ số
 * TradePricePlus/giá xem trước (gõ pfj) đổi theo phím chưa
 * live — gắn aria-live trực tiếp sẽ đọc mỗi ký tự.
 * Mẫu senior tự approve (APG disclosure/toggle + GOV.UK/NHS
 * status, tiếp dot-2655/2658): aria-controls chỉ khai khi
 * panel đích đang hiện (IDREF luôn tồn tại; panel luôn hiện
 * thì khai thẳng), aria-expanded phản ánh đúng panel của
 * dòng/kind đó, announcer sr-only role="status" THƯỜNG TRỰC
 * báo ngắn panel hiện ở đâu; giá trị dẫn xuất MedicineBhyt
 * qua announcer debounce 600ms (bỏ lượt mount đầu, không
 * đọc mỗi ký tự, không báo lúc mở trang). Đếm chuyên gia đã
 * chọn Consult hiện nhìn thấy + aria-live (lý do nút tạo
 * khóa phải thấy được, không chỉ AT).
 * Residual: Shell aside region (parent); đóng panel
 * Consult/Report trả focus về nút mở (cần id/ref theo dòng,
 * vòng sau); registry live docs/x21-live-coverage.md vẫn
 * 0/136 ghi nhận theo route — sửa tĩnh không tính lượt
 * live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot-2661 X-21 master-detail/panel-open + derived announcer', () => {
  it('AntibioticTypeClient: nút nhóm controls panel chi tiết, announcer thường trực', () => {
    const src = read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(src).toContain('controlsId?: string');
    expect(src).toContain('aria-controls={controlsId}');
    expect(src).toContain("'antibiotic-detail-panel'");
    expect(src).toContain('id="antibiotic-detail-panel"');
    expect(src).toMatch(
      /<p role="status" className="sr-only">\s*\{selectedGroup\s*\? `Đã chọn nhóm lớn/,
    );
  });

  it('ConsultClient: khoa controls phòng khám, nút panel expanded/controls, announcer + đếm chuyên gia', () => {
    const src = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(src).toContain('aria-controls="consult-room-panel"');
    expect(src).toContain('id="consult-room-panel"');
    expect(src).toContain(
      "aria-expanded={panel.kind === 'expert' && panel.dept.code === dept.code}",
    );
    expect(src).toContain(
      "aria-controls={panel.kind === 'expert' && panel.dept.code === dept.code ? 'consult-expert-panel' : undefined}",
    );
    expect(src).toContain('id="consult-expert-panel"');
    expect(src).toContain(
      "aria-expanded={panel.kind === 'normal' && panel.dept.code === dept.code}",
    );
    expect(src).toContain(
      "aria-controls={panel.kind === 'normal' && panel.dept.code === dept.code ? 'consult-normal-panel' : undefined}",
    );
    expect(src).toContain('id="consult-normal-panel"');
    expect(src).toMatch(/<p role="status" className="sr-only">\s*\{panel\.kind === 'expert'/);
    expect(src).toContain('Đã chọn khoa');
    expect(src).toMatch(/aria-live="polite"[^>]*>\s*Đã chọn \{picked\.length\} chuyên gia/);
  });

  it('ReportClient: 3 nút mở panel expanded/controls, panel id, announcer, loading status', () => {
    const src = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(src).toContain(
      "aria-expanded={panel.kind === 'main' && panel.row.id === row.id}",
    );
    expect(src).toContain(
      "aria-expanded={panel.kind === 'detail-add' && panel.row.id === row.id}",
    );
    expect(src).toContain(
      "aria-expanded={panel.kind === 'detail-update' && panel.row.id === row.id}",
    );
    expect(src.match(/aria-controls=\{panel\.kind !== 'none' && panel\.row\.id === row\.id \? 'report-panel' : undefined\}/g)).toHaveLength(3);
    expect(src).toContain('id="report-panel"');
    expect(src).toMatch(/<p role="status" className="sr-only">\s*\{panel\.kind !== 'none'/);
    expect(src).toContain('bên dưới danh sách báo cáo');
    expect(src).toContain('<p role="status" className="mt-2 text-sm text-slate-600">Đang nạp thông tin biểu mẫu…</p>');
  });

  it('MedicineBhytClient: derived sfdl + hệ số/giá qua announcer debounce 600ms, bỏ mount đầu', () => {
    const src = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    expect(src).toContain("import { useEffect, useRef, useState } from 'react';");
    expect(src).toContain('const [sfdlAnnouncement, setSfdlAnnouncement] = useState(\'\');');
    expect(src).toContain('const [coefAnnouncement, setCoefAnnouncement] = useState(\'\');');
    expect(src.match(/setTimeout\(\(\) => \{/g)?.length).toBeGreaterThanOrEqual(2);
    expect(src.match(/\}, 600\);/g)).toHaveLength(2);
    expect(src).toContain('Loại hiện tại: ${lxLabelForSfdl(sfdlCode)}.');
    expect(src).toContain('giá bán lẻ xem trước: ${formatViDecimalDisplay(preview)}');
    expect(src).toMatch(/<p role="status" className="sr-only">\s*\{sfdlAnnouncement\}\s*<\/p>/);
    expect(src).toMatch(/<p role="status" className="sr-only">\s*\{coefAnnouncement\}\s*<\/p>/);
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2661');
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2661');
  });
});
