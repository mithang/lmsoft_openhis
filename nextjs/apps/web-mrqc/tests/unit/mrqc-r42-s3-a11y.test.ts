import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 42 — S3 tiếp cận (a11y), nền f0b762a9c, phạm vi
 * DonXinClient (khác PatientSearch/StaffByDuty vòng 41; S2 chưa
 * sửa file nào lúc chọn). Không Shell/globals.css/docs/lib, không
 * HO71, không secret dạng thật.
 *
 * Khuyết thật còn lại:
 * (1) Vùng sống mount kèm nội dung: trạng thái/lỗi/đếm chi tiết
 *     hạng mục, lỗi tải danh sách, lỗi phê duyệt, thông báo kết
 *     quả và dòng đếm đơn chỉ chèn vào DOM cùng lúc với chữ —
 *     trình đọc màn hình không thông báo tin cậy vùng sống mới
 *     xuất hiện. Phải luôn mounted, trống thì sr-only; nút Thử
 *     lại nằm ngoài vùng alert nhưng vẫn còn suốt lúc thử lại và
 *     focus khi thử lại thành công giữ nguyên mẫu vòng 26.
 * (2) Label in Name khi bận (WCAG 2.5.3): nút phê duyệt hiện
 *     "Đang xử lý…" trơ, mất ngữ cảnh đang phê duyệt đơn. Tên
 *     truy cập bắt đầu bằng đúng chữ đang hiện; khi không bận
 *     giữ nguyên chữ kèm số đơn đã chọn.
 * (3) Ô kiểm chọn đơn đã có name (vòng 39) nhưng thiếu
 *     autoComplete="off" như các ô nhập còn lại (WCAG 1.3.5).
 *
 * Không đổi endpoint/payload/điều kiện phê duyệt, không disabled
 * gốc, aria-disabled/aria-busy giữ nguyên, không login thật.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong mã.
 * Residual: ErrorState dùng chung (packages/ui-web, ngoài phạm
 * vi app) vẫn như các vòng trước đã ghi.
 */

const donXin = readFileSync(
  join(process.cwd(), 'src/components/DonXinClient.tsx'),
  'utf8',
);

describe('MRQC r42 S3 a11y — DonXinClient vùng sống luôn mounted', () => {
  it('trạng thái, lỗi và dòng đếm chi tiết hạng mục luôn mounted', () => {
    expect(donXin).not.toContain(
      '{itemDetailsLoading && itemDetails === null && !itemDetailsError ? (',
    );
    expect(donXin).toContain(
      "<p className={itemDetailsLoading && itemDetails === null && !itemDetailsError ? 'mt-1' : 'sr-only'} role=\"status\">",
    );
    expect(donXin).toContain(
      "{itemDetailsLoading && itemDetails === null && !itemDetailsError ? 'Đang tải chi tiết hạng mục kiểm soát (itemDetails) từ máy chủ…' : ''}",
    );
    expect(donXin).toContain(
      "<div className={itemDetailsError ? 'mt-1 flex flex-wrap items-center gap-2' : 'sr-only'}>",
    );
    expect(donXin).toContain(
      "{itemDetailsError ? `Không tải được chi tiết hạng mục kiểm soát (itemDetails): ${itemDetailsError} Danh mục trống ở đây không có nghĩa là máy chủ không có hạng mục nào.` : ''}",
    );
    expect(donXin).toContain(
      "<p ref={itemDetailsCountRef} tabIndex={-1} role=\"status\" className={itemDetails !== null ? 'mt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}>",
    );
    expect(donXin).toContain(
      'aria-label="Thử lại tải chi tiết hạng mục kiểm soát"',
    );
  });

  it('lỗi tải danh sách luôn mounted, nút Thử lại ngoài vùng alert', () => {
    expect(donXin).not.toMatch(/\{loadError \? \(\s*<div className="mt-4 flex/);
    expect(donXin).toContain(
      "<div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    expect(donXin).toContain(
      "<span role=\"alert\" className=\"min-w-0 break-words [overflow-wrap:anywhere]\">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là không có đơn xin nào.` : ''}</span>",
    );
    expect(donXin).toContain('aria-label="Thử lại tải danh sách đơn xin"');
    expect(donXin).toContain(
      'requestAnimationFrame(() => resultCountRef.current?.focus());',
    );
  });

  it('lỗi phê duyệt, thông báo kết quả và dòng đếm luôn mounted', () => {
    expect(donXin).not.toMatch(/\{error \? \(\s*<p className="mt-4 rounded-md/);
    expect(donXin).toContain(
      "<p className={error ? 'mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(donXin).toContain('{error ?? \'\'}');
    expect(donXin).not.toMatch(/\{message \? \(\s*<p ref=\{messageRef\}/);
    expect(donXin).toContain(
      "<p ref={messageRef} tabIndex={-1} className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(donXin).toContain('{message ?? \'\'}');
    expect(donXin).not.toMatch(
      /\{loadedStatus !== null && !loadError \? \(\s*<p ref=\{resultCountRef\}/,
    );
    expect(donXin).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedStatus !== null && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(donXin).toContain(
      "{loadedStatus !== null && !loadError ? <>Số đơn xin trong dữ liệu trả về: {rows.length}{loading ? ' — đang tải lại, danh sách bên dưới là của lần tải trước' : ''}</> : ''}",
    );
  });
});

describe('MRQC r42 S3 a11y — DonXinClient Label in Name và ô chọn', () => {
  it('tên nút phê duyệt bắt đầu bằng chữ đang hiện, kể cả khi bận', () => {
    expect(donXin).toContain(
      "aria-label={approving ? 'Đang xử lý… phê duyệt đơn đã chọn' : `Phê duyệt đơn đã chọn (${checked.size})`}",
    );
    expect(donXin).toContain(
      "{approving ? 'Đang xử lý…' : `Phê duyệt đơn đã chọn (${checked.size})`}",
    );
  });

  it('ô kiểm chọn đơn có name + autoComplete="off", giữ aria-label theo đơn', () => {
    expect(donXin).toMatch(
      /name="don-xin-chon"\s*\n\s*autoComplete="off"\s*\n\s*aria-label=\{`Chọn đơn/,
    );
  });
});
