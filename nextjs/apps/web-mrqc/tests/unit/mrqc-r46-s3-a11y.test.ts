import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 46 — S3 tiếp cận (a11y), nền c9fc0211c, phạm vi
 * ChamDiemClient + HangMucClient + SysConfigClient. Không sửa
 * globals.css/docs/Shell, không HO71, không secret dạng thật,
 * không đổi endpoint/payload/logic tải/lưu/xóa/thử lại.
 *
 * Khuyết thật còn lại (họ vùng sống gắn điều kiện): trong cùng
 * ba màn, lỗi kiểm tra tại chỗ/thành công/dòng đếm đã là vùng
 * sống luôn mounted từ vòng 35/36, và DonXinClient (vòng 42) /
 * UserSelectorClient (vòng 43) đã sửa khối lỗi tải theo mẫu
 * "khối bọc luôn mounted, trống sr-only, nút Thử lại chỉ hiện
 * khi có lỗi" — nhưng bảy vùng sau vẫn bị tháo/lắp kèm nội dung
 * nên chữ nạp vào không được thông báo tin cậy:
 * (1) ChamDiemClient: alert lỗi tải danh mục loại mẫu và alert
 *     lỗi tải bảng chấm điểm (id đích aria-describedby của ô
 *     loại mẫu/số nhập viện cũng chỉ tồn tại khi đã có lỗi tải).
 * (2) HangMucClient: alert lỗi tải danh mục loại mẫu và alert
 *     lỗi tải danh sách hạng mục.
 * (3) SysConfigClient: alert lỗi tải danh sách cấu hình, status
 *     "từ khóa đã thay đổi chưa tìm" và status "đang tải lại".
 * Sửa theo đúng mẫu vòng 42/43: khối bọc + vùng role luôn
 * mounted (trống thì sr-only và chữ rỗng), nút Thử lại vẫn chỉ
 * hiện khi có lỗi để không focus được lúc khối đang ẩn, giữ
 * nguyên ref đích focus khi thử lại thành công và chữ hiển thị
 * khi có lỗi/kết quả.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/vùng sống/focus trong
 * mã. Không login thật, không ghi dữ liệu thật.
 */

const chamDiem = readFileSync(join(process.cwd(), 'src/components/ChamDiemClient.tsx'), 'utf8');
const hangMuc = readFileSync(join(process.cwd(), 'src/components/HangMucClient.tsx'), 'utf8');
const sysConfig = readFileSync(join(process.cwd(), 'src/components/SysConfigClient.tsx'), 'utf8');

