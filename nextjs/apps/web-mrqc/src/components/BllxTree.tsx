'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useState } from 'react';
import { AppButton, ErrorState, LoadingState } from '@his-next/ui-web';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';
import { buildBllxTree } from '@/lib/bllx-tree';

/**
 * Cây loại bệnh án → mẫu con (dot-83 #86a).
 * Tải 1 lần từ BFF `/api/qc/cay-loai-mau` (6 loại + 14 mẫu thật qua 8016),
 * ghép cây client-side bằng mã loại `Bllx` (lib/bllx-tree.ts). Chỉ đọc:
 * bấm loại → chi tiết loại; bấm mẫu → chi tiết mẫu (dữ liệu đã tải, không
 * gọi thêm endpoint). Tên loại/mẫu tiếng Việt không dấu giữ nguyên;
 * `Mblj` là đường dẫn template gốc (còn tiếng Trung) — hiện nguyên văn.
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 */

interface TreeResponse {
  ok: boolean;
  data?: { types: BllxRecord[]; templates: BlmbRecord[] };
  error?: string;
}

function fmt(v: unknown): string {
  return v === null || v === undefined || v === '' ? '—' : String(v);
}

export function BllxTree() {
  const [types, setTypes] = useState<BllxRecord[] | null>(null);
  const [templates, setTemplates] = useState<BlmbRecord[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedType, setSelectedType] = useState<BllxRecord | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<BlmbRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/qc/cay-loai-mau');
        const json = (await res.json()) as TreeResponse;
        if (!res.ok || !json.ok || !json.data) throw new Error(json.error ?? `Tải dữ liệu thất bại (HTTP ${res.status})`);
        if (cancelled) return;
        setTypes(json.data.types);
        setTemplates(json.data.templates);
      } catch (e) {
        if (!cancelled) {
          setTypes(null);
          setTemplates(null);
          setError(friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tree = useMemo(
    () => (types && templates ? buildBllxTree(types, templates) : null),
    [types, templates],
  );

  const q = query.trim().toLowerCase();
  const visibleNodes = useMemo(() => {
    if (!tree) return [];
    if (q === '') return tree.nodes;
    return tree.nodes
      .map((n) => ({
        ...n,
        templates: n.templates.filter(
          (t) => fmt(t.Mbmc).toLowerCase().includes(q) || fmt(t.Mbbm).toLowerCase().includes(q),
        ),
      }))
      .filter((n) => n.templates.length > 0);
  }, [tree, q]);

  const totalTemplates = tree?.counts.templates ?? 0;
  const shownTemplates = visibleNodes.reduce((s, n) => s + n.templates.length, 0);
  const allExpanded = visibleNodes.length > 0 && visibleNodes.every((n) => expanded[n.type.Id ?? ''] || q !== '');

  function toggleAll() {
    if (!tree) return;
    const next: Record<string, boolean> = {};
    if (!allExpanded) {
      for (const n of tree.nodes) next[n.type.Id ?? ''] = true;
    }
    setExpanded(next);
  }

  if (loading) return <LoadingState label="Đang tải cây loại mẫu bệnh án thật từ WebAPI.Manage..." />;
  if (error || !tree)
    return (
      <ErrorState
        title="Không tải được cây loại mẫu bệnh án"
        description={error ?? 'Không tải được dữ liệu'}
        onRetry={() => window.location.reload()}
      />
    );

  const selected = selectedTemplate
    ? { title: 'Chi tiết mẫu bệnh án', rows: [
        ['Tên mẫu', fmt(selectedTemplate.Mbmc)],
        ['Mã mẫu (Mbbm)', fmt(selectedTemplate.Mbbm)],
        ['Loại bệnh án', fmt(selectedTemplate.Bllxmc)],
        ['Mã loại (Bllx)', fmt(selectedTemplate.Bllx)],
        ['Id loại (BllxId)', fmt(selectedTemplate.BllxId)],
        ['Đường dẫn mẫu (Mblj)', fmt(selectedTemplate.Mblj)],
        ['Id', fmt(selectedTemplate.Id)],
        ['Tổ chức', fmt(selectedTemplate.OrganizeId)],
      ] as [string, string][] }
    : selectedType
      ? { title: 'Chi tiết loại bệnh án', rows: [
          ['Tên loại', fmt(selectedType.Bllxmc)],
          ['Mã loại (Bllx)', fmt(selectedType.Bllx)],
          ['Là gốc (IsRoot)', fmt(selectedType.IsRoot) === '1' ? 'Gốc' : fmt(selectedType.IsRoot)],
          ['Loại cha (ParentId)', fmt(selectedType.ParentId)],
          ['Id', fmt(selectedType.Id)],
          ['Tổ chức', fmt(selectedType.OrganizeId)],
        ] as [string, string][] }
      : null;

  return (
    <div className="mt-4" data-testid="bllx-tree">
      <div className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm mẫu bệnh án (tên hoặc mã mẫu)
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="vd. 00338 hoặc Nhap vien…"
            aria-label="Tìm mẫu bệnh án (tên hoặc mã mẫu)"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton variant="secondary" onClick={toggleAll}>
            {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
          </AppButton>
        </div>
      </div>

      <p className="mb-2 mt-4 text-sm text-slate-600" data-testid="bllx-tree-count">
        {`Tìm thấy ${tree.counts.types} loại bệnh án, ${totalTemplates} mẫu bệnh án thật.`}
        {q !== '' ? ` Khớp tìm kiếm: ${shownTemplates} mẫu trong ${visibleNodes.length} loại.` : ''}
      </p>

      {visibleNodes.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">
          Không tìm thấy mẫu bệnh án nào với điều kiện trên.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visibleNodes.map((node) => {
            const id = node.type.Id ?? '';
            const isOpen = q !== '' || Boolean(expanded[id]);
            return (
              <li
                key={id}
                className="rounded-md border border-slate-200 bg-white"
                data-testid="bllx-tree-node"
              >
                <div className="flex flex-wrap items-center gap-2 p-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} loại ${fmt(node.type.Bllxmc)}`}
                    onClick={() => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 text-base font-bold text-slate-800 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
                  >
                    {isOpen ? '−' : '+'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedType(node.type);
                      setSelectedTemplate(null);
                    }}
                    className="min-h-[44px] text-left text-base font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {fmt(node.type.Bllxmc)}
                  </button>
                  <span className="text-sm text-slate-600">
                    Mã loại {fmt(node.type.Bllx)} · {node.templates.length} mẫu
                  </span>
                </div>
                {isOpen ? (
                  <ul className="border-t border-slate-100 pb-2 pl-6 pr-3 pt-2">
                    {node.templates.length === 0 ? (
                      <li className="py-1 text-sm text-slate-600">Loại này chưa có mẫu bệnh án nào.</li>
                    ) : (
                      node.templates.map((tpl) => (
                        <li key={tpl.Id ?? `${tpl.Mbbm}`} className="py-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTemplate(tpl);
                              setSelectedType(null);
                            }}
                            className="min-h-[44px] text-left text-sm text-slate-800 underline decoration-slate-300 underline-offset-2 outline-none focus:ring-2 focus:ring-teal-600"
                          >
                            ↳ {fmt(tpl.Mbmc)} ({fmt(tpl.Mbbm)})
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {tree.unmatched.length > 0 ? (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          {`Có ${tree.unmatched.length} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`}
        </p>
      ) : null}

      {selected ? (
        <section
          aria-label={selected.title}
          data-testid="bllx-tree-detail"
          className="mt-4 rounded-md border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{selected.title}</h2>
            <AppButton
              variant="secondary"
              onClick={() => {
                setSelectedType(null);
                setSelectedTemplate(null);
              }}
            >
              Đóng
            </AppButton>
          </div>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {selected.rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                <dd className="break-words text-sm text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
