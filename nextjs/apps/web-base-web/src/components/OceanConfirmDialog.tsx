'use client';

import { useCallback, useEffect, useId, useRef } from 'react';
import { focusRestoreTarget, trapFocusIndex } from '@/lib/form-a11y';

/**
 * dot-3359 (slice 5/6 web-base-web vòng 3): hộp thoại xác nhận dùng
 * chung thay hộp thoại xác nhận của trình duyệt — mẫu 3 trắng/
 * xám một xanh #003087 (vòng 35 S4), tiếng Việt có dấu, role="alertdialog" +
 * aria-modal + aria-labelledby/describedby cho trình đọc màn hình,
 * nút cao tối thiểu 44px, Esc/bấm nền = hủy, Tab giữ trong hộp
 * thoại, mở thì focus nút Hủy (lựa chọn an toàn, tránh Enter lỡ
 * tay xác nhận thao tác phá hủy), đóng thì trả focus về nút đã mở.
 * Vòng 27 S3: Esc/Tab nghe toàn cục khi mở (tiêu điểm rơi về
 * body sau khi bấm vào chữ trong thẻ vẫn hủy/vòng Tab được),
 * nút mở bị vô hiệu/đã gỡ thì trả tiêu điểm lùi về main.
 * Vòng 44 S3: Esc/Tab dừng lan truyền (stopPropagation) ở pha
 * capture — Shell cũng nghe Escape trên document để đóng menu,
 * một lần Esc chỉ được hủy lớp trên cùng là hộp thoại này,
 * không đóng cả menu ở nền sau lưng aria-modal.
 * Vòng 67 S3 a11y: viền tiêu điểm hai nút có Highlight ở
 * forced-colors cả focus-visible lẫn focus: (ring focus: là
 * box-shadow, forced-colors xóa mất; mở hộp thoại bằng chuột
 * thì nút Hủy nhận tiêu điểm chương trình không phải
 * focus-visible nên phải có viền focus: kèm ! thắng
 * focus:outline-none, tránh tiêu điểm vô hình).
 * Vòng 70 S3 a11y: cha gỡ hẳn component khi đang mở vẫn trả
 * tiêu điểm về nút mở (hoặc main), nút mở còn trong DOM nhưng
 * bị ẩn (menu đóng) coi như đã gỡ thay vì focus() thất bại
 * lặng lẽ làm tiêu điểm rơi về đầu trang.
 * Vòng 72 S3 a11y: truyền cờ unfocusable vòng 71 (nút mở
 * visibility:hidden vẫn có rect, trong cây inert/aria-hidden,
 * hoặc là phần tử gốc html) để lùi về main thay vì focus()
 * lặng lẽ thất bại; vạch trên thẻ + vạch trái mức độ có
 * Highlight ở forced-colors như DetailGroups vòng 71.
 * Vòng 82 S3 a11y: bổ sung đủ bộ bốn lớp viền tiêu điểm
 * forced-colors cho ba nút — vòng 67 mới đặt màu Highlight cho
 * viền đang outline-none (mở bằng chuột thì nút Hủy bỏ nhận
 * tiêu điểm chương trình, không phải focus-visible, ring
 * box-shadow bị forced-colors gỡ nên tiêu điểm vô hình); nay
 * có cả kiểu/độ dày/lệch viền hệ thống như LoginForm/
 * LogoutButton, giao diện thường giữ nguyên.
 * Vòng 78 S2 mẫu 3: dòng mức độ/tiêu đề/nội dung/gợi ý Esc
 * hết ngang căn trái tường minh như các hộp mẫu 3 khác,
 * hàng nút căn trái thay sm:justify-end đẩy phải; thẻ hộp
 * thoại max-w-md căn giữa giữ nguyên (hộp thoại xác nhận,
 * không phải nội dung trang), đích chạm 44px giữ nguyên.
 * Vòng 99 S2 mẫu 3: nút xác nhận cả hai nhánh (xanh thường,
 * đỏ phá hủy) về font-semibold như họ nút chính toàn cổng;
 * nút hủy giữ font-medium của họ nút phụ để thứ bậc hành
 * động chính/phụ rõ ngay trong hộp thoại. Nhãn/màu/focus/
 * logic giữ nguyên.
 */

