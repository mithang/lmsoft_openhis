'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Dữ liệu khởi tạo phía máy khách — dot-3355 (mục 13 ma trận
 * review100 web-base-web, trước đây BLOCKED-NO-API).
 * Nguồn gốc: ClientsDataController.GetClientsDataJson (Base Web)
 * trả { dataItems, topOrganize } cho framework-clientdata.js —
 * dataItems là từ điển dùng chung gồm cả mục vô hiệu
 * (mã loại -> {mã mục: tên mục}), topOrganize là cơ sở cấp cao
 * nhất gồm cả vô hiệu. Nay đọc thật qua BFF
 * /api/base?action=ClientsData_GetClientsDataJson (allowlist
 * base-actions.ts, identity từ phiên đăng nhập); backend
 * HOSP.API chiếu topOrganize tối thiểu Id/Code/Name/ShortName/zt,
 * không trả điện thoại/email/địa chỉ/người phụ trách.
 * Chỉ đọc, không ghi dữ liệu.
 * Vòng 22 S4 a11y: tải lại xong trả tiêu điểm về nút Tải lại
 * (nút bị vô hiệu trong lúc tải nên tiêu điểm rơi về đầu
 * trang), xóa từ khóa trả tiêu điểm về ô tìm từ điển.
 */

export interface ClientsTopOrganize {
  Id: string;
  Code: string | null;
  Name: string | null;
  ShortName: string | null;
  zt: string | null;
}

