/**
 * Cảnh báo tham số deep-link lặp mâu thuẫn (dot-1732): giá trị mâu
 * thuẫn đã bị bỏ để không tự tra sai bệnh nhân (dot-1696), nhưng
 * trước đây 4 trang deep-link bỏ im lặng — người dùng tưởng liên
 * kết đã áp dụng trong khi ô tra cứu trống/tab mặc định. Cùng mẫu
 * cảnh báo q/page trang chủ (dot-1704). Không hiện khi không có
 * tham số mâu thuẫn.
 */
export function DuplicateParamWarning({ labels }: { labels: string[] }) {
  if (labels.length === 0) return null;
  return (
    <p
      role="alert"
      className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
    >
      Tham số {labels.join(' và ')} bị lặp với giá trị khác nhau — chưa áp
      dụng giá trị nào để tránh tra cứu sai bệnh nhân. Hãy nhập lại để tra
      cứu đúng.
    </p>
  );
}
