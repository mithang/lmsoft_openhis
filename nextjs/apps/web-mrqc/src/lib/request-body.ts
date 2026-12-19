/**
 * dot-1729: mặt còn lại dot-1715/dot-1723 ghi rõ chưa sửa — GET kèm
 * body lạ vẫn bị bỏ qua. Cả 27 GET BFF đã có query guard (dot-1681/
 * 1688) nhưng không route nào đọc body, nên GET kèm
 * {"brbz":"2"}/{"keyword":...}/{"organizeId":...}/{"id":<khác query>}
 * vẫn trả dữ liệu của phiên như đã lọc/chọn đúng theo body, song song
 * query lạ và body DELETE/logout (dot-1703/1709). Client thật fetch
 * GET không body (fetch trình duyệt cấm body ở GET/HEAD; ManageBrowse/
 * client dựng query từ field đã khai), nên body không rỗng là request
 * sai dạng: 400 sau 401 phiên + query guard, trước mọi gọi gốc.
 * Không đụng health (monitoring), sso-adopt (luồng auth redirect),
 * drug-usage (quyết định dot-1629). Body đọc lỗi cũng coi là sai dạng
 * (fail-closed); dot-1738 logout/DELETE hang-muc bỏ catch rỗng cũ
 * và dùng chung helper này nên lỗi đọc ở đó cũng chặn 400.
 */
export async function hasUnexpectedBody(req: {
  text: () => Promise<string>;
}): Promise<boolean> {
  try {
    return (await req.text()).length > 0;
  } catch {
    return true;
  }
}
