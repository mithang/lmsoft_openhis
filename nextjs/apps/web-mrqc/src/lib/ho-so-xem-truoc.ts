/**
 * dot-135 #148 — hằng số trang cầu nối /ho-so/xem-truoc (research-18).
 * Vòng 18 S5 — đóng phần toàn văn (mục 5 MedicalCenter/PreView):
 * cây văn bản vẫn qua BFF /api/qc/cay-benh-an (dot-60); chọn một văn
 * bản trong cây sẽ mở toàn văn qua BFF /api/qc/toan-van-ho-so
 * (EMR.API GetRecordContent — xem lib/emr-record-content.ts), thay
 * BlockedPanel BLOCKED-NO-API cũ. Tên văn bản là dữ liệu gốc, có thể
 * còn tiếng Trung — hiển thị đúng như hệ thống gốc trả.
 */
export const XEM_TRUOC_TREE_HREF = '/cay-benh-an';
export const XEM_TRUOC_TREE_BFF = '/api/qc/cay-benh-an';
export const XEM_TRUOC_TREE_ENDPOINT = 'hệ thống gốc';
export const XEM_TRUOC_DEFAULT_ZYH = '01000';
export const XEM_TRUOC_FULL_BFF = '/api/qc/toan-van-ho-so';
export const XEM_TRUOC_LIMIT_NOTE =
  'Trang này hiển thị cây văn bản bệnh án thật (nhóm loại mẫu + văn bản đã lập). Chọn một văn bản trong cây rồi bấm Xem toàn văn để đọc toàn văn hồ sơ.';
export const XEM_TRUOC_FULL_PREVIEW_UNLOCK =
  'Toàn văn hồ sơ đọc qua hệ thống gốc theo mã văn bản, loại mẫu và số nhập viện của dòng đã chọn.';

/**
 * Cấu hình link "Xem toàn văn" trong chi tiết dòng cây (ManageBrowse
 * nhận cấu hình serializable, không truyền function qua RSC):
 * query param ← field của dòng; thiếu field bắt buộc thì không hiện
 * link (dòng gốc nhóm loại mẫu không có BlId/Zyh).
 */
export const XEM_TRUOC_FULL_LINK = {
  label: 'Xem toàn văn hồ sơ',
  basePath: '/ho-so/xem-truoc',
  params: { zyh: 'Zyh', blid: 'BlId', bllx: 'Bllx' },
  requireFields: ['BlId', 'Zyh'],
  hash: 'toan-van',
} as const;

/**
 * Vòng 20 S1 — toàn văn có nội dung hiển thị hay không: HTML chỉ
 * gồm thẻ rỗng/khoảng trắng/&nbsp;/<br> là rỗng (hiện thông báo rõ
 * thay vì hộp trắng giả), nhưng bảng mẫu trống, ảnh, đường kẻ vẫn
 * là nội dung trình bày thật của văn bản nên không coi là rỗng.
 */
export function isEmptyRecordHtml(html: string): boolean {
  if (/<\s*(img|table|hr|input|video|audio|svg|canvas)\b/i.test(html)) return false;
  const text = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/&[a-z]+;|&#\d+;|&#x[0-9a-f]+;/gi, 'x');
  return text.trim() === '';
}

/**
 * Link xem toàn văn từ một dòng cây bệnh án (bản thuần của cấu hình
 * trên, dùng kiểm chứng): chỉ dòng văn bản thật mới có link.
 */
export function buildFullPreviewHref(row: Record<string, unknown>): string | null {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const blid = str(row.BlId);
  const bllx = str(row.Bllx);
  const zyh = str(row.Zyh);
  if (!blid || !zyh) return null;
  const sp = new URLSearchParams({ zyh, blid, bllx });
  return `${XEM_TRUOC_FULL_LINK.basePath}?${sp.toString()}#${XEM_TRUOC_FULL_LINK.hash}`;
}
