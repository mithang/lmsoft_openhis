'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Badge số tin chưa đọc trên sidebar (dot-104 #101, pattern Epic In Basket:
 * số trong ngoặc sau tên mục = số chưa đọc).
 *
 * Đọc CHÍNH BFF route `GET /api/qc/thong-bao/chua-doc` — cùng route với tab
 * "Chưa đọc" trên trang /thong-bao-chua-doc nên số badge và số trên trang
 * không lệch nhau (không fetch riêng lẻ, không endpoint đếm riêng).
 *
 * Hiển thị trung thực: 0 tin vẫn hiện "(0)", không ẩn số 0. Đang tải hoặc
 * tải lỗi thì không render gì (không hiện số sai). dot-1616: tải lại khi
 * cửa sổ được focus / tab hiện lại (không tự quyết nhịp polling), phản
 * hồi về muộn không ghi đè lần tải mới, số đếm phải là số nguyên >= 0,
 * lần tải lại lỗi xóa số cũ thay vì giữ số có thể đã cũ.
 *
 * GẮN Ở ĐÂU: parent gắn component này vào `Shell.tsx` cạnh mục nav
 * "/thong-bao-chua-doc" lúc merge (coordinator KHÔNG chạm Shell.tsx, §10.6),
 * vd: `{item.label} <UnreadNoticeBadge />` trong mục nav tĩnh.
 */
export function UnreadNoticeBadge() {
  const [count, setCount] = useState<number | null>(null);
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const r = await fetch('/api/qc/thong-bao/chua-doc');
      const j = (await r.json().catch(() => null)) as { ok?: boolean; count?: unknown } | null;
      if (seq !== seqRef.current) return;
      if (r.ok && j?.ok === true && typeof j.count === 'number' && Number.isInteger(j.count) && j.count >= 0) {
        setCount(j.count);
      } else {
        // Tải lỗi/không hợp lệ: không giữ số cũ có thể đã sai.
        setCount(null);
      }
    } catch {
      if (seq === seqRef.current) setCount(null);
    }
  }, []);
  useEffect(() => {
    void load();
    const onFocus = () => void load();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      seqRef.current += 1;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load]);
  if (count === null) return null;
  // MRQC r1 S3: aria-label trên span thường bị trình đọc màn hình bỏ
  // qua — dùng chữ sr-only làm tên truy cập, số "(n)" chỉ trang trí.
  return (
    <span data-testid="unread-notice-badge" className="inline-block max-w-full min-w-0">
      <span className="sr-only">{count} tin chưa đọc</span>
      <span
        aria-hidden="true"
        className="ml-1 inline-block max-w-full break-all rounded-full bg-[#003087] px-2 py-0.5 text-sm font-bold text-white"
      >
        {/* MRQC r36 S2: nút menu Shell chứa badge dùng
            whitespace-nowrap kế thừa xuống chữ số, vô hiệu hóa
            break-all của viên thuốc — span riêng gỡ nowrap để
            số chưa đọc rất lớn bẻ dòng thay vì tràn menu mobile. */}
        <span className="whitespace-normal break-all">({count})</span>
      </span>
    </span>
  );
}
