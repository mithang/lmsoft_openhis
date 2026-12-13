'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  KIOSK_IDLE_SECONDS_DEFAULT,
  KIOSK_LIMITS,
  KIOSK_OPERATOR_NOTE,
} from '@/lib/kiosk';

/**
 * Vỏ bọc các trang kiosk #22 — khóa điều hướng + tự reset sau không chạm.
 *
 * - Không render Shell/menu nhân viên: trang kiosk chỉ có nội dung kiosk +
 *   nút "Kết thúc phiên" (về màn hình chào). Không link ra trang nội bộ nào.
 * - Đếm ngược hiển thị (mặc định 60 giây, chỉnh qua ?idle= 10–300 ở route);
 *   hết giờ không có pointer/keydown/touch thì xóa dữ liệu khỏi màn hình
 *   bằng cách về /kiosk (unmount trang con → state mã + kết quả bị hủy).
 * - Mọi tương tác (pointer/keydown/touch) reset lại đồng hồ — kể cả trên
 *   trang chào /kiosk (đếm vẫn chạy để nhân viên thấy kiosk đang đếm).
 * - Tự reset + che tên là logic client-side — cần kiểm thử trên máy kiosk
 *   thật (trình duyệt kiosk có thể chặn điều hướng / giữ tab nền).
 */
export function KioskShell({
  idleSeconds = KIOSK_IDLE_SECONDS_DEFAULT,
  children,
}: {
  idleSeconds?: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [remaining, setRemaining] = useState(idleSeconds);
  const remainingRef = useRef(idleSeconds);
  const pathnameRef = useRef(pathname);

  // Đổi trang kiosk (vd tra cứu xong bấm sang hàng đợi) thì đếm lại từ đầu.
  useEffect(() => {
    if (pathnameRef.current !== pathname) {
      pathnameRef.current = pathname;
      remainingRef.current = idleSeconds;
      setRemaining(idleSeconds);
    }
  }, [pathname, idleSeconds]);

  useEffect(() => {
    remainingRef.current = idleSeconds;
    setRemaining(idleSeconds);
    const poke = () => {
      remainingRef.current = idleSeconds;
      setRemaining(idleSeconds);
    };
    const onActivity = () => poke();
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    window.addEventListener('touchstart', onActivity);
    const id = window.setInterval(() => {
      remainingRef.current -= 1;
      setRemaining(remainingRef.current);
      if (remainingRef.current <= 0) {
        // Hết giờ: về màn hình chào (unmount trang con → mã + kết quả bị xóa).
        remainingRef.current = idleSeconds;
        setRemaining(idleSeconds);
        router.replace('/kiosk');
      }
    }, 1000);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.clearInterval(id);
    };
  }, [idleSeconds, router]);

  function endSession() {
    remainingRef.current = idleSeconds;
    setRemaining(idleSeconds);
    router.replace('/kiosk');
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 py-6">
      {/* Banner giới hạn thật — hiện trên MỌI trang kiosk. */}
      <div
        data-testid="kiosk-limits-banner"
        role="note"
        className="rounded-md border border-amber-300 bg-amber-50 p-4"
      >
        <p className="font-bold text-amber-900">Giới hạn của kiosk này — xin đọc trước khi dùng</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
          {KIOSK_LIMITS.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-amber-800">{KIOSK_OPERATOR_NOTE}</p>
      </div>

      {/* Đếm ngược tự reset + nút kết thúc phiên. */}
      <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-4">
        <p data-testid="kiosk-countdown" role="status" className="text-base font-semibold text-slate-900">
          Tự trở về màn hình chào sau {Math.max(remaining, 0)} giây
        </p>
        <button
          type="button"
          onClick={endSession}
          data-testid="kiosk-end-session"
          className="min-h-[56px] rounded-md border border-slate-300 px-5 text-base font-semibold text-slate-800"
        >
          Kết thúc phiên
        </button>
      </div>

      <div className="mt-4">{children}</div>
    </div>
  );
}
