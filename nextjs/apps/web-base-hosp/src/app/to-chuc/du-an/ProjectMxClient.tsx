'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteProjectMl,
  fetchProjectCatalog,
  fetchProjectMx,
  filterProjects,
  insertProjectMx,
  mxWriteReflected,
  projectDeleteReflected,
  updateProjectMx,
  xmlxLabel,
  type ProjectCatalog,
  type ProjectMxData,
  type ProjectMxFetch,
} from './project-mx';
import { formatViDecimalDisplay } from '@/lib/culture'; // dot-2544
import { auditCodeDisplay, auditDateTimeDisplay } from '@/lib/audit-display'; // dot-2678 X-23

/**
 * dot-2404 (review vòng 11, A150/A151/A152/A158/A160): panel chi
 * tiết gói mẫu (Mx) dưới CRUD cây dự án — chọn dự án gốc (GetSjdm)
 * để lọc, chọn 1 dự án, xem chi tiết Mx hiệu lực (GetProjectMx),
 * thêm ứng viên hạng mục phí/thuốc chưa nằm trong gói nào
 * (GetXmandYp theo xmlx của dự án -> InsertProjectMx), xóa dự án
 * không còn mục con (DeleteMl, server chặn nếu còn con như gốc).
 * dot-2520 (review vòng 74, A157 UpdateProjectMx): nút "Xóa khỏi
 * gói" từng dòng chi tiết đang hiệu lực + confirm nêu gói/kmdm/
 * xmdm (trùng count>1 nêu tắt cả N dòng trùng như SQL gốc) +
 * reload sau ghi, sau khi backend dot-2406 sửa UpdateMx lọc
 * kmdm+xmdm+OrganizeId. Residual deploy runtime 5333 + DDL vendor
 * vắng demo DB — A157 giữ PARTIAL tới live-check sau deploy.
 * dot-2584 review95 slice3 (A157): khóa 2 select khi đang ghi +
 * reloadAfterWrite giữ token requestRef — đổi dự án giữa lúc
 * ghi/reload từng làm data dự án cũ đè lựa chọn mới, nút xóa
 * gửi kmdm mới kèm xmdm của dự án cũ.
 * dot-2625 review109 slice2 (A157): ghi dùng data.detail.kmdm
 * (dữ liệu đang hiển thị) + verify-after-write mxWriteReflected,
 * reload còn dòng thì báo lỗi trung thực; aria-label nút xóa,
 * role alert/status cho lỗi/thành công.
 * dot-2641 review114 slice3 (A157): lỗi tải Mx có nút tải lại
 * chỉ-đọc (chọn lại cùng dự án không kích hoạt onChange nên
 * trước đây không đường thử lại; nút này không gửi lại POST
 * ghi), ứng viên rỗng do từ khóa phân biệt hết nguồn thật +
 * xóa từ khóa, aria-label nút thêm từng ứng viên.
 */

const browserFetch: ProjectMxFetch = (input, init) => fetch(input, init);

