'use client';

import type { MouseEvent, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { claimClientNavigation } from '@/lib/nav-guard';

// MRQC r70 S2: liên kết nội dung trong trang tự điều hướng
// client khi bấm thường thay next/link — cùng lý do NavLink
// của Shell vòng 69: Link tắt tải trước theo viewport vẫn tải
// trước RSC khi rê chuột/chạm (Next 15.5.31), trang đích
// force-dynamic nên hover bắn fetch thật, bấm ngay sau đó hủy
// stream đang bay và Firefox ghi lỗi "Error in input stream"
// ra bảng điều khiển. ContentLink giữ href thật (ctrl/cmd/
// chuột giữa mở tab mới, sao chép địa chỉ), phím bổ trợ để
// trình duyệt xử lý, bấm thường router.push giữ điều hướng
// RSC như cũ. Là client component nên trang server component
// dùng được, chỉ truyền href/className/aria-label/data-testid.
// MRQC r72 S2: bấm thường qua chốt chống điều hướng chồng
// (nav-guard) như NavLink của Shell — bấm đúp/bấm lại liên kết
// của trang hiện tại không mở thêm fetch RSC chồng stream đang
// bay, nguồn cắt stream còn lại sau vòng 69/70.
export function ContentLink({
  href,
  className,
  'aria-label': ariaLabel,
  'data-testid': testId,
  children,
}: {
  href: string;
  className?: string;
  'aria-label'?: string;
  'data-testid'?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    if (!claimClientNavigation(href, window.location.pathname + window.location.search)) {
      return;
    }
    router.push(href);
  };
  return (
    <a href={href} onClick={onClick} className={className} aria-label={ariaLabel} data-testid={testId}>
      {children}
    </a>
  );
}
