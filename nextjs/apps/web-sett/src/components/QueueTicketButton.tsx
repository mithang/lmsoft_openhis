'use client';

import { useEffect, useState } from 'react';
import { PRINT_DISCLAIMER, printNow } from '@/lib/print';
import { buildQueueTicket, type QueueTicket, type QueueTicketInput } from '@/lib/kiosk';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';

/**
 * Nút "In phiếu số chờ" dùng chung cho kiosk #22 (tra cứu + hàng đợi).
 *
 * Phiếu in (khối print-only, window.print() qua printNow() như #18): queno
 * + khoa + bác sĩ + giờ đăng ký + mã tra cứu đã che một phần + disclaimer
 * #18 + dòng "Phiếu tra cứu tại kiosk — không phải giấy hẹn khám". Dùng
 * ĐÚNG dữ liệu đã hiển thị (không gọi thêm API); tên bệnh nhân KHÔNG in
 * lên phiếu (phiếu công khai).
 *
 * Chỉ phiếu vừa bấm mới được render vào DOM (state ticketToPrint): nếu render
 * sẵn phiếu của mọi dòng thì window.print() sẽ in hết tất cả các phiếu trên
 * trang. Sau khi in xong (afterprint) thì dọn phiếu khỏi DOM.
 */
export function QueueTicketButton({
  ticket: ticketInput,
  testId = 'queue-ticket-button',
}: {
  ticket: QueueTicketInput;
  testId?: string;
}) {
  const [ticketToPrint, setTicketToPrint] = useState<QueueTicket | null>(null);

  useEffect(() => {
    if (!ticketToPrint) return;
    const clear = () => setTicketToPrint(null);
    window.addEventListener('afterprint', clear);
    // Cho React render xong khối print-only rồi mới mở hộp thoại in.
    const id = window.setTimeout(() => printNow(), 0);
    return () => {
      window.removeEventListener('afterprint', clear);
      window.clearTimeout(id);
    };
  }, [ticketToPrint]);

  function onPrint() {
    setTicketToPrint(buildQueueTicket(ticketInput));
  }

  return (
    <>
      <span className="no-print">
        <button
          type="button"
          onClick={onPrint}
          data-testid={testId}
          aria-label={`In phiếu số chờ, số thứ tự ${formatCountValue(ticketInput.queno)}`}
          className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
        >
          In phiếu số chờ
        </button>
      </span>
      {ticketToPrint ? (
        <div className="print-only" data-testid="queue-ticket-print">
          <p className="print-header-title">Viet HIS — Sett · Phiếu số chờ</p>
          <p className="print-header-sub">
            Số thứ tự: {formatCountValue(ticketToPrint.queno)}
          </p>
          <p>Khoa: {formatTextValue(ticketToPrint.ksmc)}</p>
          <p>Bác sĩ: {formatTextValue(ticketToPrint.ysxm)}</p>
          <p>Giờ đăng ký: {formatDateTimeVi(ticketToPrint.ghsj)}</p>
          <p>Mã tra cứu: {ticketToPrint.maskedCode}</p>
          <p className="print-footer-text">{PRINT_DISCLAIMER}</p>
          <p className="print-footer-text">Phiếu tra cứu tại kiosk — không phải giấy hẹn khám.</p>
        </div>
      ) : null}
    </>
  );
}