describe('MRQC r46 S3 a11y — vùng sống lỗi tải luôn mounted (ChamDiem/HangMuc)', () => {
  it('ChamDiem: alert lỗi loại mẫu + lỗi tải bảng luôn mounted, nút Thử lại chỉ hiện khi có lỗi', () => {
    // Không còn khối điều kiện tháo/lắp cả vùng alert kèm nội dung.
    expect(chamDiem).not.toContain("{typesError ? (\n        <div");
    expect(chamDiem).not.toContain("{loadError ? (\n        <div");
    expect(chamDiem).toContain(
      "<div className={typesError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    expect(chamDiem).toContain(
      "<span role=\"alert\">{typesError ? `${typesError} Danh sách loại mẫu trống ở đây không có nghĩa là chưa có loại mẫu nào — vẫn nhập mã trực tiếp được.` : ''}</span>",
    );
    expect(chamDiem).toContain(
      "<div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    // Id đích aria-describedby của ô sai luôn tồn tại trong DOM.
    expect(chamDiem).toContain(
      "<span role=\"alert\"><span id=\"mrqc-cham-diem-load-error\">{loadError ? `${loadError} Bảng trống ở đây không có nghĩa là loại mẫu chưa có hạng mục chấm điểm.` : ''}</span></span>",
    );
    expect(chamDiem).toContain("aria-describedby={loadFieldError === 'zyh' ? 'mrqc-cham-diem-load-error' : undefined}");
    // Nút Thử lại vẫn chỉ hiện khi có lỗi (không focus được lúc ẩn),
    // giữ aria-disabled/aria-busy và ref đích focus như cũ.
    expect(chamDiem).toContain("{typesError ? (\n          <button type=\"button\" aria-label=\"Thử lại tải danh sách loại mẫu bệnh án\" aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined}");
    expect(chamDiem).toContain("{loadError ? (\n          <button type=\"button\" ref={loadRetryRef} aria-label=\"Thử lại tải bảng chấm điểm\" aria-disabled={loading || undefined} aria-busy={loading || undefined}");
  });

  it('HangMuc: alert lỗi loại mẫu + lỗi tải hạng mục luôn mounted, nút Thử lại chỉ hiện khi có lỗi', () => {
    expect(hangMuc).not.toContain("{typesError ? (\n        <div");
    expect(hangMuc).not.toContain("{loadError ? (\n        <div");
    expect(hangMuc).toContain(
      "<div className={typesError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    expect(hangMuc).toContain(
      "<span role=\"alert\">{typesError ? `${typesError} Danh sách loại mẫu trống ở đây không có nghĩa là chưa có loại mẫu nào — vẫn nhập mã trực tiếp được.` : ''}</span>",
    );
    expect(hangMuc).toContain(
      "<div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    expect(hangMuc).toContain(
      "<span role=\"alert\">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là loại mẫu chưa có hạng mục.` : ''}</span>",
    );
    expect(hangMuc).toContain("{typesError ? (\n          <button type=\"button\" aria-label=\"Thử lại tải danh sách loại mẫu bệnh án\" aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined}");
    expect(hangMuc).toContain("{loadError ? (\n          <button type=\"button\" ref={loadRetryRef} aria-label=\"Thử lại tải danh sách hạng mục\" aria-disabled={loading || undefined} aria-busy={loading || undefined}");
  });
});

describe('MRQC r46 S3 a11y — vùng sống luôn mounted (SysConfig)', () => {
  it('alert lỗi tải cấu hình luôn mounted, nút Thử lại chỉ hiện khi có lỗi', () => {
    expect(sysConfig).not.toContain("{loadError ? (\n        <div");
    expect(sysConfig).toContain(
      "<div className={loadError ? 'mb-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>",
    );
    expect(sysConfig).toContain(
      "<span role=\"alert\" className=\"min-w-0 break-words [overflow-wrap:anywhere]\">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là chưa có dòng cấu hình nào.${trimmedCode(keyword) !== trimmedCode(requestedKeyword) ? ' Thử lại sẽ tải đúng từ khóa của lần yêu cầu trước, chưa áp dụng từ khóa hiện tại trên biểu mẫu.' : ''}` : ''}</span>",
    );
    expect(sysConfig).toContain("{loadError ? (\n          <button type=\"button\" ref={loadRetryRef} aria-label=\"Thử lại tải danh sách cấu hình\" aria-disabled={loading || undefined} aria-busy={loading || undefined}");
  });

  it('status từ khóa thay đổi + đang tải lại luôn mounted, trống sr-only', () => {
    expect(sysConfig).not.toContain('&& !loadError ? (\n        <p');
    expect(sysConfig).not.toContain("{loading && loadedKeyword !== null ? (\n        <p");
    expect(sysConfig).toContain(
      "<p className={loadedKeyword !== null && trimmedCode(keyword) !== trimmedCode(loadedKeyword) && !loadError ? 'mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600' : 'sr-only'} role=\"status\">",
    );
    expect(sysConfig).toContain(
      "{loadedKeyword !== null && trimmedCode(keyword) !== trimmedCode(loadedKeyword) && !loadError ? <>Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm; danh sách bên dưới vẫn thuộc lần tìm trước",
    );
    expect(sysConfig).toContain(
      "<p className={loading && loadedKeyword !== null ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role=\"status\">",
    );
    expect(sysConfig).toContain(
      "{loading && loadedKeyword !== null ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.' : ''}",
    );
  });
});
