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
 *
 * dot-1791: mặt còn lại dot-1780 ghi rõ chưa sửa — helper này đọc
 * req.text() không trần nên đệm toàn bộ body vào bộ nhớ (rồi giải mã
 * UTF-8) chỉ để biết body rỗng hay không, trong khi mọi body không
 * rỗng đều bị 400 như nhau bất kể kích thước. Logout không kiểm phiên
 * trước guard này nên request chưa đăng nhập cũng gửi được body hàng
 * chục/hàng trăm MB bắt máy chủ đệm trọn trước khi kịp trả 400, song
 * song trần MAX_JSON_BODY_BYTES dot-1780 ở 7 route POST JSON. Nay
 * request thật đọc theo stream: chunk đầu tiên có byte là đủ kết
 * luận body lạ và hủy reader ngay, không đệm phần còn lại — chặt hơn
 * một trần kích thước cố định vì chỉ một chunk của runtime vào bộ
 * nhớ. Semantics giữ nguyên từng trường hợp: body rỗng qua, mọi body
 * không rỗng (kể cả một byte trắng/NUL) chặn, lỗi đọc chặn
 * fail-closed; mock chỉ có text() (test cũ, không có stream) vẫn đi
 * đường cũ. Client thật không gửi body ở các route này nên không
 * payload hợp lệ nào bị chạm.
 */
export async function hasUnexpectedBody(req: {
  text: () => Promise<string>;
  body?: ReadableStream<Uint8Array> | null;
}): Promise<boolean> {
  try {
    const stream = req.body;
    if (stream && typeof stream.getReader === 'function') {
      const reader = stream.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) return false;
          if (value && value.byteLength > 0) {
            await reader.cancel().catch(() => undefined);
            return true;
          }
        }
      } finally {
        reader.releaseLock();
      }
    }
    return (await req.text()).length > 0;
  } catch {
    return true;
  }
}
