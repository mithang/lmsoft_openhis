/**
 * dot-1799: segment [account] (trang chi tiết + BFF GET) trước đây gọi
 * thẳng decodeURIComponent — giá trị chứa '%' trần (vd tài khoản thật
 * "100%" sau khi router đã giải mã một lớp, hoặc segment mã hóa hai
 * lớp "%25E0%25A4%25A" thành "%E0%A4%A") ném URIError không ai bắt:
 * trang chi tiết vỡ 500, BFF trả 500 thay vì 400/404 như mọi tài
 * khoản không tồn tại khác. Nay giải mã lỗi thì giữ nguyên segment
 * thô để luồng cũ quyết định (trim rỗng → 400, không khớp exact →
 * 404, trang hiển thị nguyên văn rồi client encode lại khi gọi BFF);
 * segment mã hóa hợp lệ vẫn giải mã đúng như trước, tài khoản thường
 * không đổi một ký tự.
 */
export function decodeAccountParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
