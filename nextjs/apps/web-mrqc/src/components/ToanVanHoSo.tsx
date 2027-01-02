'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { isEmptyRecordHtml, XEM_TRUOC_FULL_BFF } from '@/lib/ho-so-xem-truoc';
import { containsSampleDataMarker, SAMPLE_DATA_LABEL } from './toan-van-sample-data';

/**
 * Toàn văn một văn bản hồ sơ (MedicalCenter/PreView gốc, vòng 18 S5):
 * gốc nạp file văn bản vào DCSoft.Writer rồi xem trước khi in; bản
 * Next.js đọc cùng văn bản qua BFF /api/qc/toan-van-ho-so (EMR.API
 * GetRecordContent) và hiển thị chỉ-đọc trên nền trắng, tiêu đề xanh
 * biển mẫu 3. HTML đã làm sạch phía server (BFF) trước khi tới đây.
 * Đủ trạng thái: đang tải / lỗi (thử lại) / văn bản rỗng / có nội dung.
 */

interface FullRecord {
  html: string;
  meta: {
    blmc: string | null;
    zyh: string | null;
    bllx: string | null;
    ysxm: string | null;
    blrq: string | null;
  };
}

// MRQC r66 S2: họ nameLabel vòng 64/65 — gạch trần "—"/"-" (kể
// cả đệm khoảng trắng, cột char hệ gốc) là placeholder chưa có
// dữ liệu, không phải tên/mã thật: trim đệm, rỗng/gạch trần
// thành fallback tiếng Việt có dấu, chữ/mã lạ thật giữ nguyên
// đã trim.
function nameLabel(v: unknown, fallback: string): string {
  // MRQC r75 S2: sai kiểu thành fallback; error máy chủ gạch
  // trần/đệm qua đây thay toán tử hoặc cũ hiện nguyên gạch.
  const text = typeof v === 'string' ? v.trim() : '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

// MRQC r21 S3: meta trống hiện gạch cho mắt, chữ cho trình đọc
// màn hình (cùng mẫu ManageBrowse/BllxTree), không đọc "gạch ngang".
// MRQC r63 S2: meta thật đệm khoảng trắng (cột char) hiện nguyên
// đệm — trim trước khi hiện, rỗng giữ nguyên gạch + chữ sr-only.
// MRQC r66 S2: meta gạch trần "-"/"—" cũng là trống — giữ gạch
// cho mắt + chữ sr-only như ô rỗng, không hiện gạch trần trơ.
function metaValue(v: string) {
  const text = nameLabel(v, '');
  return text ? (
    text
  ) : (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Không có dữ liệu</span>
    </>
  );
}

export function ToanVanHoSo({ blid, bllx, zyh }: { blid: string; bllx: string; zyh: string }) {
  const [data, setData] = useState<FullRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  // MRQC r28 S3: khóa tải trùng theo khóa tham số (đổi hồ sơ giữa
  // lúc tải vẫn tải được vì khóa khác) + đích focus khi khối lỗi/
  // vùng nội dung tháo khỏi DOM. MRQC r65 S3: nút Thử lại tự dựng
  // tại đây (không còn ErrorState dùng chung) nên có aria-disabled/
  // aria-busy khi bận như họ nút Thử lại vòng 53–62.
  const loadingRef = useRef<string | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    const loadKey = `${blid}|${bllx}|${zyh}`;
    if (loadingRef.current === loadKey) return;
    loadingRef.current = loadKey;
    const seq = ++seqRef.current;
    // MRQC r28 S3: ghi vị trí focus trước khi render lại tháo khối
    // đang chứa focus (khối lỗi khi thử lại, vùng nội dung khi đổi
    // tham số) để chuyển focus có đích thay vì rơi về body.
    const focusAtLoadStart = errorRef.current?.contains(document.activeElement)
      ? ('error' as const)
      : contentRef.current?.contains(document.activeElement)
        ? ('content' as const)
        : null;
    // MRQC r28 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    // MRQC r60 S3: focus ở vùng nội dung thì nhánh loading tháo
    // vùng đó ngay khi bắt đầu tải — chuyển focus tới section
    // ngay, không để rơi về body suốt lúc chờ fetch xong mới
    // chuyển (vòng 28); focus ở nút Thử lại không bị đụng.
    if (focusAtLoadStart === 'content') requestAnimationFrame(() => sectionRef.current?.focus());
    try {
      const sp = new URLSearchParams({ blid, bllx, zyh });
      const res = await fetch(`${XEM_TRUOC_FULL_BFF}?${sp.toString()}`, {
        headers: { accept: 'application/json' },
      });
      const body = (await res.json().catch(() => null)) as
        | { ok: boolean; data?: FullRecord; error?: string }
        | null;
      if (seq !== seqRef.current) return;
      if (!res.ok || !body?.ok || !body.data) {
        throw new Error(nameLabel(body?.error, 'Không tải được toàn văn hồ sơ'));
      }
      setData(body.data);
      setError(null);
      // MRQC r28 S3: thành công thì khối lỗi/vùng nội dung cũ biến
      // mất — focus từng ở đó thì chuyển tới section (tên từ h2)
      // thay vì rơi về body; tải thường không chuyển focus.
      if (focusAtLoadStart) requestAnimationFrame(() => sectionRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setData(null);
      setError(friendlyErrorMessage(e, 'Không tải được toàn văn hồ sơ'));
      // MRQC r28 S3: lỗi khi focus từng ở vùng nội dung (đã tháo
      // khỏi DOM lúc bắt đầu tải) thì chuyển tới khối lỗi; focus
      // ở nút Thử lại thì khối lỗi còn mounted nên giữ nguyên.
      if (focusAtLoadStart === 'content') requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      if (seq === seqRef.current) { loadingRef.current = null; setLoading(false); }
    }
  }, [blid, bllx, zyh]);

  useEffect(() => {
    void load();
  }, [load]);

  // MRQC r30 S3 (residual vòng 28): chưa có toàn văn (đang tải/
  // lỗi/chưa tải xong) thì nút In hồ sơ khóa bằng aria-disabled
  // + chặn handler — không in trang chưa có toàn văn hay toàn
  // văn cũ khi đang tải hồ sơ khác, focus không rơi về body.
  const printUnavailable = loading || Boolean(error) || !data;

  // Vòng 22 S2: nội dung/meta/tham số chứa dấu ZZFAKE là dữ liệu mẫu
  // seed — gắn nhãn rõ ràng ngay dưới tiêu đề (trước meta + nội dung,
  // in cùng hồ sơ), không trình bày như hồ sơ bệnh nhân thật.
  const isSampleData = containsSampleDataMarker(
    blid,
    bllx,
    zyh,
    data?.html,
    data?.meta.blmc,
    data?.meta.zyh,
    data?.meta.bllx,
    data?.meta.ysxm,
    data?.meta.blrq,
  );

  // MRQC r63 S2: blmc toàn khoảng trắng vẫn truthy nên tiêu đề +
  // aria-label nút In từng dính hậu tố trắng, blmc đệm hiện nguyên
  // đệm — trim một lần, rỗng thì bỏ hậu tố như chưa có tên văn bản.
  // MRQC r66 S2: blmc gạch trần "-"/"—" cũng là chưa có tên, bỏ
  // hậu tố gạch ở tiêu đề + aria-label nút In.
  const recordName = nameLabel(data?.meta.blmc, '');

  return (
    <section
      ref={sectionRef}
      aria-busy={loading || undefined}
      id="toan-van"
      // MRQC r21 S3: landmark lấy tên từ h2 (kèm tên văn bản);
      // tabIndex -1 để đích hash #toan-van nhận focus khi bấm
      // "Xem toàn văn hồ sơ", không rà lại từ đầu trang.
      aria-labelledby="toan-van-heading"
      tabIndex={-1}
      className="mt-6 rounded-md border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h2 id="toan-van-heading" className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-[#003087]">          Toàn văn hồ sơ{recordName ? `: ${recordName}` : ''}
        </h2>
        {/* MRQC r59 S3: gợi ý sr-only luôn mounted nói lý do nút
            In đang khóa theo đúng trạng thái — aria-disabled
            trơ không cho trình đọc màn hình biết vì sao bấm
            không phản hồi (mẫu gợi ý describedby BllxTree). */}
        <span id="mrqc-toan-van-print-hint" className="sr-only">
          {loading
            ? 'Chưa in được vì đang tải toàn văn hồ sơ.'
            : error
              ? 'Chưa in được vì chưa tải được toàn văn hồ sơ; bấm Thử lại ở khối lỗi bên dưới.'
              : !data
                ? 'Chưa in được vì chưa có toàn văn hồ sơ để in.'
                : ''}
        </span>
        <button
          type="button"
          aria-disabled={printUnavailable || undefined}
          aria-describedby={printUnavailable ? 'mrqc-toan-van-print-hint' : undefined}
          className={`inline-flex shrink-0 min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-[#003087] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] print:hidden max-w-full${printUnavailable ? ' cursor-not-allowed opacity-50' : ''}`}
          aria-label={`In hồ sơ — toàn văn${recordName ? ` ${recordName}` : ''}`}
          onClick={() => { if (!printUnavailable) window.print(); }}
        >
          In hồ sơ
        </button>
      </div>
      {isSampleData ? (
        <p
          role="note"
          className="mx-4 mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-l-4 border-[#003087] bg-white px-4 py-3 text-sm font-medium text-slate-900"
        >
          {SAMPLE_DATA_LABEL}
        </p>
      ) : null}
      {/* Vòng 21 S2: ô meta min-w-0 + dd bẻ chuỗi liền, giá trị dài
          không khoảng trắng không tràn ngang mobile.
          MRQC r41 S2: meta toàn khoảng trắng lùi về tham số
          zyh/bllx của URL thay vì hiện gạch.
          MRQC r66 S2: meta gạch trần cũng là placeholder, không
          chặn tham số zyh/bllx thật của URL. */}
      {data ? (
        <dl className="grid gap-2 border-b border-slate-100 px-4 py-3 text-sm md:grid-cols-4">
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Số nhập viện</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(nameLabel(data.meta.zyh, '') || zyh)}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Mã loại mẫu</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(nameLabel(data.meta.bllx, '') || bllx)}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Người lập</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.ysxm || '')}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Ngày lập</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.blrq || '')}</dd>          </div>
        </dl>
      ) : null}
      <div className="px-4 py-4">
        {/* MRQC r47 S3: vùng status văn bản rỗng luôn mounted,
            trống sr-only — trước đây là nhánh điều kiện mount
            kèm chữ khi tải xong nên không thông báo tin cậy;
            chỉ hiện chữ khi không lỗi/không đang tải và toàn
            văn thật sự rỗng, giữ thứ tự ưu tiên lỗi > tải > rỗng
            như nhánh cũ. */}
        <p className={!error && !loading && data && isEmptyRecordHtml(data.html) ? 'text-sm text-slate-600' : 'sr-only'} role="status">
          {!error && !loading && data && isEmptyRecordHtml(data.html) ? 'Văn bản hồ sơ này không có nội dung hiển thị được. Nếu cần kiểm tra bản gốc, vui lòng liên hệ quản trị hệ thống.' : ''}
        </p>
        {/* MRQC r65 S3: một cây render duy nhất như BllxTree vòng
            61 — vùng alert + status đang tải LUÔN mounted trống
            sr-only, chữ điền vào vùng đã hiện diện nên được thông
            báo tin cậy; trước đây ErrorState/LoadingState dùng
            chung mount role="alert"/"status" kèm chữ và nút Thử
            lại tên chung trơ, không trạng thái bận. Nút Thử lại
            nằm ngoài vùng alert, chỉ hiện khi có lỗi và còn
            mounted suốt lúc thử lại (vòng 28: không xóa lỗi lúc
            bắt đầu tải); khi bận đổi chữ hiện + tên truy cập sang
            "Đang xử lý…" (Label-in-Name) kèm aria-disabled/
            aria-busy, aria-describedby trỏ vùng alert luôn
            mounted. Kiểu dáng giữ nguyên lớp ErrorState/
            LoadingState cũ. */}
        <div ref={errorRef} tabIndex={-1}
          className={
            error
              ? 'flex min-h-[160px] min-w-0 max-w-full flex-col items-center justify-center gap-2 py-8 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
              : 'sr-only'
          }
        >
          {error ? (
            <span aria-hidden="true" className="text-2xl">⚠️</span>
          ) : null}
          <span id="mrqc-toan-van-error" role="alert" className="min-w-0 max-w-full">
            <span className="block min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800">
              {error ? 'Không tải được toàn văn hồ sơ' : ''}
            </span>
            <span className="block max-w-md min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
              {error ?? ''}
            </span>
          </span>
          {error ? (
            <button
              type="button"
              aria-label={loading ? 'Đang xử lý… thử lại tải toàn văn hồ sơ' : 'Thử lại tải toàn văn hồ sơ'}
              aria-disabled={loading || undefined}
              aria-busy={loading || undefined}
              aria-describedby="mrqc-toan-van-error"
              className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
              onClick={() => { if (!loading) void load(); }}
            >
              {loading ? 'Đang xử lý…' : 'Thử lại'}
            </button>
          ) : null}
        </div>
        <p
          role="status"
          className={
            loading && !error
              ? 'flex min-h-[160px] min-w-0 max-w-full flex-col items-center justify-center gap-2 py-8 text-center text-sm text-slate-600'
              : loading
                ? 'pb-4 text-center text-sm text-slate-600'
                : 'sr-only'
          }
        >
          {loading && !error ? (
            <span aria-hidden="true" className="text-2xl">⏳</span>
          ) : null}
          {loading ? (error ? 'Đang tải lại toàn văn hồ sơ…' : 'Đang tải toàn văn hồ sơ…') : ''}
        </p>
        {!error && !loading && data && !isEmptyRecordHtml(data.html) ? (
          <div
            ref={contentRef}
            // MRQC r21 S3: vùng cuộn ngang (bảng văn bản rộng) phải
            // tới được bằng bàn phím để cuộn và có tên vùng.
            role="region"
            aria-label="Nội dung toàn văn hồ sơ"
            tabIndex={0}
            className="max-w-none overflow-x-auto [overflow-wrap:anywhere] [&_img]:max-w-full [&_img]:h-auto [&_pre]:whitespace-pre-wrap [&_pre]:break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] text-sm leading-relaxed text-slate-900 [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-1"
            // HTML đã làm sạch phía server trong BFF (sanitizeRecordHtml).
            dangerouslySetInnerHTML={{ __html: data.html }}
          />
        ) : null}
      </div>
    </section>
  );
}
