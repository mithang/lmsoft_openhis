'use client';

import { bffCount, bffErrorText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BlockedPanel } from './BlockedPanel';
import { formatDateTimeVi } from '@/lib/money';
import { groupDeptWaiting } from '@/lib/dept-waiting';
import type { DeptWaitingRow } from '@/lib/dept-waiting';
import type { QueueRow } from '@/lib/queue-board';

/**
 * #34 "Khoa đang khám hôm nay" — bảng nhỏ các khoa đang có BN chờ khám.
 * Dữ liệu THẬT qua BFF /api/sett/registration đã wire cho #3
 * (Sett.API 7002 OutPatientRegistrationQuery, không cần JWT).
 * Bấm một khoa -> /hang-doi-kham?khoa=<tên khoa> đã lọc theo khoa đó.
 * Tự làm mới 30 giây (giống #3) + nút "Làm mới ngay".
 * GIỚI HẠN THẬT: chỉ khoa ĐANG CÓ BN CHỜ mới xuất hiện — không có danh
 * sách khoa đầy đủ, không giờ làm việc/giờ nghỉ, không SĐT khoa (không bịa).
 */
const AUTO_REFRESH_MS = 30_000;

export function DeptWaitingBoard() {
  const [depts, setDepts] = useState<DeptWaitingRow[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  // dot-1734: BFF cap rows=50 nên total>50 thì số ca theo khoa chỉ gom từ
  // 50 dòng đầu — phải ghi rõ, không để tổng và số theo khoa lệch âm thầm.
  const [fetchedCount, setFetchedCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const seqRef = useRef(0); // dot-1664: auto-refresh chồng load chậm, bản cũ không ghi đè bản mới

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ q: '', rows: '50', page: '1' });
      const res = await fetch(`/api/sett/registration?${qs.toString()}`);
      // dot-1770: envelope unknown + guard/bffObjectRows/bffCount.
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown; // dot-1801: data/pagination qua bffObject duoi
      } | null;
      if (seq !== seqRef.current) return;
      const data = bffObject(json?.data);
      if (json?.ok !== true || !data || !Array.isArray(data.list)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        setDepts(null);
        setTotal(null);
        setFetchedCount(null);
        return;
      }
      const list = bffObjectRows<QueueRow>(data.list);
      setDepts(groupDeptWaiting(list));
      setTotal(bffCount(bffObject(data.pagination)?.records, list.length));
      setFetchedCount(list.length);
      setLastRefresh(new Date());
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setDepts(null);
      setTotal(null);
      setFetchedCount(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, load]);

  return (
    <div data-testid="dept-waiting-board" className="mt-4">
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-4">
        <button
          type="button"
          disabled={loading}
          onClick={() => void load()}
          className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Đang tải…' : 'Làm mới ngay'}
        </button>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="h-5 w-5 accent-teal-700"
          />
          Tự làm mới mỗi 30 giây
        </label>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' })}`
            : 'Chưa cập nhật.'}
          {total !== null ? ` · Tổng ${total} ca chờ khám (dữ liệu thật từ Sett.API).` : ''}
        </p>
      </div>

      {error ? (
        <div className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được danh sách khoa đang khám"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; nếu cơ sở dữ liệu Sett trống thì bảng rỗng là kết quả đúng."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading && depts === null ? (
        <p data-testid="dept-waiting-loading" role="status" className="mt-4 text-sm text-slate-600">
          Đang tải danh sách khoa đang khám…
        </p>
      ) : null}

      {!loading && depts !== null && depts.length === 0 ? (
        <div data-testid="dept-waiting-empty" role="status" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-900">Hiện không có khoa nào đang khám</p>
          <p className="mt-1 text-sm text-slate-600">
            Không có ca chờ khám nào lúc này — danh sách rỗng là kết quả đúng, không phải lỗi.
            Khoa không có bệnh nhân chờ thì không xuất hiện trong bảng này.
          </p>
        </div>
      ) : null}

      {total !== null && fetchedCount !== null && total > fetchedCount ? (
        <div
          data-testid="dept-waiting-truncated"
          role="status"
          className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4"
        >
          <p className="text-sm text-amber-800">
            Đang có {total} ca chờ nhưng bảng chỉ gom được {fetchedCount} ca đầu tiên — số ca
            theo từng khoa bên dưới có thể thấp hơn thực tế. Xem đủ tại Bảng hàng đợi khám.
          </p>
        </div>
      ) : null}

      {depts !== null && depts.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">
              Các khoa đang có bệnh nhân chờ khám, kèm số ca chờ và giờ đăng ký sớm nhất
            </caption>
            <thead>
              <tr className="bg-teal-50 text-left">
                <th scope="col" className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">Khoa</th>
                <th scope="col" className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">Số ca chờ</th>
                <th scope="col" className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">Giờ đăng ký sớm nhất</th>
                <th scope="col" className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">
                  <span className="sr-only">Xem hàng đợi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {depts.map((d) => (
                <tr key={d.dept} data-testid="dept-waiting-row" data-dept={d.dept} className="border-b border-slate-100 last:border-b-0">
                  <td className="px-4 py-3">
                    <Link prefetch={false}
                      href={`/hang-doi-kham?khoa=${encodeURIComponent(d.dept)}`}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      {d.dept}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="whitespace-nowrap rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                      {d.waitingCount} ca chờ
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{formatDateTimeVi(d.earliestGhsj)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link prefetch={false}
                      href={`/hang-doi-kham?khoa=${encodeURIComponent(d.dept)}`}
                      aria-label={`Xem hàng đợi khoa ${d.dept}`}
                      className="inline-block min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
                    >
                      Xem hàng đợi
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <section aria-labelledby="h-gioi-han-that" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
        <h2 id="h-gioi-han-that" className="text-lg font-semibold text-slate-900">
          Giới hạn thật
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>
            Bảng này chỉ liệt kê khoa <strong>đang có bệnh nhân chờ khám</strong> — khoa không có
            ca chờ thì không xuất hiện. Không có danh sách khoa đầy đủ của bệnh viện
            (danh sách 18 khoa Y002 cần quyết dùng mã phương thức đọc của hệ thống đặt lịch).
          </li>
          <li>
            Không có giờ làm việc / giờ nghỉ của khoa và không có số điện thoại khoa — các thông
            tin này chưa có nguồn dữ liệu, không bịa.
          </li>
          <li>
            Dữ liệu mẫu hiện chỉ có 1 khoa (Khoa Noi, 1 ca) nên trang mẫu chỉ có 1 dòng — đó là
            dữ liệu thật, không phải thiếu sót hiển thị.
          </li>
          <li>
            Giờ đăng ký sớm nhất là giờ đăng ký sớm nhất trong các ca đang chờ của khoa,
            không phải giờ bắt đầu khám của khoa.
          </li>
        </ul>
        <p className="mt-3 text-sm text-slate-600">
          Xem đủ hàng đợi theo khoa tại{' '}
          <Link prefetch={false} href="/hang-doi-kham" className="font-medium text-teal-700 hover:underline">
            Bảng hàng đợi khám
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
