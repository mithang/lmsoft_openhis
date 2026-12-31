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
 * Vòng 26 S3: thẻ trắng, eyebrow +
 * tiêu đề phân cấp, huy hiệu phạm vi/trạng thái bằng chữ, thẻ
 * số liệu vạch trái + số vi-VN, mục từ điển thành thẻ trắng.
 * Chỉ trình bày, không đổi API/nghiệp vụ/data-testid.
 * Vòng 22 S4 a11y: tải lại xong trả tiêu điểm về nút Tải lại,
 * xóa từ khóa trả tiêu điểm về ô tìm từ điển.
 * Vòng 28 S4 a11y: nút Tải lại không còn tự vô hiệu bằng
 * disabled gốc khi đang giữ tiêu điểm (tiêu điểm rơi về đầu
 * trang suốt lúc tải) — aria-disabled + guard đúng điều kiện
 * cũ theo mẫu vòng 25 S4b; tải lại lỗi thì hộp lỗi nhận tiêu
 * điểm, thành công trả về nút Tải lại.
 * Vòng 63 S3 a11y: aria-disabled không phải disabled gốc nên
 * ở forced-colors trình duyệt không tự xám nút đang khóa —
 * chữ khóa lấy GrayText hệ thống như vòng 58/61/62, giao
 * diện thường giữ nguyên.
 * Vòng 64 S3 a11y: viền tiêu điểm nút Tải lại/Xóa từ khóa và
 * ô tìm ép về Highlight hệ thống ở forced-colors như tab dạng
 * bào chế vòng 58; tên truy cập khớp chữ hiện, đích chạm
 * 44px và pending-focus sau tải lại giữ nguyên vòng 28/60.
 * Vòng 65 S3 a11y: vùng nhận tiêu điểm còn sót ngoài nút/ô
 * tìm — hộp lỗi nhận tiêu điểm chương trình, vùng bảng cơ
 * sở cuộn ngang và summary mở loại từ điển (ring box-shadow
 * bị ép mất ở forced-colors) — ép viền tiêu điểm về
 * Highlight hệ thống ở forced-colors như vòng 64; giao diện
 * thường, tên truy cập khớp chữ hiện và đích chạm 44px giữ
 * nguyên.
 * Vòng 68 S3 a11y: hộp lỗi nhận tiêu điểm chương trình
 * dùng viền focus: thật kèm Highlight (bấm chuột Tải lại
 * rồi lỗi thì vẫn thấy tiêu điểm ở hộp lỗi, không chỉ
 * focus-visible); nút Tải lại nhận lại tiêu điểm chương
 * trình sau tải nên có ring focus: dự phòng như nút dùng
 * chung BaseCrudClient.
 * Vòng 74 S3 a11y: vạch trên thẻ + vạch trái hộp lỗi/tải/
 * rỗng/summary loại từ điển lấy Highlight hệ thống ở
 * forced-colors (màu tác giả bị cưỡng bức về viền thường,
 * vạch phân biệt trạng thái biến mất); placeholder ô tìm
 * từ điển lấy GrayText hệ thống ở forced-colors để gợi ý
 * không trông như dữ liệu đã nhập (mẫu vòng 73).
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
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const pendingReloadFocusRef = useRef(false);
  useEffect(() => {
    if (loading || !pendingReloadFocusRef.current) return;
    pendingReloadFocusRef.current = false;
    // Vòng 28 S4: lỗi kết quả nhận tiêu điểm để người dùng bàn
    // phím đọc được nguyên nhân ngay tại chỗ, không phải dò lại
    // từ đầu trang; thành công trả tiêu điểm về nút Tải lại.
    if (error) errorRef.current?.focus();
    else reloadRef.current?.focus();
  }, [loading, error]);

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
      className="his-crud relative mt-4 w-full min-w-0 max-w-none overflow-hidden rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white shadow-none forced-colors:border-t-[Highlight]"
    >
      <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-3 border-b border-[#d8dde0] bg-white px-4 pb-4 pt-5 text-left sm:px-5">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Từ điển · Dữ liệu khởi tạo</p>
          <h2 className="mt-1 break-words text-xl font-extrabold tracking-tight text-[#212b32] [overflow-wrap:anywhere]">Dữ liệu khởi tạo phía máy khách</h2>
          <p className="mt-1 w-full max-w-none text-sm leading-relaxed text-[#4c6272]">
            Từ điển dùng chung và cơ sở cấp cao nhất như dữ liệu gốc nạp cho giao diện, gồm cả mục vô hiệu.
          </p>
          <span className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#4c6272]">
            Chỉ đọc · Gồm mục vô hiệu
          </span>
        </div>
        <button
          ref={reloadRef}
          type="button"
          onClick={() => { if (loading) return; pendingReloadFocusRef.current = true; void load(); }}
          aria-disabled={loading}
          aria-busy={loading || undefined}
          // Vòng 60 S3 (a11y, nhãn trong tên WCAG 2.5.3): chữ
          // trên nút đổi thành "Đang tải…" khi bận nên tên
          // truy cập đổi theo cùng điều kiện.
          // Vòng 88 S3 a11y: nút tắt outline + ring box-shadow
          // ở focus: thêm bộ bốn lớp focus:forced-colors:
          // !outline… Highlight (mẫu vòng 67/82), tiêu điểm
          // chuột/trả về sau tải lại không vô hình ở
          // forced-colors.
          aria-label={loading ? 'Đang tải… — dữ liệu khởi tạo phía máy khách' : 'Tải lại dữ liệu khởi tạo phía máy khách'}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white shadow-none transition hover:bg-[#00215c] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] aria-disabled:cursor-not-allowed aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466] aria-disabled:hover:bg-[#e5e9ec] aria-disabled:forced-colors:text-[GrayText] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
        >
          {loading ? 'Đang tải…' : 'Tải lại'}
        </button>
      </div>

      <div className="p-4">
        {/* Vòng 58 S2 mẫu 3: trạng thái tải/lỗi/rỗng về hộp trắng
            trải hết chiều ngang, vạch trái một xanh #003087 (đỏ
            chỉ lỗi thật), căn trái như Mau3States vòng 55 và ba
            component vòng 57 — bỏ nền xám #f0f4f5 phủ khối, chữ
            căn giữa và viền hồng mỏng border-red-200 còn sót ở
            panel này và tra cứu chẩn đoán. Màu chữ
            hộp trạng thái là #003087 để vạch currentColor của
            globals.css đúng một xanh, chữ thật trong span tối. */}
        {/* Vòng 86 S3 a11y: đích tiêu điểm chương trình thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi tiêu điểm không phải focus-visible (sau bấm chuột), kể cả forced-colors. */}
        {error ? (
          <p ref={errorRef} tabIndex={-1} role="alert" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]">
            {error}
          </p>
        ) : null}
        {loading && !data ? (<p role="status" aria-live="polite" className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-sm font-medium text-[#003087] shadow-none"><span aria-hidden="true" className="his-crud-spinner shrink-0" /><span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải dữ liệu khởi tạo thật…</span></p>) : null}

        {data ? (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                ['Loại từ điển', Object.keys(data.dataItems).length],
                ['Mục từ điển', entryTotal],
                ['Cơ sở cấp cao nhất', data.topOrganize.length],
              ].map(([label, value]) => (
                <div key={label} className="min-h-[44px] rounded-sm border border-[#d8dde0] bg-white px-3 py-2.5">
                  <dt className="text-sm font-semibold uppercase tracking-wide text-[#212b32]">{label}</dt>
                  <dd className="mt-1 text-2xl font-extrabold tabular-nums text-[#212b32]">{Number(value).toLocaleString('vi-VN')}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex w-full min-w-0 max-w-none flex-col items-start gap-1 bg-white text-left">
              <h3 className="text-base font-bold text-[#212b32]">Cơ sở cấp cao nhất</h3>
              <span role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center text-sm font-semibold tabular-nums text-[#4c6272]">
                {data.topOrganize.length.toLocaleString('vi-VN')} cơ sở
              </span>
            </div>
            {data.topOrganize.length === 0 ? (
              <p role="status" className="mt-2 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none"><span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có cơ sở cấp cao nhất nào.</span></p>
            ) : (
              <div
                className="his-crud-table his-crud-scroll mt-2 overflow-x-auto rounded-sm border border-[#d8dde0] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]"
                role="region"
                aria-label="Bảng cơ sở cấp cao nhất"
                tabIndex={0}
              >
                <table className="min-w-[560px] w-full text-left text-sm">
                  <caption className="sr-only">Cơ sở cấp cao nhất</caption>
                  <thead className="bg-[#f0f4f5] text-[#212b32]">
                    <tr>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Tên cơ sở</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Mã cơ sở</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Tên ngắn</th>
                      <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topOrganize.map((org) => (
                      <tr key={org.Id} className="border-t border-[#d8dde0] transition hover:bg-[#f0f4f5]">
                        <td className="px-3 py-2.5 text-[#212b32]">{org.Name?.trim() || 'Chưa có tên'}</td>
                        {/* Vòng 45 S3 a11y: ô trống hiện dấu gạch cho mắt
                            nhưng trình đọc màn hình đọc rõ "Chưa có…"
                            thay vì chỉ đọc dấu gạch vô nghĩa. */}
                        <td className="px-3 py-2.5 text-[#212b32]">{org.Code?.trim() ? org.Code.trim() : <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã cơ sở</span></>}</td>
                        <td className="px-3 py-2.5 text-[#212b32]">{org.ShortName?.trim() ? org.ShortName.trim() : <><span aria-hidden="true">—</span><span className="sr-only">Chưa có tên ngắn</span></>}</td>
                        <td className="px-3 py-2.5">
                          <span className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#4c6272]">
                            {statusLabel(org.zt)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-5 flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">
              <h3 className="text-base font-bold text-[#212b32]">Từ điển dùng chung</h3>
              {/* Vòng 92 S3 a11y: label chỉ chứa tiêu đề — gợi ý đích aria-describedby nằm ngoài label để không lọt vào tên truy cập của ô tìm rồi bị đọc lặp; khối bọc giữ nguyên lớp/hình học của label cũ. */}
              <div className="w-full min-w-0 max-w-none text-left text-sm text-[#212b32]">
                <label htmlFor="clients-data-search-input">
                  <span className="mb-1 block font-medium">Tìm loại hoặc mục từ điển</span>
                </label>
                <input
                  ref={searchInputRef}
                  id="clients-data-search-input"
                  type="search"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Nhập mã hoặc tên cần tìm, không cần gõ dấu"
                  aria-describedby="clients-data-search-hint"
                  className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 py-2 text-base text-[#212b32] outline-none transition placeholder:text-[#4c6272] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] sm:text-sm focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
                />
                <span id="clients-data-search-hint" className="mt-1 block text-sm text-[#4c6272]">
                  Tìm theo mã hoặc tên, gõ không dấu vẫn khớp tên có dấu.
                </span>
              </div>
              {keyword.trim() ? (
                <button
                  type="button"
                  data-testid="clients-data-clear-search"
                  aria-label="Xóa từ khóa tìm từ điển dùng chung"
                  onClick={() => {
                    setKeyword('');
                    // Nút tự gỡ khỏi DOM sau khi xóa: trả tiêu
                    // điểm về ô tìm thay vì rơi về đầu trang.
                    // Vòng 80 S3 a11y: tiền kiểm ô tìm — ẩn (không rect/
                    // visibility) hoặc trong cây inert/aria-hidden thì
                    // focus() lặng lẽ thất bại/đưa tiêu điểm vào cây ẩn,
                    // lùi về main tabIndex -1 (mẫu vòng 76/77).
                    const searchInput = searchInputRef.current;
                    if (
                      !searchInput ||
                      searchInput.getClientRects().length === 0 ||
                      getComputedStyle(searchInput).visibility === 'hidden' ||
                      getComputedStyle(searchInput).visibility === 'collapse' ||
                      searchInput.closest('[inert],[aria-hidden="true"]')
                    ) {
                      document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();
                    } else searchInputRef.current?.focus();
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#212b32] transition hover:border-[#003087] hover:bg-[#f0f4f5] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]"
                >
                  Xóa từ khóa
                </button>
              ) : null}
            </div>
            <p role="status" aria-live="polite" className="mt-2 text-sm font-medium text-[#212b32]">
              {keyword.trim()
                ? `Tìm thấy ${dictionaryTypes.length.toLocaleString('vi-VN')} loại từ điển khớp từ khóa “${keyword.trim()}”.`
                : `Đang hiển thị ${dictionaryTypes.length.toLocaleString('vi-VN')} loại từ điển.`}
            </p>
            {dictionaryTypes.length === 0 ? (
              <p role="status" className="mt-2 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none"><span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">
                {keyword.trim()
                  ? 'Không tìm thấy loại hoặc mục từ điển phù hợp.'
                  : 'Chưa có loại từ điển nào.'}</span>
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {dictionaryTypes.map(({ typeCode, entries }) => (
                  <li key={typeCode} className="overflow-hidden rounded-sm border border-[#d8dde0] bg-white shadow-none">
                    <details>
                      {/* Vòng 49 S3 a11y: summary trải hết chiều rộng
                          li overflow-hidden, khi đóng còn chiếm hết
                          chiều cao li nên viền tiêu điểm lệch ra ngoài
                          (outline-offset dương, kể cả quy tắc summary
                          trong globals.css) bị li cắt mất — bàn phím
                          tới summary mà không thấy viền. Vẽ viền vào
                          trong bằng offset âm kèm ring inset như
                          summary hướng dẫn trang cơ sở (vòng 42 S4);
                          dấu ! để thắng quy tắc summary không phân
                          tầng trong globals.css. Đích chạm giữ ≥44px. */}
                      {/* Vòng 63 S2 mẫu 3: thanh mở loại từ điển về nền
                          trắng trải hết chiều ngang, vạch trái một
                          xanh #003087, xám #f0f4f5 chỉ khi di chuột
                          — bỏ nền xám tĩnh phủ toàn thanh. */}
                      <summary className="flex min-h-[44px] w-full min-w-0 max-w-none cursor-pointer flex-wrap items-center gap-2 border-l-4 border-l-[#003087] bg-white px-3 py-2 forced-colors:border-l-[Highlight] text-left text-sm text-[#212b32] shadow-none transition hover:bg-[#f0f4f5] focus:outline-none focus-visible:outline-2 focus-visible:!outline-offset-[-2px] focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]">
                        <span className="min-w-0 break-words font-bold text-[#212b32] [overflow-wrap:anywhere]"><span className="sr-only">Loại từ điển: </span>{typeCode}</span>
                        <span className="inline-flex min-h-[44px] items-center text-sm font-semibold tabular-nums text-[#4c6272]">{entries.length.toLocaleString('vi-VN')} mục</span>
                      </summary>
                      {entries.length === 0 ? (
                        <p role="status" className="m-3 flex min-h-[72px] min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none"><span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Loại này chưa có mục nào.</span></p>
                      ) : (
                        <ul className="grid grid-cols-1 gap-2 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          {entries.map(([code, name]) => (
                            <li key={code} className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-sm border border-[#d8dde0] bg-white px-3 py-2 text-[#212b32]">
                              <span className="shrink-0 font-mono text-sm font-bold text-[#003087]">{code}</span>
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
