'use client';

import { useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import {
  DOCTOR_ADVICE_TABS,
  YZZT_LABELS,
  yzztLabel,
  type DoctorAdvice,
  type DoctorAdviceYzlx,
} from '@/lib/manage-api';
import {
  displayText,
  errorText,
  normalizeNumericCode,
} from '@/lib/text-normalize';
import { doctorAdvicePageState } from '@/lib/doctor-advice-page';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

function cell(v: unknown): string {
  // dot-1578: ô chỉ-khoảng-trắng hiện '—', đệm trim (displayText).
  return displayText(v);
}

/** Hiển thị mốc giờ vendor "yyyy-MM-dd HH:mm:ss.fff" — giữ nguyên văn, chỉ cắt phần mili giây. */
export function adviceTime(v: unknown): string {
  // dot-1578: giờ trắng -> '—', đệm trim trước cắt mili giây
  // (trước đây ' 2026-…:00.000 ' giữ nguyên cả đệm lẫn .000).
  const s =
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  if (!s) return '—';
  // dot-1640: mili giây khác .000 (.123) cũng cắt như comment trên;
  // chỉ cắt khi đúng dạng ngày-giờ, không cắt số thập phân lạ.
  // dot-1652: ngày/giờ không tồn tại ('2026-02-30 25:99:99.123')
  // giữ nguyên văn như formatRoundingDate — cắt mili giây từng làm
  // mốc hỏng trông như mốc thật đã chuẩn hoá.
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?$/.exec(s);
  if (!m) return s;
  const check = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (
    check.getUTCFullYear() !== Number(m[1]) ||
    check.getUTCMonth() !== Number(m[2]) - 1 ||
    check.getUTCDate() !== Number(m[3]) ||
    Number(m[4]) > 23 ||
    Number(m[5]) > 59 ||
    Number(m[6]) > 59
  ) {
    return s;
  }
  return s.replace(
    /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})\.\d+$/,
    '$1',
  );
}

/**
 * Tra cứu y lệnh nội trú theo số nhập viện (zyh) + 4 tab loại y lệnh
 * (dot-101 #96) → BFF /api/cis/y-lenh-noi-tru → WebAPI.Manage 8016
 * `GetDoctorAdviceRecore`. Chỉ đọc; không nút kê/sửa/dừng y lệnh.
 * Lọc trạng thái là trục chính (pattern Willow/MAR): lọc BFF-side trên
 * dữ liệu 1 tab đã lấy về (select "Tất cả trạng thái" + 5 trạng thái Yzzt).
 * `initialZyh`/`initialYzlx` (dot-108): link-out từ trang Hồ sơ bệnh nhân
 * 360° — có zyh thì tự tra cứu ngay khi mở trang (đúng tab loại đã chọn);
 * không có thì giữ hành vi cũ.
 */