const CANDIDATE_RENDER_CAP = 100;

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 text-slate-900';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#073B5C] disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export function ProjectMxClient() {
  const [catalog, setCatalog] = useState<ProjectCatalog | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [rootKmdm, setRootKmdm] = useState('');
  const [kmdm, setKmdm] = useState('');
  const [data, setData] = useState<ProjectMxData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [keyword, setKeyword] = useState('');
  const requestRef = useRef(0);
  // dot-2811 (review146 X-21): Thêm/Xóa chi tiết/Xóa dự án
  // disabled={busy} + 2 nút Tải lại unmount cùng nhánh lỗi khi
  // bấm nên focus rơi BODY suốt chu kỳ ghi/tải, xong không ai
  // trả (thành công nút gốc biến mất thật). Pending {gốc, kề}
  // ghi sau confirm/trước chu kỳ, armed gate theo
  // busy||loading||đang tải catalog, chỉ trả khi focus đã rơi
  // BODY, gốc enabled -> kề enabled -> section luôn mounted
  // (mẫu dot-2752/2758). Chọn dự án/từ khóa không ghi pending.
  const pendingFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy || loading || (!catalog && !catalogError)) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById('project-mx-section')?.focus();
    }
  }, [busy, loading, catalog, catalogError]);

  const loadCatalog = useCallback(async () => {
    const token = ++requestRef.current;
    setCatalogError('');
    try {
      const fresh = await fetchProjectCatalog(browserFetch);
      if (requestRef.current !== token) return;
      setCatalog(fresh);
    } catch (e) {
      if (requestRef.current !== token) return;
      setCatalog(null);
      setCatalogError(errText(e));
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const visibleProjects = useMemo(
    () => (catalog ? filterProjects(catalog.projects, rootKmdm) : []),
    [catalog, rootKmdm],
  );

  const childCount = useMemo(() => {
    if (!catalog || !kmdm) return 0;
    return catalog.projects.filter((p) => p.parentId === kmdm).length;
  }, [catalog, kmdm]);

  const loadMx = useCallback(async (code: string) => {
    const token = ++requestRef.current;
    setLoading(true);
    setError('');
    setMessage('');
    setData(null);
    try {
      const fresh = await fetchProjectMx(browserFetch, code);
      if (requestRef.current !== token) return;
      setData(fresh);
    } catch (e) {
      if (requestRef.current !== token) return;
      setError(errText(e));
    } finally {
      if (requestRef.current === token) setLoading(false);
    }
  }, []);

  const onSelectProject = (code: string) => {
    setKmdm(code);
    setKeyword('');
    if (code) void loadMx(code);
    else {
      requestRef.current += 1;
      setData(null);
      setError('');
      setMessage('');
    }
  };

  const reloadAfterWrite = async (
    code: string,
    okMessage: string,
    verify?: { xmdm: string; mode: 'added' | 'removed' },
  ) => {
    const token = ++requestRef.current;
    try {
      const fresh = await fetchProjectMx(browserFetch, code);
      if (requestRef.current !== token) return;
      setData(fresh);
      if (verify && !mxWriteReflected(fresh.mx, verify.xmdm, verify.mode)) {
        setError(
          verify.mode === 'removed'
            ? `Đã gửi xóa nhưng chi tiết ${verify.xmdm} vẫn còn hiệu lực sau khi tải lại, vui lòng kiểm tra lại.`
            : `Đã gửi thêm nhưng chi tiết ${verify.xmdm} chưa xuất hiện sau khi tải lại, vui lòng kiểm tra lại.`,
        );
        return;
      }
      setMessage(okMessage);
    } catch (e) {
      if (requestRef.current !== token) return;
      setData(null);
      setError(`Đã ghi nhưng tải lại thất bại: ${errText(e)}`);
    }
  };

  const onAdd = async (xmdm: string, label: string) => {
    if (!data || busy) return;
    if (!window.confirm(`Thêm "${label}" vào gói mẫu ${data.detail.kmmc} (${data.detail.kmdm})?`)) {
      return;
    }
    pendingFocusRef.current = { id: `project-mx-add-btn-${xmdm}`, fallbackId: 'project-mx-candidate-keyword' };
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await insertProjectMx(browserFetch, data.detail.kmdm, xmdm);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
      return;
    }
    await reloadAfterWrite(data.detail.kmdm, 'Thêm thành công!', { xmdm, mode: 'added' });
    setBusy(false);
  };

  const onRemoveMx = async (xmdm: string, count: number) => {
    if (!data || busy) return;
    const dupNote =
      count > 1
        ? ` Mục này đang có ${count} dòng trùng trong gói; thao tác sẽ tắt cả ${count} dòng trùng đó.`
        : '';
    if (
      !window.confirm(
        `Xóa chi tiết ${xmdm} khỏi gói mẫu ${data.detail.kmmc} (${data.detail.kmdm})?${dupNote}`,
      )
    ) {
      return;
    }
    pendingFocusRef.current = { id: `project-mx-remove-btn-${xmdm}`, fallbackId: 'project-mx-select' };
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateProjectMx(browserFetch, data.detail.kmdm, xmdm);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
      return;
    }
    await reloadAfterWrite(data.detail.kmdm, 'Xóa thành công!', { xmdm, mode: 'removed' });
    setBusy(false);
  };

  const onDeleteProject = async () => {
    if (!data || busy || childCount > 0) return;
    const mxNote =
      data.mx.length > 0
        ? ` Gói đang có ${data.mx.length} chi tiết Mx; xóa dự án không xóa các chi tiết này ở hệ thống gốc.`
        : '';
    if (
      !window.confirm(
        `Xóa dự án/gói mẫu ${data.detail.kmmc} (${kmdm})?${mxNote} Thao tác không khôi phục được từ cổng này.`,
      )
    ) {
      return;
    }
    pendingFocusRef.current = { id: 'project-mx-delete-btn', fallbackId: 'project-mx-select' };
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await deleteProjectMl(browserFetch, kmdm);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
      return;
    }
    // dot-2795: tải catalog tươi + verify dự án đã biến mất mới
    // báo thành công (trước đây báo trước khi tải lại).
    try {
      const fresh = await fetchProjectCatalog(browserFetch);
      setCatalog(fresh);
      setKmdm('');
      setData(null);
      if (!projectDeleteReflected(fresh, kmdm)) {
        setError(`Đã gửi xóa nhưng dự án ${kmdm} vẫn còn trong danh sách sau khi tải lại, vui lòng kiểm tra lại.`);
      } else {
        setMessage('Xóa thành công!');
      }
    } catch (e) {
      setKmdm('');
      setData(null);
      setError(`Đã gửi xóa nhưng tải lại danh sách thất bại: ${errText(e)}`);
    }
    setBusy(false);
  };

  const filteredCandidates = useMemo(() => {
    if (!data) return [];
    const kw = keyword.trim().toLowerCase();
    if (!kw) return data.candidates;
    return data.candidates.filter(
      (c) =>
        c.code.toLowerCase().includes(kw) ||
        c.name.toLowerCase().includes(kw) ||
        c.xmdm.includes(kw),
    );
  }, [data, keyword]);

  return (
    <section id="project-mx-section" tabIndex={-1} aria-labelledby="project-mx-heading" className="his-form-card mt-8 rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-md ring-1 ring-slate-200/60 sm:p-5">
      <h2 id="project-mx-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">Chi tiết gói mẫu (Mx)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Chọn dự án để xem các hạng mục phí/thuốc đã gộp trong gói, thêm ứng viên chưa nằm trong
        gói nào, xóa chi tiết khỏi gói, hoặc xóa dự án không còn mục con. Dữ liệu thật qua API
        gốc.
      </p>

      {catalogError ? (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-700">{catalogError}</p>
          <button
            type="button"
            id="project-mx-catalog-retry-btn"
            aria-controls="project-mx-section"
            className={`${btnGhostCls} mt-2`}
            onClick={() => {
              pendingFocusRef.current = { id: 'project-mx-catalog-retry-btn', fallbackId: 'project-mx-root-select' };
              void loadCatalog();
            }}
          >
            Tải lại danh sách dự án
          </button>
        </div>
      ) : !catalog ? (
        <p role="status" className="mt-4 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách dự án…</p>
      ) : catalog.projects.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">
          Chưa có dự án/gói mẫu nào. Thêm dự án ở bảng phía trên trước.
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-slate-700">
              Dự án gốc (lọc)
              <select
                id="project-mx-root-select"
                aria-controls="project-mx-select"
                className={inputCls}
                disabled={busy}
                value={rootKmdm}
                onChange={(e) => {
                  setRootKmdm(e.target.value);
                  onSelectProject('');
                }}
              >
                <option value="">Tất cả dự án</option>
                {catalog.roots.map((r) => (
                  <option key={r.kmdm} value={r.kmdm}>
                    {r.kmdm} — {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-700">
              Dự án/gói mẫu
              <select
                id="project-mx-select"
                aria-controls={data && !loading ? 'project-mx-panel' : undefined}
                className={inputCls}
                disabled={busy}
                value={kmdm}
                onChange={(e) => onSelectProject(e.target.value)}
              >
                <option value="">==Vui lòng chọn==</option>
                {visibleProjects.map((p) => (
                  <option key={p.kmdm} value={p.kmdm}>
                    {p.isRoot ? '' : '— '}
                    {p.kmdm} — {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {message ? <p role="status" className="mt-3 text-sm text-[#073B5C]">{message}</p> : null}
          {error ? (
            <div className="mt-3">
              <p role="alert" className="text-sm text-red-700">{error}</p>
              {kmdm && !loading && !busy ? (
                <button
                  type="button"
                  id="project-mx-retry-btn"
                  aria-controls="project-mx-section"
                  data-testid="project-mx-retry"
                  className={`${btnGhostCls} mt-2`}
                  onClick={() => {
                    pendingFocusRef.current = { id: 'project-mx-retry-btn', fallbackId: 'project-mx-panel' };
                    void loadMx(kmdm);
                  }}
                >
                  Tải lại chi tiết gói
                </button>
              ) : null}
            </div>
          ) : null}
          {loading ? <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải chi tiết gói…</p> : null}
          {/* dot-2698 (review128 X-21): announcer thường trực báo
              chi tiết gói đã nạp bên dưới, focus giữ tại select
              (APG/GOV.UK status); không kèm số đếm để lưu xong
              không đọc lại. */}
          <p className="sr-only" role="status">
            {data && !loading
              ? `Đã nạp chi tiết gói mẫu ${data.detail.kmdm} — ${data.detail.kmmc} bên dưới.`
              : ''}
          </p>

          {data && !loading ? (
            <section
              id="project-mx-panel"
              tabIndex={-1}
              aria-busy={busy}
              aria-label={`Chi tiết gói mẫu ${data.detail.kmdm} — ${data.detail.kmmc}`}
              className="mt-4"
            >
              <p className="text-sm text-slate-700">
                <strong>
                  {data.detail.kmdm} — {data.detail.kmmc}
                </strong>{' '}
                · Nguồn ứng viên: {xmlxLabel(data.detail.xmlx)}
                {data.detail.sjkmdm ? ` · Mục cấp trên: ${data.detail.sjkmdm}` : ' · Dự án gốc'}
                {data.detail.sl !== null
                  ? ` · Số lượng: ${formatViDecimalDisplay(data.detail.sl)}`
                  : ''}
              </p>

              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                Chi tiết đang hiệu lực ({data.mx.length})
              </h3>
              {data.mx.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600">Gói chưa có chi tiết nào.</p>
              ) : (
                <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Chi tiết đang hiệu lực (cuộn ngang)">
                  <table className="tc5-table w-full text-left text-sm">
                    <caption className="sr-only">Chi tiết đang hiệu lực</caption>
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600 bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] text-white [&_th]:px-3 [&_th]:py-3 [&_th]:text-xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-white">
                        <th scope="col" className="py-2 pr-3 font-medium">Mã hạng mục/thuốc (xmdm)</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Người tạo</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Thời gian tạo</th>
                        <th scope="col" className="py-2 font-medium">Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.mx.map((m) => (
                        <tr key={m.xmdm} className="border-b border-slate-100">
                          <td className="py-2 pr-3">
                            {m.xmdm}
                            {m.count > 1 ? ` (trùng ${m.count} dòng)` : ''}
                          </td>
                          <td className="py-2 pr-3">{auditCodeDisplay(m.creatorCode)}</td>
                          <td className="py-2 pr-3">{auditDateTimeDisplay(m.createTime)}</td>
                          <td className="py-2">
                            <button
                              type="button"
                              id={`project-mx-remove-btn-${m.xmdm}`}
                              aria-controls="project-mx-panel"
                              className={btnGhostCls}
                              disabled={busy}
                              aria-label={`Xóa chi tiết ${m.xmdm} khỏi gói`}
                              onClick={() => void onRemoveMx(m.xmdm, m.count)}
                            >
                              Xóa khỏi gói
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3 className="mt-5 text-sm font-semibold text-slate-900">
                Thêm vào gói ({filteredCandidates.length}
                {keyword.trim() ? ` / ${data.candidates.length}` : ''} ứng viên chưa nằm trong
                gói nào)
              </h3>
              <p className="sr-only" aria-live="polite">
                {filteredCandidates.length} ứng viên chưa nằm trong gói nào
              </p>
              <input
                id="project-mx-candidate-keyword"
                className={`${inputCls} mt-2`}
                value={keyword}
                disabled={busy}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo mã/tên hạng mục hoặc thuốc"
                aria-label="Tìm ứng viên thêm vào gói"
              />
              {filteredCandidates.length === 0 ? (
                keyword.trim() && data.candidates.length > 0 ? (
                  <div className="mt-2">
                    <p className="text-sm text-slate-600">
                      Không có ứng viên khớp từ khóa “{keyword.trim()}” trong{' '}
                      {data.candidates.length} ứng viên từ nguồn{' '}
                      {xmlxLabel(data.detail.xmlx)}.
                    </p>
                    <button
                      type="button"
                      className={`${btnGhostCls} mt-2`}
                      disabled={busy}
                      onClick={() => setKeyword('')}
                    >
                      Xóa từ khóa
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-600">
                    Không còn ứng viên phù hợp từ nguồn {xmlxLabel(data.detail.xmlx)}.
                  </p>
                )
              ) : (
                <ul className="mt-2 divide-y divide-slate-100">
                  {filteredCandidates.slice(0, CANDIDATE_RENDER_CAP).map((c) => (
                    <li
                      key={c.xmdm}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                    >
                      <span className="min-w-0">
                        <strong>{c.code}</strong> — {c.name}{' '}
                        <span className="text-slate-500">(mã nội bộ {c.xmdm})</span>
                      </span>
                      <button
                        type="button"
                        id={`project-mx-add-btn-${c.xmdm}`}
                        aria-controls="project-mx-panel"
                        className={btnCls}
                        disabled={busy}
                        aria-label={`Thêm ${c.code} — ${c.name} vào gói`}
                        onClick={() => void onAdd(c.xmdm, `${c.code} — ${c.name}`)}
                      >
                        Thêm vào gói
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {filteredCandidates.length > CANDIDATE_RENDER_CAP ? (
                <p className="mt-2 text-sm text-slate-600">
                  Đang hiện {CANDIDATE_RENDER_CAP} ứng viên đầu; nhập từ khóa để lọc tiếp.
                </p>
              ) : null}

              <div className="mt-6 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  id="project-mx-delete-btn"
                  aria-controls="project-mx-panel"
                  className={btnGhostCls}
                  disabled={busy || childCount > 0}
                  onClick={() => void onDeleteProject()}
                >
                  Xóa dự án/gói mẫu này
                </button>
                {childCount > 0 ? (
                  <p className="mt-2 text-sm text-slate-600">
                    Danh mục vẫn còn {childCount} mục con, không thể xóa danh mục này (như hệ
                    thống gốc).
                  </p>
                ) : null}
              </div>
            </section>
          ) : null}
        </>
      )}
    </section>
  );
}
