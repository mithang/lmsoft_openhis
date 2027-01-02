'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ContentLink } from '@/components/ContentLink';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';
import { summarizeHangMucTypes } from '@/lib/hang-muc';
import { objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';

/**
 * Cây loại mẫu bệnh án tóm tắt cho /hang-muc (dot-129 #142).
 * Tải từ BFF sẵn có `/api/qc/cay-loai-mau` (6 loại + 14 mẫu thật qua
 * WebAPI.Manage 8016 app-token, dot-83/research-17 probe PASS) — không
 * endpoint mới. Chỉ đọc; cây đầy đủ + chi tiết mẫu ở /cay-loai-mau-benh-an.
 * Đủ loading / empty / error / success. Tên loại giữ nguyên văn API.
 */
interface TreeResponse {
  ok?: boolean;
  data?: { types: BllxRecord[]; templates: BlmbRecord[] };
  error?: string;
}

// MRQC r64 S2: họ nameLabel vòng 57–62 — gạch trần "—"/"-" là
// placeholder chưa có tên/mã, lùi về fallback có dấu như rỗng;
// chữ thật hiện đã trim (r47 mới trim + fallback khi rỗng).
// MRQC r77 S2: nhận unknown như BllxTree cùng endpoint —
// error/tên/mã sai kiểu trước đây TypeError (nuốt mất HTTP ở
// error, crash lúc render ở tên/mã); số hữu hạn hiện nguyên
// như fmt() BllxTree, sai kiểu còn lại lùi fallback có dấu.
function nameLabel(v: unknown, fallback: string): string {
  const text =
    typeof v === 'string'
      ? v.trim()
      : typeof v === 'number' && Number.isFinite(v)
        ? String(v)
        : '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

export function HangMucTypes() {
  const [data, setData] = useState<{ types: BllxRecord[]; templates: BlmbRecord[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // MRQC r85 S3: nút Thử lại còn mounted suốt lúc thử lại như
  // các màn đã chuẩn hóa (StaffByDuty vòng 26) — ref nút để
  // thử lại thành công chuyển focus sang vùng status dòng đếm.
  const statusRef = useRef<HTMLParagraphElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);

  // dot-1629: thử lại tại chỗ, body rỗng/data sai shape là lỗi kèm HTTP.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    // MRQC r85 S3: không xóa lỗi lúc bắt đầu thử lại — khối lỗi
    // kèm nút Thử lại đang focus phải còn mounted suốt lúc tải
    // để nút mang trạng thái bận/khóa/mô tả lý do; chỉ xóa lỗi
    // khi tải thành công, lỗi lại thì cập nhật chữ tại chỗ.
    try {
      const res = await fetch('/api/qc/cay-loai-mau');
      const json = (await res.json().catch(() => null)) as TreeResponse | null;
      const data = json?.data;
      const types = objectRows<BllxRecord>(data?.types); // dot-2145
      const templates = objectRows<BlmbRecord>(data?.templates);
      if (!res.ok || json?.ok !== true || types === null || templates === null)
        throw new Error(nameLabel(json?.error, `Tải dữ liệu thất bại (HTTP ${res.status})`));
      if (seq !== seqRef.current) return;
      // MRQC r85 S3: thử lại thành công thì nút Thử lại tháo
      // theo khối lỗi — focus đang ở nút thì chuyển sang vùng
      // status dòng đếm, không rơi body; đã Tab đi nơi khác
      // trong lúc chờ thì không cướp focus.
      if (document.activeElement === retryRef.current)
        requestAnimationFrame(() => statusRef.current?.focus());
      setError(null);
      setData({ types, templates });
    } catch (e) {
      if (seq !== seqRef.current) return;
      setData(null);
      setError(friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án'));
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
  }, [load]);

  const summary = useMemo(
    () => (data ? summarizeHangMucTypes(data.types, data.templates) : null),
    [data],
  );

  // MRQC r50 S3: một cây render duy nhất — vùng status/alert LUÔN
  // mounted (trống sr-only), chữ điền vào vùng đã hiện diện nên
  // trình đọc màn hình được thông báo; trước đây trả sớm 3 cây
  // LoadingState/ErrorState/nội dung, vùng sống chèn kèm chữ.
  // MRQC r85 S3: lỗi không bị xóa lúc thử lại nên khối lỗi +
  // nút Thử lại còn mounted suốt lúc tải, focus ở lại nút
  // (không chuyển tạm sang status như vòng 50); nút bận mang
  // aria-disabled/aria-busy và aria-describedby tới vùng
  // status sẵn có (sr-only lúc thử lại, câu đang thử lại nói
  // lý do khóa), rảnh thì bỏ describedby. Lỗi lại focus ở
  // nguyên nút, alert cập nhật chữ tại chỗ; tải lần đầu
  // không cướp focus và không hiện khối lỗi.
  const retry = () => {
    // aria-disabled không tự khóa bấm/Enter như disabled thật
    // (disabled thật làm mất focus) nên chặn tại đây.
    if (!loading) void load();
  };
  const showError = error !== null || (!loading && !summary);
  const statusText = loading
    ? error !== null
      ? 'Đang thử lại tải cây loại mẫu bệnh án, vui lòng chờ…'
      : 'Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…'
    : error || !summary
      ? ''
      : `Có ${summary.totalTypes} loại bệnh án, ${summary.totalTemplates} mẫu bệnh án thật.` +
        (summary.types.length === 0 ? ' Chưa có loại bệnh án nào trong dữ liệu trả về.' : '') +
        (summary.unmatchedTemplates > 0
          ? ` Có ${summary.unmatchedTemplates} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`
          : '');

  return (
    <section aria-label="Cây loại mẫu bệnh án" aria-busy={loading || undefined} className="mt-4 min-w-0 max-w-full" data-testid="hang-muc-types">
      {/* MRQC r85 S3: id làm đích aria-describedby lý do khóa
          của nút Thử lại lúc đang thử lại; vùng status này
          luôn mounted, sr-only lúc thử lại (khối lỗi + nút bận
          đã nhìn thấy), khối chờ nhìn thấy chỉ ở tải lần đầu. */}
      <p
        ref={statusRef}
        id="mrqc-hang-muc-types-retry-status"
        tabIndex={-1}
        role="status"
        data-testid="hang-muc-count"
        className={
          loading && error === null
            ? 'flex min-h-[160px] flex-col items-center justify-center gap-2 py-8 text-center text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
            : summary && !error && !loading
              ? 'mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
              : 'sr-only'
        }
      >
        {loading && error === null ? (
          <span aria-hidden="true" className="text-2xl">⏳</span>
        ) : null}
        {statusText}
      </p>
      <div
        role="alert"
        className={
          showError
            ? 'flex min-h-[160px] min-w-0 max-w-full flex-col items-center justify-center gap-2 py-8 text-center'
            : 'sr-only'
        }
      >
        {showError ? (
          <>
            <span aria-hidden="true" className="text-2xl">⚠️</span>
            <p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800">
              Không tải được cây loại mẫu bệnh án
            </p>
            <p className="max-w-md min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
              {nameLabel(error ?? '', 'Không tải được dữ liệu')}
            </p>
            {/* MRQC r85 S3: khi bận chữ hiện + tên truy cập đổi
                sang "Đang xử lý… thử lại …" (Label-in-Name),
                khóa bằng aria-disabled/aria-busy + describedby
                lý do, không disabled thật để focus ở lại nút. */}
            <button
              type="button"
              ref={retryRef}
              onClick={retry}
              aria-label={loading ? 'Đang xử lý… thử lại tải cây loại mẫu bệnh án' : 'Thử lại tải cây loại mẫu bệnh án'}
              aria-disabled={loading || undefined}
              aria-busy={loading || undefined}
              aria-describedby={loading ? 'mrqc-hang-muc-types-retry-status' : undefined}
              className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            >
              {loading ? 'Đang xử lý…' : 'Thử lại'}
            </button>
          </>
        ) : null}
      </div>
      {summary && !loading && !error ? (
        <>
          <p className="mb-2 min-w-0 max-w-full">
            <ContentLink href="/cay-loai-mau-benh-an" className="inline-flex min-h-[44px] items-center min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-sm font-medium text-[#003087] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
              Xem cây loại mẫu bệnh án đầy đủ
            </ContentLink>
          </p>
          {/* MRQC r41 S2: khung rỗng/chưa ghép + danh sách co/bẻ chuỗi như dòng đếm.
              MRQC r50 S3: hai khung bỏ role="status" gắn kèm nội dung — câu
              rỗng/chưa ghép đã gộp vào vùng status luôn mounted ở trên. */}
          {summary.types.length === 0 ? (
            <p className="min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">
              Chưa có loại bệnh án nào trong dữ liệu trả về.
            </p>
          ) : (
            <ul className="flex min-w-0 max-w-full flex-col gap-2">
              {summary.types.map((t, i) => (
                <li
                  // dot-1940: id/code nguyên văn (nullableStr) — id trắng
                  // truthy chặn fallback code, hai loại trùng id/mã sau
                  // trim (node rỗng dot-1928 vẫn hiện) trùng khóa React;
                  // khóa mã trim + chỉ số, không giấu dòng nào.
                  key={uniqueRowKey(trimmedCode(t.id) || trimmedCode(t.code), i)}
                  data-testid="hang-muc-type-node"
                  className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-3"
                >
                  <span className="min-w-0 break-words [overflow-wrap:anywhere] text-base font-semibold text-slate-900">{nameLabel(t.name, '(không rõ tên loại bệnh án)')}</span>
                  <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
                    Mã loại {nameLabel(t.code, '(không rõ mã loại)')} · {t.templateCount} mẫu
                  </span>
                </li>
              ))}
            </ul>
          )}
          {summary.unmatchedTemplates > 0 ? (
            <p className="mt-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {`Có ${summary.unmatchedTemplates} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
