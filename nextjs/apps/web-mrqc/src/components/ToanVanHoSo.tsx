'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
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

// MRQC r21 S3: meta trống hiện gạch cho mắt, chữ cho trình đọc
// màn hình (cùng mẫu ManageBrowse/BllxTree), không đọc "gạch ngang".
function metaValue(v: string) {
  return v.trim() ? (
    v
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

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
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
        throw new Error(body?.error || 'Không tải được toàn văn hồ sơ');
      }
      setData(body.data);
    } catch (e) {
      if (seq !== seqRef.current) return;
      setData(null);
      setError(friendlyErrorMessage(e, 'Không tải được toàn văn hồ sơ'));
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [blid, bllx, zyh]);

  useEffect(() => {
    void load();
  }, [load]);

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

  return (
    <section
      id="toan-van"
      // MRQC r21 S3: landmark lấy tên từ h2 (kèm tên văn bản);
      // tabIndex -1 để đích hash #toan-van nhận focus khi bấm
      // "Xem toàn văn hồ sơ", không rà lại từ đầu trang.
      aria-labelledby="toan-van-heading"
      tabIndex={-1}
      className="mt-6 rounded-md border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h2 id="toan-van-heading" className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-[#003087]">          Toàn văn hồ sơ{data?.meta.blmc ? `: ${data.meta.blmc}` : ''}
        </h2>
        <button
          type="button"
          className="inline-flex shrink-0 min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-[#003087] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] print:hidden"
          aria-label={`In hồ sơ — toàn văn${data?.meta.blmc ? ` ${data.meta.blmc}` : ''}`}          onClick={() => window.print()}
        >
          In hồ sơ
        </button>
      </div>
      {isSampleData ? (
        <p
          role="note"
          className="mx-4 mt-4 rounded-md border border-l-4 border-[#003087] bg-white px-4 py-3 text-sm font-medium text-slate-900"
        >
          {SAMPLE_DATA_LABEL}
        </p>
      ) : null}
      {/* Vòng 21 S2: ô meta min-w-0 + dd bẻ chuỗi liền, giá trị dài
          không khoảng trắng không tràn ngang mobile. */}
      {data ? (
        <dl className="grid gap-2 border-b border-slate-100 px-4 py-3 text-sm md:grid-cols-4">
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Số nhập viện</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.zyh || zyh)}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Mã loại mẫu</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.bllx || bllx)}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Người lập</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.ysxm || '')}</dd>          </div>
          <div className="min-w-0">
            <dt className="font-semibold uppercase tracking-wide text-slate-500">Ngày lập</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-slate-800">{metaValue(data.meta.blrq || '')}</dd>          </div>
        </dl>
      ) : null}
      <div className="px-4 py-4">
        {loading ? (
          <LoadingState label="Đang tải toàn văn hồ sơ…" />
        ) : error ? (
          <ErrorState
            title="Không tải được toàn văn hồ sơ"
            description={error}
            onRetry={() => void load()}
          />
        ) : data && isEmptyRecordHtml(data.html) ? (
          <p className="text-sm text-slate-600" role="status">
            Văn bản hồ sơ này không có nội dung hiển thị được. Nếu cần kiểm tra bản gốc, vui lòng
            liên hệ quản trị hệ thống.
          </p>
        ) : data ? (
          <div
            // MRQC r21 S3: vùng cuộn ngang (bảng văn bản rộng) phải
            // tới được bằng bàn phím để cuộn và có tên vùng.
            role="region"
            aria-label="Nội dung toàn văn hồ sơ"
            tabIndex={0}
            className="max-w-none overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] text-sm leading-relaxed text-slate-900 [&_table]:border-collapse [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-1"
            // HTML đã làm sạch phía server trong BFF (sanitizeRecordHtml).
            dangerouslySetInnerHTML={{ __html: data.html }}
          />
        ) : null}
      </div>
    </section>
  );
}