export interface ClientsData {
  dataItems: Record<string, Record<string, string | null>>;
  topOrganize: ClientsTopOrganize[];
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Parser fail-closed cho payload ClientsData: BFF khai kind 'any'
 * vì shape {dataItems, topOrganize} không khớp paged/rows/row
 * typed của base-api.ts, nên mọi lệch spec đều chặn tại đây thay
 * vì render rỗng/thiếu giả — data không phải đối tượng, count
 * BFF khác 1 (baseResultCount của đối tượng), khóa lạ ngoài
 * dataItems/topOrganize (kể cả trường nhạy cảm lọt thêm như
 * TelePhone/token), mã loại/mã mục trống hoặc khóa nguy hiểm,
 * tên mục không phải chuỗi/null, topOrganize không phải mảng,
 * cơ sở thiếu Id/trùng Id/có trường ngoài chiếu tối thiểu đều
 * trả null để giao diện hiện lỗi tường minh. Rỗng thật
 * ({}, []) giữ nguyên.
 */
export function parseClientsData(data: unknown, count: unknown): ClientsData | null {
  if (!isPlainRecord(data)) return null;
  if (count !== 1) return null;
  const keys = Object.keys(data);
  if (keys.length !== 2 || !('dataItems' in data) || !('topOrganize' in data)) return null;
  if (!isPlainRecord(data.dataItems) || !Array.isArray(data.topOrganize)) return null;

  const dataItems: Record<string, Record<string, string | null>> = {};
  for (const [typeCode, entries] of Object.entries(data.dataItems)) {
    if (!typeCode.trim() || UNSAFE_KEYS.has(typeCode) || !isPlainRecord(entries)) return null;
    const parsedEntries: Record<string, string | null> = {};
    for (const [entryCode, entryName] of Object.entries(entries)) {
      if (!entryCode.trim() || UNSAFE_KEYS.has(entryCode)) return null;
      if (entryName !== null && typeof entryName !== 'string') return null;
      parsedEntries[entryCode] = entryName;
    }
    dataItems[typeCode] = parsedEntries;
  }

  const seenOrgIds = new Set<string>();
  const topOrganize: ClientsTopOrganize[] = [];
  for (const org of data.topOrganize) {
    if (!isPlainRecord(org)) return null;
    const orgKeys = Object.keys(org).sort();
    if (orgKeys.join(',') !== 'Code,Id,Name,ShortName,zt') return null;
    if (typeof org.Id !== 'string' || !org.Id.trim() || seenOrgIds.has(org.Id)) return null;
    for (const field of ['Code', 'Name', 'ShortName', 'zt'] as const) {
      if (org[field] !== null && typeof org[field] !== 'string') return null;
    }
    seenOrgIds.add(org.Id);
    topOrganize.push({
      Id: org.Id,
      Code: org.Code as string | null,
      Name: org.Name as string | null,
      ShortName: org.ShortName as string | null,
      zt: org.zt as string | null,
    });
  }

  return { dataItems, topOrganize };
}

/**
 * Khóa tìm kiếm không dấu (vòng 13 S5, LC-010): người dùng gõ
 * "benh vien" vẫn khớp "Bệnh viện" và ngược lại; chữ hiển thị
 * giữ nguyên dấu đầy đủ, chỉ khóa so khớp mới bỏ dấu. đ/Đ không
 * tách được bằng NFD nên đổi tay sang d.
 */
export function clientsSearchKey(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function statusLabel(zt: string | null): string {
  if (zt === '1') return 'Hiệu lực';
  if (zt === '0') return 'Vô hiệu';
  return zt?.trim() ? zt : 'Chưa rõ';
}

export function ClientsDataPanel() {
  const [data, setData] = useState<ClientsData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  // Vòng 22 S4: giữ tiêu điểm qua tải lại/xóa từ khóa.
  const reloadRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const pendingReloadFocusRef = useRef(false);
  useEffect(() => {
    if (loading || !pendingReloadFocusRef.current) return;
    pendingReloadFocusRef.current = false;
    reloadRef.current?.focus();
  }, [loading]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/base?action=ClientsData_GetClientsDataJson', {
        headers: { accept: 'application/json' },
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: unknown;
        count?: unknown;
        error?: unknown;
      } | null;
      if (!res.ok || json?.ok !== true) {
        throw new Error(
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : `Không tải được dữ liệu khởi tạo (lỗi ${res.status})`,
        );
      }
      const parsed = parseClientsData(json.data, json.count);
      if (!parsed) throw new Error('Dữ liệu khởi tạo trả về không đúng định dạng');
      setData(parsed);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu khởi tạo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dictionaryTypes = useMemo(() => {
    if (!data) return [];
    const q = clientsSearchKey(keyword.trim());
    return Object.entries(data.dataItems)
      .map(([typeCode, entries]) => ({
        typeCode,
        entries: Object.entries(entries).sort(([a], [b]) => a.localeCompare(b, 'vi')),
      }))
      .filter(
        ({ typeCode, entries }) =>
          !q ||
          clientsSearchKey(typeCode).includes(q) ||
          entries.some(
            ([code, name]) =>
              clientsSearchKey(code).includes(q) ||
              clientsSearchKey(name ?? '').includes(q),
          ),
      )
      .sort((a, b) => a.typeCode.localeCompare(b.typeCode, 'vi'));
  }, [data, keyword]);

  const entryTotal = useMemo(
    () =>
      data
        ? Object.values(data.dataItems).reduce((sum, entries) => sum + Object.keys(entries).length, 0)
        : 0,
    [data],
  );

  return (
    <section
      aria-label="Dữ liệu khởi tạo phía máy khách"
      data-testid="clients-data-panel"
      className="his-crud mt-4 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--his-ocean-deep)] px-4 py-3 text-white">
        <div>
          <h2 className="text-base font-semibold">Dữ liệu khởi tạo phía máy khách</h2>
          <p className="mt-0.5 text-sm text-white/85">
            Từ điển dùng chung và cơ sở cấp cao nhất như dữ liệu gốc nạp cho giao diện, gồm cả mục vô hiệu.
          </p>
        </div>
        <button
          ref={reloadRef}
          type="button"
          onClick={() => { pendingReloadFocusRef.current = true; void load(); }}
          disabled={loading}
          aria-busy={loading || undefined}
          aria-label="Tải lại dữ liệu khởi tạo phía máy khách"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-deep)] transition hover:bg-[var(--his-ocean-tint)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Đang tải…' : 'Tải lại'}
        </button>
      </div>

      <div className="p-4">
        {error ? (
          <p role="alert" className="rounded-[var(--his-radius-md)] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 shadow-[0_4px_14px_rgb(7_59_92/0.08)]">
            {error}
          </p>
        ) : null}
        {loading && !data ? (<p role="status" aria-live="polite" className="flex min-h-[44px] items-center gap-2 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-header)]"><span aria-hidden="true" className="his-crud-spinner" />Đang tải dữ liệu khởi tạo thật…</p>) : null}

        {data ? (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                ['Loại từ điển', Object.keys(data.dataItems).length],
                ['Mục từ điển', entryTotal],
                ['Cơ sở cấp cao nhất', data.topOrganize.length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-3 py-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-[var(--his-ocean-header)]">{label}</dt>
                  <dd className="mt-1 text-xl font-bold text-[var(--his-ocean-deep)]">{value}</dd>
                </div>
              ))}
            </dl>

            <h3 className="mt-5 text-sm font-semibold text-[var(--his-ocean-deep)]">Cơ sở cấp cao nhất</h3>
            {data.topOrganize.length === 0 ? (
              <p role="status" className="mt-2 rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">Chưa có cơ sở cấp cao nhất nào.</p>
            ) : (
              <div
                className="his-crud-table his-crud-scroll mt-2 overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]"
                role="region"
                aria-label="Bảng cơ sở cấp cao nhất"
                tabIndex={0}
              >
                <table className="min-w-[560px] w-full text-left text-sm">
                  <caption className="sr-only">Cơ sở cấp cao nhất</caption>
                  <thead className="bg-[image:var(--his-gradient-thead)] text-white">
                    <tr>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Tên cơ sở</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Mã cơ sở</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Tên ngắn</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topOrganize.map((org) => (
                      <tr key={org.Id} className="border-t border-[var(--his-ocean-border)] transition hover:bg-[var(--his-ocean-bg)]">
                        <td className="px-3 py-2.5 text-[var(--his-ocean-text)]">{org.Name?.trim() || 'Chưa có tên'}</td>
                        <td className="px-3 py-2.5 text-[var(--his-ocean-text)]">{org.Code?.trim() || '—'}</td>
                        <td className="px-3 py-2.5 text-[var(--his-ocean-text)]">{org.ShortName?.trim() || '—'}</td>
                        <td className="px-3 py-2.5 text-[var(--his-ocean-text)]">{statusLabel(org.zt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-sm font-semibold text-[var(--his-ocean-deep)]">Từ điển dùng chung</h3>
              <label className="min-w-0 flex-1 text-sm text-[var(--his-ocean-text)] sm:max-w-sm">
                <span className="mb-1 block font-medium">Tìm loại hoặc mục từ điển</span>
                <input
                  ref={searchInputRef}
                  type="search"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Nhập mã hoặc tên cần tìm, không cần gõ dấu"
                  aria-describedby="clients-data-search-hint"
                  className="min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 py-2 text-base text-[var(--his-ocean-text)] outline-none transition placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] sm:text-sm"
                />
                <span id="clients-data-search-hint" className="mt-1 block text-xs text-[var(--his-ocean-text-muted)]">
                  Tìm theo mã hoặc tên, gõ không dấu vẫn khớp tên có dấu.
                </span>
              </label>
              {keyword.trim() ? (
                <button
                  type="button"
                  data-testid="clients-data-clear-search"
                  aria-label="Xóa từ khóa tìm từ điển dùng chung"
                  onClick={() => {
                    setKeyword('');
                    // Nút tự gỡ khỏi DOM sau khi xóa: trả tiêu
                    // điểm về ô tìm thay vì rơi về đầu trang.
                    searchInputRef.current?.focus();
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-deep)] transition hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]"
                >
                  Xóa từ khóa
                </button>
              ) : null}
            </div>
            <p role="status" aria-live="polite" className="mt-2 text-sm font-medium text-[var(--his-ocean-header)]">
              {keyword.trim()
                ? `Tìm thấy ${dictionaryTypes.length} loại từ điển khớp từ khóa “${keyword.trim()}”.`
                : `Đang hiển thị ${dictionaryTypes.length} loại từ điển.`}
            </p>
            {dictionaryTypes.length === 0 ? (
              <p role="status" className="mt-2 rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
                {keyword.trim()
                  ? 'Không tìm thấy loại hoặc mục từ điển phù hợp.'
                  : 'Chưa có loại từ điển nào.'}
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--his-ocean-border)]">
                {dictionaryTypes.map(({ typeCode, entries }) => (
                  <li key={typeCode}>
                    <details className="py-2">
                      <summary className="flex min-h-[44px] cursor-pointer items-center rounded-[var(--his-radius-sm)] px-2 py-2 text-sm text-[var(--his-ocean-text)] transition hover:bg-[var(--his-ocean-tint)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]">
                        <span className="font-semibold text-[var(--his-ocean-deep)]">{typeCode}</span>{' '}
                        <span className="ml-2 inline-flex min-h-[24px] items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2.5 py-0.5 text-xs font-semibold text-[var(--his-ocean-header)]">{entries.length} mục</span>
                      </summary>
                      {entries.length === 0 ? (
                        <p role="status" className="mx-2 mb-2 rounded-[var(--his-radius-sm)] bg-[var(--his-ocean-bg)] px-3 py-2 text-sm text-[var(--his-ocean-text-muted)]">Loại này chưa có mục nào.</p>
                      ) : (
                        <ul className="grid grid-cols-1 gap-2 pb-3 pl-2 pr-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          {entries.map(([code, name]) => (
                            <li key={code} className="flex min-w-0 items-center gap-2 rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-3 py-2 text-[var(--his-ocean-text)]">
                              <span className="shrink-0 rounded-full bg-[image:var(--his-gradient-primary)] px-2 py-0.5 font-mono text-xs font-bold text-white">{code}</span>
                              <span className="min-w-0 [overflow-wrap:anywhere]">{name?.trim() || 'Chưa có tên'}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
