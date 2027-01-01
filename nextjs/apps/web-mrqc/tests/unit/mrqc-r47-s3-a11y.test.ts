import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 47 — S3 tiếp cận (a11y), nền f87773c5d, phạm vi
 * component: PatientSearch + SsoAdminGrids + ToanVanHoSo +
 * BllxTree. Không sửa globals.css, không chạm file app page
 * (tránh trùng S2), không HO71, không secret dạng thật, không
 * đổi endpoint/payload/logic tải/thử lại/tìm kiếm.
 *
 * Khuyết thật còn lại (họ vùng sống gắn điều kiện, tiếp vòng
 * 42/43/46): bốn màn trên còn vùng role="status" bị tháo/lắp
 * kèm nội dung nên chữ nạp vào không được thông báo tin cậy:
 * (1) PatientSearch: dòng "hồ sơ đang chọn thuộc lần tìm
 *     trước" chỉ mount khi bộ lọc vừa đổi.
 * (2) SsoAdminGrids: dòng "đang tải lại" trong khối lỗi và
 *     dòng "đang tải lại, bảng là kết quả lần trước" trong
 *     lưới chỉ mount khi bắt đầu tải lại.
 * (3) ToanVanHoSo: dòng "đang tải lại toàn văn" trong khối
 *     lỗi chỉ mount khi thử lại, và dòng "văn bản không có
 *     nội dung hiển thị được" là một nhánh điều kiện mount
 *     kèm chữ khi tải xong.
 * (4) BllxTree: khung rỗng "không có mẫu nào khớp từ khóa"
 *     chỉ mount khi gõ từ khóa làm kết quả về 0 (dòng đếm
 *     luôn mounted chỉ đọc số, không đọc lý do rỗng).
 * Sửa theo đúng mẫu vòng 42/43/46: vùng role luôn mounted
 * trong phạm vi khối chứa (trống thì sr-only và chữ rỗng),
 * giữ nguyên chữ hiển thị khi có nội dung và mọi logic cũ.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/vùng sống trong mã.
 * Không login thật, không ghi dữ liệu thật.
 */

const patient = readFileSync(join(process.cwd(), 'src/components/PatientSearch.tsx'), 'utf8');
const sso = readFileSync(join(process.cwd(), 'src/components/SsoAdminGrids.tsx'), 'utf8');
const toanVan = readFileSync(join(process.cwd(), 'src/components/ToanVanHoSo.tsx'), 'utf8');
const tree = readFileSync(join(process.cwd(), 'src/components/BllxTree.tsx'), 'utf8');

describe('MRQC r47 S3 a11y — vùng sống luôn mounted (PatientSearch/SsoAdminGrids)', () => {
  it('PatientSearch: status hồ sơ thuộc lần tìm trước luôn mounted trong khối hồ sơ đang chọn', () => {
    expect(patient).not.toContain('{filtersChanged ? (\n            <p className="mt-1 text-sm text-amber-800" role="status">');
    expect(patient).toContain(
      "<p className={filtersChanged ? 'mt-1 text-sm text-amber-800' : 'sr-only'} role=\"status\">",
    );
    expect(patient).toContain(
      "{filtersChanged ? 'Hồ sơ đang chọn thuộc lần tìm trước; bộ lọc đã thay đổi nhưng chưa được tìm lại.' : ''}",
    );
  });

  it('SsoAdminGrids: hai dòng đang tải lại luôn mounted, trống sr-only', () => {
    expect(sso).not.toContain('{loading ? (\n            <p role="status" className="pb-4 text-center text-sm text-slate-600">');
    expect(sso).toContain(
      "<p role=\"status\" className={loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>",
    );
    expect(sso).toContain("{loading ? <>Đang tải lại {gridLabel}…</> : ''}");
    expect(sso).not.toContain('{loading ? (\n            <p className="mb-2 text-sm text-slate-600" role="status" data-testid={`${testId}-reloading`}>');
    expect(sso).toContain(
      "<p className={loading ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role=\"status\" data-testid={`${testId}-reloading`}>",
    );
    expect(sso).toContain(
      "{loading ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.' : ''}",
    );
  });
});

describe('MRQC r47 S3 a11y — vùng sống luôn mounted (ToanVanHoSo/BllxTree)', () => {
  it('ToanVanHoSo: status đang tải lại + văn bản rỗng luôn mounted, trống sr-only', () => {
    expect(toanVan).not.toContain('{loading ? (\n              <p role="status" className="pb-4 text-center text-sm text-slate-600">');
    expect(toanVan).toContain(
      "<p role=\"status\" className={loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>",
    );
    expect(toanVan).toContain("{loading ? 'Đang tải lại toàn văn hồ sơ…' : ''}");
    // Dòng văn bản rỗng không còn là nhánh điều kiện mount kèm chữ;
    // vùng status luôn mounted, chỉ hiện chữ khi không lỗi/không
    // đang tải và toàn văn thật sự rỗng (giữ thứ tự ưu tiên cũ).
    expect(toanVan).not.toContain(') : data && isEmptyRecordHtml(data.html) ? (');
    expect(toanVan).toContain(
      "<p className={!error && !loading && data && isEmptyRecordHtml(data.html) ? 'text-sm text-slate-600' : 'sr-only'} role=\"status\">",
    );
    expect(toanVan).toContain(
      "{!error && !loading && data && isEmptyRecordHtml(data.html) ? 'Văn bản hồ sơ này không có nội dung hiển thị được. Nếu cần kiểm tra bản gốc, vui lòng liên hệ quản trị hệ thống.' : ''}",
    );
  });

  it('BllxTree: khung rỗng luôn mounted, trống sr-only khi còn kết quả', () => {
    expect(tree).not.toContain('{visibleNodes.length === 0 && visibleUnmatched.length === 0 ? (\n        // MRQC r40 S2');
    expect(tree).toContain(
      "<p className={visibleNodes.length === 0 && visibleUnmatched.length === 0 ? 'min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700' : 'sr-only'} role=\"status\">",
    );
    expect(tree).toContain(
      "{visibleNodes.length === 0 && visibleUnmatched.length === 0\n          ? q !== ''",
    );
    expect(tree).toContain('Không có mẫu bệnh án nào khớp từ khóa “${query.trim()}”');
  });
});
