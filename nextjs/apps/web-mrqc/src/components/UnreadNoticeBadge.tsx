'use client';

import { useEffect, useState } from 'react';

/**
 * Badge số tin chưa đọc trên sidebar (dot-104 #101, pattern Epic In Basket:
 * số trong ngoặc sau tên mục = số chưa đọc).
 *
 * Đọc CHÍNH BFF route `GET /api/qc/thong-bao/chua-doc` — cùng route với tab
 * "Chưa đọc" trên trang /thong-bao-chua-doc nên số badge và số trên trang
 * không lệch nhau (không fetch riêng lẻ, không endpoint đếm riêng).
 *
 * Hiển thị trung thực: 0 tin vẫn hiện "(0)", không ẩn số 0. Đang tải hoặc
 * tải lỗi thì không render gì (không hiện số sai).
 *
 * GẮN Ở ĐÂU: parent gắn component này vào `Shell.tsx` cạnh mục nav
 * "/thong-bao-chua-doc" lúc merge (coordinator KHÔNG chạm Shell.tsx, §10.6),
 * vd: `{item.label} <UnreadNoticeBadge />` trong mục nav tĩnh.
 */
export function UnreadNoticeBadge() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/qc/thong-bao/chua-doc')
      .then(async (r) => {
        if (!r.ok) return;
        const j = (await r.json()) as { ok?: boolean; count?: unknown };
        if (alive && j?.ok && typeof j.count === 'number') setCount(j.count);
      })
      .catch(() => {
        // Tải lỗi: không render số sai — badge biến mất thay vì hiện 0 giả.
      });
    return () => {
      alive = false;
    };
  }, []);
  if (count === null) return null;
  return (
    <span
      data-testid="unread-notice-badge"
      aria-label={`${count} tin chưa đọc`}
      className="ml-1 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-bold text-white"
    >
      ({count})
    </span>
  );
}
