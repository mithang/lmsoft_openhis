'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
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

export function HangMucTypes() {
  const [data, setData] = useState<{ types: BllxRecord[]; templates: BlmbRecord[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // dot-1629: thử lại tại chỗ, body rỗng/data sai shape là lỗi kèm HTTP.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/qc/cay-loai-mau');
      const json = (await res.json().catch(() => null)) as TreeResponse | null;
      const data = json?.data;
      const types = objectRows<BllxRecord>(data?.types); // dot-2145
      const templates = objectRows<BlmbRecord>(data?.templates);
      if (!res.ok || json?.ok !== true || types === null || templates === null)
        throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Tải dữ liệu thất bại (HTTP ${res.status})`);
      if (seq !== seqRef.current) return;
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

  if (loading) return <LoadingState label="Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…" />;
  if (error || !summary)
    return (
      <ErrorState
        title="Không tải được cây loại mẫu bệnh án"
        description={typeof error === 'string' && error.trim() ? error.trim() : 'Không tải được dữ liệu'}
        onRetry={() => void load()}
      />
    );

  return (
    <section aria-label="Cây loại mẫu bệnh án" className="mt-4 min-w-0 max-w-full" data-testid="hang-muc-types">
      <p className="mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600" data-testid="hang-muc-count">
        {`Có ${summary.totalTypes} loại bệnh án, ${summary.totalTemplates} mẫu bệnh án thật. `}
        <Link prefetch={false} href="/cay-loai-mau-benh-an" className="inline-flex min-h-[44px] items-center min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-sm font-medium text-[#003087] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
          Xem cây loại mẫu bệnh án đầy đủ
        </Link>
      </p>
      {/* MRQC r41 S2: khung rỗng/chưa ghép + danh sách co/bẻ chuỗi như dòng đếm. */}
      {summary.types.length === 0 ? (
        <p className="min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">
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
              className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-3"
            >
              <span className="min-w-0 break-words [overflow-wrap:anywhere] text-base font-semibold text-slate-900">{t.name.trim() ? t.name : (<><span aria-hidden="true">—</span><span className="sr-only">Không có dữ liệu</span></>)}</span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
                Mã loại {t.code.trim() ? t.code : (<><span aria-hidden="true">—</span><span className="sr-only">Không có dữ liệu</span></>)} · {t.templateCount} mẫu
              </span>
            </li>
          ))}
        </ul>
      )}
      {summary.unmatchedTemplates > 0 ? (
        <p className="mt-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          {`Có ${summary.unmatchedTemplates} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`}
        </p>
      ) : null}
    </section>
  );
}
