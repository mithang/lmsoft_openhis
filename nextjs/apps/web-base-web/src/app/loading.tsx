/**
 * Vòng 94 S2 web-base-web (UI mẫu 3, senior tự duyệt): trạng
 * thái chờ khi chuyển trang. Trước vòng này cổng không có
 * loading.tsx nên 36 trang máy chủ force-dynamic chờ
 * requireOperator/API khiến màn hình cũ đứng yên không phản
 * hồi, lần đầu vào cổng là trang trắng — người dùng không
 * biết hệ thống đang tải hay đã treo.
 *
 * Khung xương đúng hình Shell mẫu 3 để không nhảy bố cục khi
 * trang thật hiện: thanh trên xanh biển đậm phẳng một màu
 * #003087 full chiều ngang với huy hiệu VH trắng, dải menu
 * ngang trắng cao 44px, nội dung trắng full màn hình với
 * thanh tiến trình một xanh và khung bảng xám nhạt. Chữ hiển
 * thị tiếng Việt có dấu, nhỏ nhất 14px; role="status" +
 * aria-live thông báo cho trình đọc màn hình, khung xương
 * trang trí ẩn khỏi cây tiếp cận, giảm chuyển động thì tắt
 * nhịp mờ/trượt và thanh tiến trình đứng yên. Chỉ trình bày:
 * không nút/liên kết/ô nhập, không dữ liệu, không đổi nghiệp
 * vụ/đường dẫn/quyền.
 */
const LOADING_CSS = `
.ld94-skeleton{background:#E5E9EC;animation:ld94-pulse 1.4s ease-in-out infinite}
.ld94-track{position:relative;overflow:hidden;background:#E5E9EC}
.ld94-fill{position:absolute;top:0;bottom:0;width:40%;background:#003087;animation:ld94-slide 1.3s ease-in-out infinite}
@keyframes ld94-slide{0%{left:-40%}100%{left:100%}}
@keyframes ld94-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){
.ld94-skeleton,.ld94-fill{animation:none}
.ld94-fill{left:0;width:100%}
}
`;

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-svh w-full min-w-0 max-w-none flex-col bg-white text-[#1F2A33]"
    >
      <style>{LOADING_CSS}</style>
      {/* Thanh trên xanh biển đậm phẳng như Shell mẫu 3. */}
      <div className="w-full bg-[#003087] px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-white text-base font-extrabold tracking-tight text-[#003087]"
          >
            VH
          </span>
          <span className="min-w-0">
            <span className="block break-words text-lg font-bold leading-tight">
              Viet HIS — Base Web
            </span>
            <span className="mt-0.5 block break-words text-sm">Quản trị dữ liệu cơ sở</span>
          </span>
        </div>
      </div>
      {/* Dải menu ngang trắng: khung chờ các nhóm mục cấp một. */}
      <div
        aria-hidden="true"
        className="flex min-h-[44px] w-full flex-wrap items-center gap-2 border-b border-[#D0D7DE] bg-white px-4 py-2 sm:px-6"
      >
        {['w-24', 'w-32', 'w-28', 'w-36', 'w-24'].map((w, i) => (
          <span key={i} className={`ld94-skeleton h-5 ${w} rounded-sm`} />
        ))}
      </div>
      <main className="w-full min-w-0 max-w-none flex-1 bg-white px-4 py-6 sm:px-6">
        <div aria-hidden="true" className="ld94-track h-1.5 w-full rounded-sm">
          <span className="ld94-fill" />
        </div>
        <p className="mt-5 text-xl font-bold tracking-tight text-[#1F2A33]">Đang tải trang…</p>
        <p className="mt-1 text-sm leading-6 text-[#42525E]">
          Hệ thống đang lấy dữ liệu thật từ máy chủ. Vui lòng chờ trong giây lát, không cần bấm
          tải lại trang.
        </p>
        <div
          aria-hidden="true"
          className="mt-6 w-full min-w-0 max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] bg-white shadow-none"
        >
          <div className="flex min-h-[44px] items-center gap-3 border-b border-[#D0D7DE] bg-[#F0F4F5] px-4 py-2">
            <span className="ld94-skeleton h-5 w-40 rounded-sm" />
            <span className="ld94-skeleton hidden h-5 w-28 rounded-sm sm:block" />
            <span className="ld94-skeleton hidden h-5 w-24 rounded-sm md:block" />
          </div>
          {['w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-11/12'].map((w, i) => (
            <div
              key={i}
              className="flex min-h-[44px] items-center gap-3 border-b border-[#E5E9EC] px-4 py-2 last:border-b-0"
            >
              <span className={`ld94-skeleton h-5 min-w-0 ${w} rounded-sm`} />
              <span className="ld94-skeleton hidden h-5 w-24 shrink-0 rounded-sm sm:block" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
