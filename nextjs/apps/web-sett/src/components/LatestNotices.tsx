'use client';

import Link from 'next/link';
import { SAMPLE_BADGE, latestNotices } from '@/lib/hospital-notices';

/**
 * Khối "Thông báo mới nhất" trên dashboard vận hành — tính năng #46
 * (nghiên cứu đợt 5 §3 #46; RESEARCH-FEATURES-5-2026-12-12.md §3 #46).
 *
 * Tối đa 3 thông báo mới nhất từ trang #32 (cùng file nội dung tĩnh
 * hospital-notices.ts — không endpoint mới, không fetch thêm): mỗi tin hiện
 * tiêu đề + ngày + 1 dòng tóm tắt (line-clamp-2), bấm vào tiêu đề hoặc
 * "Xem tất cả thông báo" thì sang trang /thong-bao đầy đủ.
 *
 * GIỚI HẠN THẬT (ghi rõ trên khối): hiện chỉ có 2 tin mẫu nên khối chỉ
 * hiện 2 tin — không bịa thêm tin thứ ba; nội dung là mẫu chờ bệnh viện
 * duyệt, chưa phải thông báo chính thức. Khi bệnh viện thêm tin thật vào
 * hospital-notices.ts, khối tự hiện đủ 3 tin mới nhất mà không cần sửa code.
 */
const MAX_NOTICES = 3;

export function LatestNotices() {
  const notices = latestNotices(MAX_NOTICES);

  return (
    <section
      aria-label="Thông báo mới nhất"
      data-testid="latest-notices"
      className="mt-6 rounded-md border border-slate-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Thông báo mới nhất</h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {SAMPLE_BADGE}
        </span>
      </div>
      {notices.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">
          Chưa có thông báo — chờ bệnh viện cung cấp.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {notices.map((notice) => (
            <li key={notice.id}>
              <article data-testid="latest-notice" data-notice-id={notice.id}>
                <p className="text-xs font-semibold text-teal-800">{notice.category}</p>
                <h3 className="mt-0.5 min-w-0 break-words text-base font-semibold text-slate-900">
                  <Link prefetch={false} href="/thong-bao" className="text-teal-700 hover:underline">
                    {notice.title}
                  </Link>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{notice.dateLabel}</p>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-700">
                  {notice.summary}
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3">
        <Link prefetch={false}
          href="/thong-bao"
          data-testid="latest-notices-view-all"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          Xem tất cả thông báo
        </Link>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        Nội dung trên là mẫu chờ bệnh viện duyệt, chưa phải thông báo chính thức. Khi bệnh viện
        cung cấp nội dung thật, khối này tự hiện 3 tin mới nhất.
      </p>
    </section>
  );
}
