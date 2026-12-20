'use client';

import { useEffect, useState } from 'react';
import { HOSPITAL_NOTICES, SAMPLE_BADGE, latestNotices } from '@/lib/hospital-notices';
import { NOTICE_ROTATE_MS, nextNoticeIndex } from '@/lib/waiting-room';

/**
 * Khối thông báo xoay vòng trên màn hình phòng chờ #43 (dot-38).
 *
 * Tái dùng đúng nội dung tĩnh #32 (hospital-notices.ts — 2 tin mẫu, đã ghi
 * rõ "NỘI DUNG MẪU — chờ bệnh viện duyệt"). Đổi tin tự động mỗi
 * NOTICE_ROTATE_MS (12 giây) + nút "Tin tiếp theo" để chuyển tay.
 *
 * GIỚI HẠN THẬT (ghi rõ trên khối): nội dung là mẫu chờ bệnh viện duyệt,
 * chưa phải thông báo chính thức; không có CMS — đăng tin mới là sửa file
 * nội dung trong repo rồi deploy lại.
 */
export function WaitingRoomNotices() {
  const notices = latestNotices(HOSPITAL_NOTICES.length);
  const [index, setIndex] = useState(0);
  // dot-1734: chuyển tay phải reset mốc xoay — trước bấm "Tin tiếp theo"
  // sát mốc interval thì tin mới bị đổi tự động chỉ sau ~1 giây, chưa đọc kịp.
  const [rotateKey, setRotateKey] = useState(0);
  const total = notices.length;
  const current = notices[index] ?? null;

  useEffect(() => {
    if (total <= 1) return;
    const id = window.setInterval(() => {
      setIndex((i) => nextNoticeIndex(i, total));
    }, NOTICE_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [total, rotateKey]);

  if (!current) {
    return (
      <section
        data-testid="waiting-room-notices"
        aria-label="Thông báo bệnh viện"
        className="rounded-md border border-slate-200 bg-white p-6"
      >
        <p className="text-base text-slate-600">Chưa có thông báo — chờ bệnh viện cung cấp.</p>
      </section>
    );
  }

  return (
    <section
      data-testid="waiting-room-notices"
      aria-label="Thông báo bệnh viện"
      className="rounded-md border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900">Thông báo bệnh viện</h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {SAMPLE_BADGE}
        </span>
      </div>
      <article data-testid="waiting-room-notice" data-notice-id={current.id} className="mt-4">
        <p className="text-sm font-semibold text-teal-800">{current.category}</p>
        <h3 className="mt-1 text-2xl font-bold text-slate-900">{current.title}</h3>
        <p className="mt-2 text-base leading-relaxed text-slate-700">{current.summary}</p>
        <p className="mt-3 text-sm text-slate-500">
          {current.dateLabel} · {current.source}
        </p>
      </article>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setIndex((i) => nextNoticeIndex(i, total));
            setRotateKey((k) => k + 1);
          }}
          data-testid="waiting-room-next-notice"
          className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
        >
          Tin tiếp theo
        </button>
        <p role="status" className="text-sm text-slate-600">
          Tin {index + 1}/{total} — tự đổi mỗi {NOTICE_ROTATE_MS / 1000} giây
        </p>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Nội dung trên là mẫu chờ bệnh viện duyệt, chưa phải thông báo chính thức. Không có hệ thống
        quản trị tin — đăng tin mới là sửa tệp nội dung rồi triển khai lại.
      </p>
    </section>
  );
}