export function DoctorAdviceSearch({ initialZyh, initialYzlx }: { initialZyh?: string; initialYzlx?: DoctorAdviceYzlx }) {
  // dot-1597: deep-link đệm trim ngay ở ô nhập (trước hiện nguyên văn).
  const [zyh, setZyh] = useState((initialZyh ?? '').trim());
  const [tab, setTab] = useState<DoctorAdviceYzlx>(initialYzlx ?? 'cq');
  const [status, setStatus] = useState<string>('all');
  const [rows, setRows] = useState<DoctorAdvice[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [searchedZyh, setSearchedZyh] = useState('');
  const seqRef = useRef(0);
  const didAutoSearch = useRef(false);

  async function fetchTab(z: string, t: DoctorAdviceYzlx, seq: number) {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ zyh: z, yzlx: t, pageSize: '100' });
      const res = await fetch(`/api/cis/y-lenh-noi-tru?${qs}`);
      // dot-1640: body null/JSON hỏng/data không phải mảng từng ném
      // generic hoặc setRows(object) rồi vỡ rows.filter khi lọc.
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (seq !== seqRef.current) return;
      // dot-2189: payload lệch spec BFF paginateRows trang 1/
      // pageSize 100 (dòng rác, total/count hỏng hoặc lệch slice,
      // yzlx echo khác tab) -> lỗi tường minh, không lọc lặng
      // dòng rác/lùi-nâng total như trước. Rỗng thật []/0 và
      // total>100 với đúng 100 dòng đầu (dot-1662 hiện trunc rõ
      // "100 / total") vẫn hợp lệ.
      const pageState = res.ok
        ? doctorAdvicePageState<DoctorAdvice>(json, t)
        : null;
      if (!pageState) {
        setError(errorText(`Không tải được y lệnh nội trú (HTTP ${res.status})`, json?.error));
        setRows([]);
        setTotal(0);
      } else {
        setRows(pageState.data);
        setTotal(pageState.total);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows([]);
      setTotal(0);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const z = zyh.trim();
    if (!z) return;
    setSearchedZyh(z);
    void fetchTab(z, tab, ++seqRef.current);
  }

  useEffect(() => {
    if (initialZyh?.trim() && !didAutoSearch.current) {
      didAutoSearch.current = true;
      setSearchedZyh(initialZyh.trim());
      void fetchTab(initialZyh.trim(), initialYzlx ?? 'cq', ++seqRef.current);
    }
    // Chỉ chạy 1 lần lúc mở trang (deep-link) — không chạy lại khi gõ.
  }, []);

  function onTab(t: DoctorAdviceYzlx) {
    setTab(t);
    if (searchedZyh) void fetchTab(searchedZyh, t, ++seqRef.current);
  }

  // dot-1823: Yzzt chuỗi '04'/'+4'/'4.0' từ JSON cast từng hiện nhãn
  // Dừng (yzztLabel normalizeNumericCode) và qua lọc BFF filterByYzzt
  // nhưng lọc client String thô lại trượt; dùng chung chuẩn hoá mã.
  // Boolean/object -> '' không khớp trạng thái nào (fail-closed).
  const visibleRows =
    status === 'all'
      ? rows
      : rows.filter((r) => normalizeNumericCode(r?.Yzzt) === status);
  const tabLabel = DOCTOR_ADVICE_TABS.find((t) => t.value === tab)?.label ?? tab;

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Số nhập viện</span>
          <input
            name="zyh"
            value={zyh}
            onChange={(e) => setZyh(e.target.value)}
            placeholder="Ví dụ: 01000"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Số nhập viện"
            data-testid="doctor-advice-zyh"
          />
        </label>
        <AppButton type="submit" disabled={!zyh.trim() || loading}>
          {loading ? 'Đang tải…' : 'Tra cứu'}
        </AppButton>
      </form>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Loại y lệnh">
        {DOCTOR_ADVICE_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => onTab(t.value)}
            data-testid={`doctor-advice-tab-${t.value}`}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              tab === t.value
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
            }`}
          >
            {t.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
          Trạng thái
          <select
            name="yzzt"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            aria-label="Lọc theo trạng thái y lệnh"
            data-testid="doctor-advice-status-filter"
          >
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(YZZT_LABELS).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      )}

      {!error && searched && !loading && visibleRows.length === 0 && (
        <div
          className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600"
          data-testid="doctor-advice-empty"
        >
          {rows.length === 0
            ? // dot-1696: total > 0 mà không dòng đọc được != rỗng thật.
              total > 0
              ? `Hệ thống báo tổng ${total} y lệnh ${tabLabel.toLowerCase()} cho số nhập viện ${searchedZyh} nhưng không có dòng nào đọc được — dữ liệu trả về không đúng định dạng, không phải rỗng thật.`
              : `Không có y lệnh ${tabLabel.toLowerCase()} cho số nhập viện ${searchedZyh} — dữ liệu mẫu rỗng thật, không phải lỗi tải.`
            : `Không có y lệnh nào ở trạng thái đã chọn cho số nhập viện ${searchedZyh}.`}
        </div>
      )}

      {!error && visibleRows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Tên y lệnh</th>
                <th className="px-3 py-2">Liều</th>
                <th className="px-3 py-2">Số lượng</th>
                <th className="px-3 py-2">Đường dùng</th>
                <th className="px-3 py-2">Tần suất</th>
                <th className="px-3 py-2">Bác sĩ kê</th>
                <th className="px-3 py-2">Người thực hiện</th>
                <th className="px-3 py-2">Khoa thực hiện</th>
                <th className="px-3 py-2">Trạng thái</th>
                <th className="px-3 py-2">Bắt đầu</th>
                <th className="px-3 py-2">Dừng</th>
                <th className="px-3 py-2">Duyệt</th>
                <th className="px-3 py-2">Thực hiện</th>
              </tr>
            </thead>
            <tbody>
              {/* dot-1874: ô mã/tên bảng y lệnh gốc chuẩn hoá cùng helper
                  như bản sao 360 dot-1863 — boolean/mảng sai kiểu từ
                  JSON cast không hiện 'Có'/'k, n'; yzztLabel/adviceTime giữ. */}
              {visibleRows.map((r, i) => (
                <tr key={`${r.Xmdm ?? ''}-${i}`} className="border-b border-slate-100 last:border-0" data-testid="doctor-advice-row">
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {cell(normalizeYplxCode(r.Yzmc))}
                    {displayText(normalizeYplxCode(r.YztagName)) !== '—' ? (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-normal text-amber-800">
                        {displayText(normalizeYplxCode(r.YztagName))}
                      </span>
                    ) : null}
                    <span className="block text-xs font-normal text-slate-500">{cell(normalizeYplxCode(r.Yzlb))}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yzjl))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Zycldw))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yfmc))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yzpcmc))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Ysmc))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Zxr))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.DeptName))}</td>
                  <td className="whitespace-nowrap px-3 py-2">{yzztLabel(r.Yzzt, r)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{adviceTime(r.Kssj)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{adviceTime(r.Tzsj)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{adviceTime(r.Shsj)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{adviceTime(r.Zxsj)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {searched && !loading && !error && (
        <p className="text-sm text-slate-600" data-testid="doctor-advice-count">
          {status === 'all'
            ? `${visibleRows.length} / ${total} y lệnh ${tabLabel.toLowerCase()}`
            : `${visibleRows.length} y lệnh ở trạng thái đã chọn (trong ${rows.length} / ${total} dòng đã tải)`}{' '}
          cho số nhập viện {searchedZyh}.
        </p>
      )}

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Giới hạn dữ liệu thật</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>4 y lệnh dài hạn mẫu đều đã ở trạng thái Dừng.</li>
          <li>Tạm thời Hôm nay Đã thực hiện hiện đang rỗng thật trên dữ liệu mẫu (= 0 dòng; 4 y lệnh mẫu đều từ 10/2024).</li>
          <li>Y lệnh xét nghiệm / kiểm tra (yzlx 6/7) bị hệ thống gốc lọc bỏ cứng — không hiện ở trang này.</li>
          <li>Tên thuốc / chỉ định giữ nguyên văn tiếng Trung (chưa dịch).</li>
          <li>Trang chỉ đọc — không có nút kê / sửa / dừng y lệnh.</li>
        </ul>
      </div>
    </div>
  );
}
