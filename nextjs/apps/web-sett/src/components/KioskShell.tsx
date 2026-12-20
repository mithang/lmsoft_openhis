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
 *   hết giờ không có pointer/keydown/touch/wheel thì xóa dữ liệu khỏi màn
 *   hình bằng cách về /kiosk (unmount trang con → state mã + kết quả bị hủy).
 * - Mọi tương tác (pointer/keydown/touch/wheel) reset lại đồng hồ — kể cả trên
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
  // dot-1728: mốc hết giờ theo đồng hồ thật, không trừ dần theo tick —
  // tab nền/máy ngủ bị trình duyệt bóp setInterval, trừ dần sẽ giữ mã +
  // kết quả BN trên màn hình lâu hơn idleSeconds rất nhiều.
  const deadlineRef = useRef<number | null>(null);
  const pathnameRef = useRef(pathname);

  function resetCountdown() {
    deadlineRef.current = Date.now() + idleSeconds * 1000;
    setRemaining(idleSeconds);
  }

  // Đổi trang kiosk (vd tra cứu xong bấm sang hàng đợi) thì đếm lại từ đầu.
  useEffect(() => {
    if (pathnameRef.current !== pathname) {
      pathnameRef.current = pathname;
      resetCountdown();
    }
    // resetCountdown chi phu thuoc idleSeconds (da khai dep) — dot-1985 bo
    // disable exhaustive-deps: repo khong co plugin react-hooks, comment
    // disable rule khong ton tai lam build lint do.
  }, [pathname, idleSeconds]);

  useEffect(() => {
    resetCountdown();
    const onActivity = () => resetCountdown();
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    window.addEventListener('touchstart', onActivity);
    // Cuộn chuột đọc kết quả cũng là đang dùng, không reset giữa chừng.
    window.addEventListener('wheel', onActivity, { passive: true });
    const tick = () => {
      if (deadlineRef.current === null) return;
      const left = Math.ceil((deadlineRef.current - Date.now()) / 1000);
      if (left <= 0) {
        // Hết giờ: về màn hình chào (unmount trang con → mã + kết quả bị xóa).
        resetCountdown();
        router.replace('/kiosk');
      } else {
        setRemaining(left);
      }
    };
    const id = window.setInterval(tick, 1000);
    // Tab hiện lại sau nền/ngủ: kiểm mốc ngay, không chờ tick kế.
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.removeEventListener('wheel', onActivity);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(id);
    };
    // resetCountdown chi phu thuoc idleSeconds (da khai dep) — dot-1985:
    // xem ghi chu o effect tren ve disable rule khong ton tai.
  }, [idleSeconds, router]);

  function endSession() {
    resetCountdown();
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
