/**
 * Vòng 55 S2 web-base-web — trạng thái tải/lỗi mẫu 3 của riêng
 * cổng này, đóng residual vòng 46 S2 đã ghi trung thực: trạng
 * thái tải/rỗng/lỗi của gói giao diện dùng chung còn biểu tượng
 * cảm xúc (đồng hồ cát khi tải, tam giác cảnh báo khi lỗi, tủ hồ
 * sơ khi bảng rỗng) kèm chữ xám xanh slate, mô tả gom giữa tối
 * đa 28rem và nút thử lại của gói dùng chung — lệch hướng trắng
 * trong nghiêm túc, một xanh biển duy nhất, nội dung trải hết
 * chiều ngang của mẫu 3 (thanh trên #003087, menu ngang), lớp
 * nhuộm globals.css chỉ trả màu chữ slate về mẫu 3 chứ không bỏ
 * được biểu tượng cảm xúc. Hộp này thay thế tại nơi dùng như
 * Mau3Alert vòng 46: nền trắng trải hết chiều ngang vùng chứa,
 * viền xám nhạt, vạch trái một xanh biển đậm #003087 (đỏ chỉ
 * cho lỗi thật), chữ tối, không biểu tượng cảm xúc, không bóng,
 * không chuyển màu, không màu lạ.
 *
 * Ngữ nghĩa giữ nguyên như trạng thái cũ: tải là role="status"
 * aria-live="polite" với nhãn chữ đầy đủ (vòng quay chỉ trang
 * trí aria-hidden, tắt quay khi người dùng giảm chuyển động),
 * lỗi là role="alert" tiêu đề đậm đứng trước mô tả, nút thử lại
 * giữ nguyên chữ "Thử lại" và đích chạm 44px. Màu chữ của hộp
 * ngoài đặt theo vạch trái để quy tắc globals.css
 * `main [role='alert'], main div[role='status']` (vạch trái theo
 * currentColor) cho đúng một xanh khi tải và đỏ khi lỗi, chữ
 * trong hộp vẫn khai màu tối tường minh. Không đổi chữ, dữ
 * liệu, liên kết hay logic của nơi dùng.
 *
 * Vòng 56 S3 a11y: hộp lỗi trước đây đặt role="alert" lên cả
 * hộp chứa nút "Thử lại" (7 nơi dùng đều truyền onRetry) — vùng
 * live assertive chỉ nên bọc câu chữ lỗi, nút hành động nằm
 * trong vùng live bị trình đọc màn hình đọc dồn cùng thông báo
 * và khó tới bằng điều hướng nút, đúng lớp khuyết vòng 51/55 S3
 * đã sửa ở AppOrgAuthClient/trang chủ. Nay role="alert" chỉ bọc
 * tiêu đề + mô tả, nút nằm ngoài vùng live nhưng vẫn trong hộp
 * trắng vạch đỏ như cũ; khối alert gỡ vạch trái/đệm trái mà
 * quy tắc globals.css gắn cho mọi [role='alert'] trong main
 * (!border-l-0 !pl-0) để không thành vạch đỏ thứ hai lồng
 * trong hộp.
 *
 * Vòng 72 S3 a11y: forced-colors — viền tiêu điểm nút "Thử
 * lại" thêm Highlight (ring box-shadow bị hệ thống gỡ), vòng
 * quay tải GrayText/Highlight thay vì bị ép về cùng CanvasText
 * mất đoạn nhấn, vạch trái hộp tải Highlight như DetailGroups
 * vòng 71; giao diện thường giữ nguyên.
 * Vòng 78 S2: đóng residual trên — vạch trái hộp lỗi thêm
 * Highlight forced-colors như hộp tải cùng tệp, guard chuỗi
 * lớp vòng 71 S2 cập nhật theo.
 */
export function Mau3LoadingState({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-[#003087] shadow-none forced-colors:border-l-[Highlight]"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-[#d0d7de] border-t-[#003087] motion-reduce:animate-none forced-colors:border-[GrayText] forced-colors:border-t-[Highlight]"
      />
      <p className="min-w-0 flex-1 break-words text-left text-sm font-medium leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">
        {label}
      </p>
    </div>
  );
}

export function Mau3ErrorState({
  title = 'Đã xảy ra lỗi',
  description,
  onRetry,
}: {
  title?: string | undefined;
  description?: string | undefined;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <div className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-red-800 shadow-none forced-colors:border-l-[Highlight]">
      {/* Vòng 56 S3 a11y: role="alert" chỉ bọc câu chữ lỗi, nút
          Thử lại nằm ngoài vùng live assertive; !border-l-0
          !pl-0 gỡ vạch/đệm trái globals.css gắn cho [role='alert']
          để hộp giữ đúng một vạch đỏ như trước. */}
      <div role="alert" className="!border-l-0 !pl-0">
        <p className="w-full min-w-0 max-w-none break-words text-left font-bold leading-relaxed text-red-800 [overflow-wrap:anywhere]">
          {title}
        </p>
        {description ? (
          <p className="mt-1 w-full min-w-0 max-w-none break-words text-left text-sm leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">
            {description}
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] shadow-none hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:forced-colors:outline-[Highlight]"
        >
          Thử lại
        </button>
      ) : null}
    </div>
  );
}

/**
 * Trạng thái rỗng nằm trong bảng dùng chung (AppTable tự vẽ khi
 * không có dòng) nên không thay component tại nơi dùng được;
 * lớp này gắn vào vùng bọc bảng để bỏ biểu tượng cảm xúc tủ hồ
 * sơ, trả tiêu đề/mô tả về căn trái trải hết chiều ngang thay
 * vì gom giữa tối đa 28rem, đệm ngang để chữ không dính viền
 * bảng. Chỉ chạm vùng role="status" trong vùng bọc bảng — nơi
 * đó trạng thái rỗng là phần tử duy nhất mang vai trò này.
 *
 * Vòng 71 S2: hộp rỗng của gói dùng chung không tự khai màu
 * chữ nên vạch trái currentColor của globals.css hiện xám đậm
 * kế thừa thay vì một xanh, còn cụm giữa dọc min-h 160px, đệm
 * py-8 và chữ slate ở tiêu đề/mô tả. Nay lớp này khai trắng
 * hết chiều ngang, màu chữ hộp ngoài một xanh #003087 cho
 * đúng vạch, chữ trong tối tường minh, bỏ cụm giữa dọc về
 * cùng chiều cao hộp tải 96px, không bóng.
 */
export const mau3EmptyTableCls =
  '[&_[role=status]>span:first-child]:hidden [&_[role=status]]:!items-start [&_[role=status]]:!justify-start [&_[role=status]]:!min-h-[96px] [&_[role=status]]:!w-full [&_[role=status]]:!min-w-0 [&_[role=status]]:!max-w-none [&_[role=status]]:!bg-white [&_[role=status]]:!px-4 [&_[role=status]]:!py-4 [&_[role=status]]:!text-left [&_[role=status]]:!text-[#003087] [&_[role=status]]:!shadow-none [&_[role=status]_p]:!w-full [&_[role=status]_p]:!max-w-none [&_[role=status]_p]:!text-left [&_[role=status]_p]:!text-[#212b32] [&_[role=status]_p]:[overflow-wrap:anywhere]';