export interface OceanConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Thao tác phá hủy (hủy quyền/xóa thay đổi): nút xác nhận đỏ. */
  danger?: boolean;
}

export function OceanConfirmDialog({
  request,
  onConfirm,
  onCancel,
}: {
  request: OceanConfirmRequest | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<Element | null>(null);
  // request là đối tượng inline ở nơi gọi nên đổi danh tính mỗi
  // lần cha render; chỉ coi là mở/đóng khi chuyển trạng thái.
  const wasOpenRef = useRef(false);

  // Vòng 27 S3: onCancel qua ref để effect phím toàn cục không
  // chạy lại (và không ghi đè nút mở gốc) mỗi lần cha render.
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // Vòng 71 S7 sửa build: restoreFocus chỉ đọc ref/document và
  // helper import nên ổn định bằng useCallback deps rỗng thật;
  // bỏ disable comment react-hooks/exhaustive-deps (rule không
  // có trong eslint config gốc nên comment tự nó là lỗi lint)
  // và khai deps thật [restoreFocus] ở hai effect dưới.
  // Trả tiêu điểm về nút mở nếu còn dùng được; nút mở bị vô
  // hiệu khi đang ghi, đã gỡ khỏi DOM hoặc bị ẩn (vòng 70:
  // menu đóng display:none — getClientRects rỗng, focus()
  // lặng lẽ thất bại) thì lùi về main tabIndex -1 của Shell
  // thay vì rơi về đầu trang. Chỉ dùng ref/document nên bản
  // đóng gói ở lần render đầu vẫn đúng khi gỡ component.
  const restoreFocus = useCallback(() => {
    const opener = openerRef.current;
    if (!opener) return;
    const main = document.querySelector<HTMLElement>('main[tabindex="-1"]');
    const target = focusRestoreTarget({
      connected:
        opener instanceof HTMLElement &&
        document.contains(opener) &&
        opener.getClientRects().length > 0,
      disabled:
        opener instanceof HTMLElement &&
        'disabled' in opener &&
        Boolean((opener as { disabled?: unknown }).disabled),
      isBody: opener === document.body,
      hasMain: main !== null,
      // Vòng 72 S3: nút mở còn rect nhưng không nhận được tiêu
      // điểm (visibility:hidden, cây inert/aria-hidden, gốc
      // html) thì lùi về main như nút đã gỡ.
      unfocusable:
        opener === document.documentElement ||
        (opener instanceof HTMLElement &&
          (getComputedStyle(opener).visibility === 'hidden' ||
            // Vòng 81 S3: collapse cũng ẩn như hidden; nút mở
            // khóa bằng aria-disabled (mẫu khóa của cổng này,
            // không phải disabled gốc) đang ghi thì lùi main
            // như nút disabled, không trả tiêu điểm về nút
            // không thao tác được.
            getComputedStyle(opener).visibility === 'collapse' ||
            opener.getAttribute('aria-disabled') === 'true' ||
            opener.closest('[inert],[aria-hidden="true"]') !== null)),
    });
    if (target === 'opener' && opener instanceof HTMLElement) opener.focus();
    else if (target === 'main') main?.focus();
    openerRef.current = null;
  }, []);

  // Vòng 70 S3 a11y: cha gỡ hẳn component khi hộp thoại đang
  // mở (không đi qua request -> null) thì nút đang giữ tiêu
  // điểm bị gỡ theo, tiêu điểm rơi về đầu trang. Sau khi gỡ,
  // nếu tiêu điểm thật sự mất (body/không còn trong DOM) mới
  // trả về nút mở/main; cha đã chủ động đưa tiêu điểm đi nơi
  // khác hoặc StrictMode gắn lại thì không cướp.
  useEffect(
    () => () => {
      if (!wasOpenRef.current) return;
      queueMicrotask(() => {
        const active = document.activeElement;
        if (!active || active === document.body || !document.contains(active)) {
          restoreFocus();
        }
      });
    },
    [restoreFocus],
  );

  useEffect(() => {
    if (!request) {
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      restoreFocus();
      return;
    }
    // Chỉ chuyển đóng->mở mới ghi nút mở và vào nút Hủy an
    // toàn; cha render lại/đổi nội dung khi đang mở không kéo
    // tiêu điểm khỏi nút người dùng đang đứng.
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      if (!openerRef.current) openerRef.current = document.activeElement;
      cancelRef.current?.focus();
    }
    // Nghe Esc/Tab toàn cục (capture): bấm vào chữ trong thẻ làm
    // tiêu điểm rơi về body, nếu chỉ nghe trên nền hộp thoại thì
    // Esc chết và Tab đi ra nền sau lưng aria-modal.
    function onDocumentKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        // Vòng 44 S3: chặn lan xuống bộ nghe Escape ở nền
        // (Shell đóng menu) — Esc chỉ hủy hộp thoại trên cùng.
        e.stopPropagation();
        onCancelRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const buttons = [cancelRef.current, confirmRef.current].filter(
        (b): b is HTMLButtonElement => b !== null,
      );
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = trapFocusIndex(current, buttons.length, e.shiftKey);
      if (next >= 0) {
        e.preventDefault();
        e.stopPropagation();
        buttons[next]?.focus();
      }
    }
    document.addEventListener('keydown', onDocumentKeyDown, true);
    return () => document.removeEventListener('keydown', onDocumentKeyDown, true);
  }, [request, restoreFocus]);

  if (!request) return null;

  return (
    <div
      className="his-dialog-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgb(33_43_50/0.45)] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        data-testid="ocean-confirm-dialog"
        className={`his-dialog-card my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-sm border border-[#d8dde0] border-t-4 bg-white p-5 shadow-none forced-colors:border-t-[Highlight] ${request.danger ? 'border-t-red-700' : 'border-t-[#003087]'}`}
      >
        {/* Vòng 35 S4 mẫu 3: mức độ là dòng chữ thường vạch trái,
            không huy hiệu màu; đỏ chỉ cho thao tác phá hủy. */}
        <p className={`w-full min-w-0 max-w-none break-words border-l-4 bg-white py-1 pl-3 text-left text-sm font-semibold [overflow-wrap:anywhere] forced-colors:border-l-[Highlight] ${request.danger ? 'border-l-red-700 text-red-800' : 'border-l-[#003087] text-[#212b32]'}`}>
          {request.danger ? 'Thao tác phá hủy — cần xác nhận' : 'Cần xác nhận trước khi tiếp tục'}
        </p>
        <h2
          id={titleId}
          className="mt-3 w-full min-w-0 max-w-none break-words text-left text-base font-semibold text-[#212b32] [overflow-wrap:anywhere]"
        >
          {request.title}
        </h2>
        <p id={messageId} className="mt-2 w-full min-w-0 max-w-none whitespace-pre-line break-words text-left text-sm leading-6 text-[#212b32] [overflow-wrap:anywhere]">
          {request.message}
        </p>
        <p className="mt-2 w-full min-w-0 max-w-none break-words text-left text-sm text-[#4c6272] [overflow-wrap:anywhere]">
          Nhấn phím Esc để hủy bỏ và quay lại màn hình trước.
        </p>
        <div className="mt-4 flex w-full min-w-0 max-w-none flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-start">
          <button
            type="button"
            ref={cancelRef}
            data-testid="ocean-confirm-cancel"
            onClick={onCancel}
            className="inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-medium text-[#212b32] sm:w-auto transition hover:bg-[#f0f4f5] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          >
            {request.cancelLabel ?? 'Hủy bỏ'}
          </button>
          <button
            type="button"
            ref={confirmRef}
            data-testid="ocean-confirm-ok"
            onClick={onConfirm}
            className={
              request.danger
                ? 'inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-sm bg-red-700 sm:w-auto px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]'
                : 'inline-flex min-h-[44px] w-full min-w-[44px] items-center justify-center rounded-sm bg-[#003087] sm:w-auto px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#00215c] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]'
            }
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
