'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_ZYH } from '@/lib/emr-record';
import {
  ADVICE_COLS, BASY_BASIC_FIELD_KINDS, BASY_DIAG_FIELD_KINDS, BASY_OP_FIELD_KINDS,
  BLYS_FIELD_KINDS, BLYS_GRID_COLS, BLYS_TREE_COLS, LIS_PACS_COLS, PAT_COLS, SURGERY_COLS,
  TREE_COLS, fieldText, isRecordDoc, rowKeyValue, sanitizeRecordHtml,
  type EmrFieldKinds,
} from '@/lib/emr-ui-helpers';
import {
  ConfirmDelete, DataTable, DetailList, EntityForm, Field, LimitNote, Notice, State,
  btnCls, ghostCls, inputCls, rowsOf, totalOf, useBff, useSubmit, type Row,
} from './EmrUi';

/**
 * View ghi chép/bệnh án dot-145 — dữ liệu thật qua BFF /api/emr/* (EMR.API
 * 5335 bọc domain gốc). Editor web cơ bản thay DCSoft DCWriter (Windows-only):
 * sửa HTML/text, không có trường cấu trúc/ký số DCWriter — ghi rõ giới hạn,
 * không giả vờ tương đương. Đọc nội dung không khóa/backup như web gốc.
 */

function treeDocParams(zyh: string, r: Row): string {
  const p = new URLSearchParams({
    zyh,
    blid: fieldText(r, ['blid', 'BlId']),
    bllx: fieldText(r, ['bllx', 'Bllx']),
    // dot-1332: PatMedRecordTreeVO không có blmc — tên văn bản là Name.
    blmc: fieldText(r, ['Name', 'name', 'Docname', 'docname']),
  });
  return p.toString();
}

/**
 * dot-2063: HTML văn bản chỉ nhận chuỗi thật (null/undefined = rỗng).
 * Trước đây String(html) biến object thành '[object Object]' nạp vào
 * editor — bấm Lưu ghi đè nội dung văn bản thật bằng chuỗi rác đó;
 * mảng/bool/số cũng thành nội dung giả. Rác -> null để báo lỗi và
 * giữ nguyên editor, không nạp.
 */
function recordHtml(v: unknown): string | null {
  if (v == null) return '';
  return typeof v === 'string' ? v : null;
}

function isDoc(r: Row): boolean {
  return isRecordDoc(r);
}

/** Cây văn bản của 1 bệnh nhân + link soạn/xem/in/gộp. */
export function RecordTreePanel({ zyh }: { zyh: string }) {
  const { res, loading } = useBff(
    zyh ? `/api/emr/records?action=tree&zyh=${encodeURIComponent(zyh)}` : null,
  );
  const rows = rowsOf(res);
  return (
    <section className="mt-4">
      <h2 className="text-base font-semibold text-slate-900">Cây văn bản bệnh án — {zyh}</h2>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Bệnh nhân chưa có văn bản bệnh án nào." />
      <DataTable
        rows={rows}
        preferred={TREE_COLS}
        actions={(r) =>
          isDoc(r) ? (
            <>
              <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/soan-thao?${treeDocParams(zyh, r)}`}>Soạn</Link>
              <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/xem-truoc?${treeDocParams(zyh, r)}`}>Xem</Link>
              <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/in?${treeDocParams(zyh, r)}`}>In</Link>
            </>
          ) : (
            <span className="text-slate-400">Nhóm</span>
          )
        }
      />
      <p className="mt-3 flex flex-wrap gap-3 text-sm">
        <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/soan-thao?zyh=${encodeURIComponent(zyh)}`}>Soạn văn bản mới</Link>
        <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/gop?zyh=${encodeURIComponent(zyh)}`}>Gộp văn bản</Link>
        <Link prefetch={false} className="text-blue-700 underline" href={`/ghi-chep/y-lenh?zyh=${encodeURIComponent(zyh)}`}>Y lệnh</Link>
      </p>
    </section>
  );
}

/** /ghi-chep — bệnh nhân của tôi / theo khoa / danh sách + cây văn bản. */
export function GhiChepView() {
  const [scope, setScope] = useState<'my' | 'ward' | 'list'>('my');
  const [ksrq, setKsrq] = useState('2020-01-01');
  const [jsrq, setJsrq] = useState('2026-12-31');
  const [keyword, setKeyword] = useState('');
  const [bqcode, setBqcode] = useState('');
  const [url, setUrl] = useState('/api/emr/patients?action=my&ksrq=2020-01-01&jsrq=2026-12-31&rows=50');
  const [zyh, setZyh] = useState('');
  const { res, loading } = useBff(url);
  const rows = rowsOf(res);
  const search = () => {
    if (scope === 'my') {
      setUrl(`/api/emr/patients?${new URLSearchParams({ action: 'my', ksrq, jsrq, zyh: keyword, rows: '50' })}`);
    } else if (scope === 'ward') {
      setUrl(`/api/emr/patients?${new URLSearchParams({ action: 'ward', bqcode, cw: keyword, rows: '50' })}`);
    } else {
      setUrl(`/api/emr/patients?${new URLSearchParams({ action: 'list', keyword, rows: '50' })}`);
    }
  };
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Phạm vi bệnh nhân">
        {([['my', 'Bệnh nhân của tôi'], ['ward', 'Theo khoa/phòng bệnh'], ['list', 'Danh sách bệnh án']] as const).map(
          ([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={scope === v}
              className={scope === v ? btnCls : ghostCls} onClick={() => setScope(v)}>
              {label}
            </button>
          ),
        )}
      </div>
      <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); search(); }}>
        {scope === 'my' && (
          <>
            <Field label="Từ ngày" type="date" value={ksrq} onChange={setKsrq} />
            <Field label="Đến ngày" type="date" value={jsrq} onChange={setJsrq} />
          </>
        )}
        {scope === 'ward' && <Field label="Mã khoa/phòng bệnh" value={bqcode} onChange={setBqcode} />}
        <Field label={scope === 'ward' ? 'Giường' : 'Từ khóa / số nhập viện'} value={keyword} onChange={setKeyword} />
        <button type="submit" className={btnCls}>Tìm bệnh nhân</button>
      </form>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Không có bệnh nhân nào khớp điều kiện (dữ liệu gốc trả rỗng)." />
      {rows.length > 0 && (
        <>
          <p className="mt-4 text-sm text-slate-600">
            {rows.length}{totalOf(res) ? ` / ${totalOf(res)}` : ''} bệnh nhân — bấm dòng để xem cây văn bản
          </p>
          <DataTable rows={rows} preferred={PAT_COLS}
            onRowClick={(r) => setZyh(fieldText(r, ['zyh', 'Zyh']))} />
        </>
      )}
      {zyh && <RecordTreePanel zyh={zyh} />}
    </>
  );
}

/** /ghi-chep/soan-thao — editor web cơ bản thay DCSoft. */
export function EditorView({ initial }: { initial: Record<string, string> }) {
  const [zyh, setZyh] = useState(initial.zyh || DEFAULT_ZYH);
  const [blid, setBlid] = useState(initial.blid || '');
  const [bllx, setBllx] = useState(initial.bllx || '');
  const [blmc, setBlmc] = useState(initial.blmc || '');
  const [mbbh, setMbbh] = useState(initial.mbbh || '');
  const [html, setHtml] = useState('');
  const [showHtml, setShowHtml] = useState(false);
  const [treeZyh, setTreeZyh] = useState(initial.zyh || DEFAULT_ZYH);
  const editorRef = useRef<HTMLDivElement>(null);
  const { busy, msg, setMsg, submit } = useSubmit();
  const templates = useBff('/api/benh-an/mau');
  const tplRows = rowsOf(templates.res);

  const applyHtml = (h: string) => {
    setHtml(h);
    if (editorRef.current) editorRef.current.innerHTML = sanitizeRecordHtml(h);
  };
  const currentHtml = () => (showHtml ? html : editorRef.current?.innerHTML ?? html);

  const loadContent = async () => {
    if (!blid) { setMsg({ ok: false, text: 'Chưa chọn văn bản (blid rỗng) — chọn từ cây hoặc soạn mới từ mẫu.' }); return; }
    const r = await fetch(`/api/emr/records?${new URLSearchParams({ action: 'content', blid, bllx, zyh })}`);
    const j = await r.json();
    const loadedHtml = j.ok === true ? recordHtml(j.data?.html) : null;
    if (j.ok === true && loadedHtml !== null) { applyHtml(loadedHtml); setMsg({ ok: true, text: 'Đã nạp nội dung văn bản thật từ hệ thống.' }); }
    else if (j.ok === true) setMsg({ ok: false, text: 'Nội dung văn bản trả về không hợp lệ — không nạp vào trình soạn để tránh ghi đè.' });
    else setMsg({ ok: false, text: `Lỗi: ${typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ'}` });
  };
  const loadTemplate = async () => {
    if (!mbbh) { setMsg({ ok: false, text: 'Chưa chọn mẫu (mbbh rỗng).' }); return; }
    const r = await fetch(`/api/emr/records?${new URLSearchParams({ action: 'template-content', mbbh, zyh })}`);
    const j = await r.json();
    const tplHtml = j.ok === true ? recordHtml(j.data?.html) : null;
    if (j.ok === true && tplHtml !== null) {
      applyHtml(tplHtml);
      setBlid('');
      setMsg({ ok: true, text: 'Đã nạp HTML mẫu (không sửa mẫu gốc) — lưu sẽ tạo văn bản mới cho bệnh nhân.' });
    } else if (j.ok === true) setMsg({ ok: false, text: 'HTML mẫu trả về không hợp lệ — không nạp vào trình soạn.' });
    else setMsg({ ok: false, text: `Lỗi: ${typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ'}` });
  };
  useEffect(() => {
    if (initial.blid) void loadContent();
  }, []);

  const save = async () => {
    const body = blid
      ? { action: 'save', blid, bllx, zyh, html: currentHtml(), docData: [] }
      : { action: 'create', zyh, mbbh, blmc, bllx, html: currentHtml(), docData: [] };
    const res = await submit('/api/emr/records', body,
      blid ? 'Đã lưu nội dung văn bản (hệ thống sao lưu tệp trước khi ghi).' : 'Đã tạo văn bản bệnh án mới.');
    const result = (res.data as Row | undefined)?.result as Row | undefined;
    const newBlid = result ? fieldText(result, ['blid', 'BlId', 'Id', 'id']) : '';
    if (res.ok === true && newBlid) setBlid(newBlid);
  };

  return (
    <>
      <LimitNote>
        Trình soạn web cơ bản thay trình soạn gốc (chỉ chạy Windows, bị chặn cứng): sửa nội dung văn bản,
        lưu qua CreateRecord/SaveRecordContent của API gốc. Giới hạn: không có trường cấu trúc,
        ký số và định dạng chuyên biệt của DCWriter (docData gửi rỗng); văn bản gốc tạo bằng DCWriter
        có thể mất một phần định dạng khi lưu lại bằng trình soạn này. Đọc nội dung không khóa/sao lưu
        như bản gốc; khi lưu hệ thống tự sao lưu tệp trước khi ghi.
      </LimitNote>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setTreeZyh(zyh.trim()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <button type="submit" className={ghostCls}>Xem cây văn bản</button>
      </form>
      <RecordTreePanel zyh={treeZyh} />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Mã văn bản (trống = soạn mới)" value={blid} onChange={setBlid} />
        <Field label="Loại văn bản" value={bllx} onChange={setBllx} />
        <Field label="Tên văn bản" value={blmc} onChange={setBlmc} />
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          Mẫu bệnh án
          <select className={inputCls} value={mbbh} onChange={(e) => setMbbh(e.target.value)}>
            <option value="">— Chọn mẫu —</option>
            {tplRows.map((t, i) => {
              const code = fieldText(t, ['Mbbm', 'mbbh', 'Id', 'id']);
              return <option key={i} value={code}>{code} — {fieldText(t, ['Mbmc', 'mbmc'])}</option>;
            })}
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={ghostCls} onClick={() => void loadContent()}>Nạp nội dung văn bản</button>
        <button type="button" className={ghostCls} onClick={() => void loadTemplate()}>Nạp HTML mẫu</button>
        <button type="button" className={ghostCls} onClick={() => {
          if (!showHtml) setHtml(editorRef.current?.innerHTML ?? html);
          else applyHtml(html);
          setShowHtml(!showHtml);
        }}>
          {showHtml ? 'Sửa trực quan' : 'Xem/sửa HTML'}
        </button>
      </div>
      {showHtml ? (
        <textarea className={`${inputCls} mt-3 min-h-64 w-full font-mono`} value={html}
          onChange={(e) => setHtml(e.target.value)} aria-label="HTML văn bản bệnh án" />
      ) : (
        <div ref={editorRef} contentEditable suppressContentEditableWarning
          aria-label="Nội dung văn bản bệnh án"
          className="mt-3 min-h-64 max-w-full overflow-x-auto rounded border border-slate-300 bg-white p-4 text-sm" />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnCls} disabled={busy} onClick={() => void save()}>
          {blid ? 'Lưu văn bản' : 'Tạo văn bản mới'}
        </button>
        {blid && (
          <>
            <button type="button" className={ghostCls} disabled={busy}
              onClick={() => void submit('/api/emr/records', { action: 'lock', blid, bllx, isLock: 1 }, 'Đã khóa văn bản.')}>
              Khóa văn bản
            </button>
            <button type="button" className={ghostCls} disabled={busy}
              onClick={() => void submit('/api/emr/records', { action: 'lock', blid, bllx, isLock: 2 }, 'Đã mở khóa văn bản.')}>
              Mở khóa
            </button>
            <ConfirmDelete label="Xóa văn bản" busy={busy}
              onConfirm={() => void submit('/api/emr/records', { action: 'delete', blid, zyh },
                'Đã xóa văn bản — thao tác đảo ngược của tạo văn bản.')} />
          </>
        )}
      </div>
      <Notice msg={msg} />
    </>
  );
}

/** /ghi-chep/gop — chọn văn bản, MergeRecords xem bản gộp (đọc-only). */
export function MergeView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [treeZyh, setTreeZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [merged, setMerged] = useState('');
  const { busy, msg, submit } = useSubmit();
  const tree = useBff(`/api/emr/records?action=tree&zyh=${encodeURIComponent(treeZyh)}`);
  const docs = rowsOf(tree.res).filter(isDoc);
  const toggle = (id: string) =>
    setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const merge = async () => {
    const res = await submit('/api/emr/records',
      { action: 'merge', zyh: treeZyh, blids: [...selected] }, 'Đã gộp nội dung các văn bản đã chọn (đọc-only).');
    if (res.ok === true) setMerged(recordHtml((res.data as Row | undefined)?.html) ?? '');
  };
  return (
    <>
      <LimitNote>Gộp nội dung đọc-only qua bản gốc (không DCSoft): bản gộp chỉ để xem/in, không ghi đè văn bản gốc.</LimitNote>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setTreeZyh(zyh.trim()); setSelected(new Set()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <button type="submit" className={btnCls}>Tải cây văn bản</button>
      </form>
      <State loading={tree.loading} res={tree.res} hasData={docs.length > 0}
        emptyText="Bệnh nhân chưa có văn bản nào để gộp." />
      {docs.length > 0 && (
        <ul className="mt-4 space-y-2">
          {docs.map((d, i) => {
            const id = fieldText(d, ['blid', 'BlId']);
            return (
              <li key={i} className="flex min-w-0 items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-sm">
                <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)}
                  aria-label={`Chọn ${fieldText(d, ['Name', 'name', 'Docname', 'docname'])}`} />
                <span className="min-w-0 break-words">
                  {fieldText(d, ['Name', 'name', 'Docname', 'docname']) || id} · {fieldText(d, ['docname', 'Docname'])} · {fieldText(d, ['blrq', 'Blrq'])}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnCls} disabled={busy || selected.size === 0} onClick={() => void merge()}>
          Gộp {selected.size} văn bản đã chọn
        </button>
        {merged && (
          <button type="button" className={ghostCls} onClick={() => window.print()}>In bản gộp</button>
        )}
      </div>
      <Notice msg={msg} />
      {merged && (
        <article className="mt-4 max-w-full overflow-x-auto rounded border border-slate-200 bg-white p-4 text-sm"
          dangerouslySetInnerHTML={{ __html: sanitizeRecordHtml(merged) }} />
      )}
    </>
  );
}

/** /ghi-chep/xem-truoc + /ghi-chep/in — nội dung văn bản thật + in. */
export function PreviewView({ initial, printMode }: { initial: Record<string, string>; printMode?: boolean }) {
  const [zyh, setZyh] = useState(initial.zyh || DEFAULT_ZYH);
  const [blid, setBlid] = useState(initial.blid || '');
  const [bllx, setBllx] = useState(initial.bllx || '');
  const [url, setUrl] = useState(
    initial.blid
      ? `/api/emr/records?${new URLSearchParams({ action: 'content', blid: initial.blid, bllx: initial.bllx || '', zyh: initial.zyh || DEFAULT_ZYH })}`
      : null,
  );
  const { res, loading } = useBff(url);
  const data = (res?.data ?? null) as Row | null;
  const html = data ? (recordHtml(data.html) ?? '') : '';
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/emr/records?${new URLSearchParams({ action: 'content', blid, bllx, zyh })}`);
      }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Mã văn bản" value={blid} onChange={setBlid} />
        <Field label="Loại văn bản" value={bllx} onChange={setBllx} />
        <button type="submit" className={btnCls}>Xem nội dung</button>
        <button type="button" className={ghostCls} disabled={!html} onClick={() => window.print()}>
          {printMode ? 'In văn bản' : 'In bản xem trước'}
        </button>
      </form>
      {!url && (
        <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800">
          Chọn văn bản từ <Link prefetch={false} className="underline" href="/ghi-chep">ghi chép lâm sàng</Link> hoặc nhập blid để xem nội dung thật.
        </p>
      )}
      <State loading={loading} res={res} hasData={!!html}
        emptyText="Văn bản rỗng hoặc chưa có nội dung trong hệ thống." />
      {data?.meta ? <DetailList data={data.meta as Row} title="Thông tin văn bản" /> : null}
      {html && (
        <article className="mt-4 max-w-full overflow-x-auto rounded border border-slate-200 bg-white p-4 text-sm print:border-0"
          dangerouslySetInnerHTML={{ __html: sanitizeRecordHtml(html) }} />
      )}
      <LimitNote>Đọc nội dung không tạo khóa/bản sao lưu như web gốc; bản in là văn bản gốc hiển thị trên trình duyệt.</LimitNote>
    </>
  );
}

/** /ghi-chep/y-lenh — y lệnh thật (GetAdvice) + LIS/PACS. */
export function AdviceView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [tab, setTab] = useState<'advice' | 'lis' | 'pacs'>('advice');
  const [applied, setApplied] = useState(initialZyh || DEFAULT_ZYH);
  const url = tab === 'advice'
    ? `/api/emr/records?${new URLSearchParams({ action: 'advice', zyh: applied, rows: '100' })}`
    : `/api/emr/records?${new URLSearchParams({ action: tab, zymzh: applied })}`;
  const { res, loading } = useBff(url);
  const rows = rowsOf(res);
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(zyh.trim()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <button type="submit" className={btnCls}>Tra cứu</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Loại dữ liệu">
        {([['advice', 'Y lệnh'], ['lis', 'Kết quả xét nghiệm LIS'], ['pacs', 'Kết quả CĐHA PACS']] as const).map(([v, label]) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v}
            className={tab === v ? btnCls : ghostCls} onClick={() => setTab(v)}>{label}</button>
        ))}
      </div>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Bệnh nhân chưa có dữ liệu ở mục này trong hệ thống." />
      {rows.length > 0 && (
        <>
          <p className="mt-4 text-sm text-slate-600">{rows.length}{totalOf(res) ? ` / ${totalOf(res)}` : ''} dòng</p>
          <DataTable rows={rows} preferred={tab === 'advice' ? ADVICE_COLS : LIS_PACS_COLS} maxCols={10} />
        </>
      )}
    </>
  );
}

/** /ghi-chep/bac-si — Blys cây + grid + thêm/sửa/xóa. */
export function BlysView() {
  const [keyword, setKeyword] = useState('');
  const [yssjid, setYssjid] = useState('');
  const [gridUrl, setGridUrl] = useState('/api/emr/blys?action=grid&keyword=&rows=50');
  const [treeUrl, setTreeUrl] = useState('/api/emr/blys?action=tree&yssjid=');
  const [editing, setEditing] = useState<{ entity: Row; keyValue: string } | null>(null);
  const grid = useBff(gridUrl);
  const tree = useBff(treeUrl);
  const { busy, msg, submit } = useSubmit(() => { grid.reload(); tree.reload(); });
  const rows = rowsOf(grid.res);
  const treeRows = rowsOf(tree.res);
  const sampleFields = rows[0] ? Object.keys(rows[0]).filter((k) => rows[0][k] === null || typeof rows[0][k] !== 'object') : undefined;
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setGridUrl(`/api/emr/blys?${new URLSearchParams({ action: 'grid', keyword, rows: '50' })}`);
        setTreeUrl(`/api/emr/blys?${new URLSearchParams({ action: 'tree', yssjid })}`);
      }}>
        <Field label="Từ khóa yếu tố/bác sĩ" value={keyword} onChange={setKeyword} />
        <Field label="Mã yếu tố cha (cho cây)" value={yssjid} onChange={setYssjid} />
        <button type="submit" className={btnCls}>Tìm</button>
        <button type="button" className={ghostCls} onClick={() => setEditing({ entity: {}, keyValue: '' })}>
          Thêm yếu tố/bác sĩ
        </button>
      </form>
      <h2 className="mt-5 text-base font-semibold text-slate-900">Cây yếu tố bệnh án</h2>
      <State loading={tree.loading} res={tree.res} hasData={treeRows.length > 0}
        emptyText="Chưa có nút cây yếu tố nào cho mã cha đã chọn." />
      <DataTable rows={treeRows} preferred={BLYS_TREE_COLS} fieldLabels={{ ysmc: 'Tên phần tử' }} />
      <h2 className="mt-5 text-base font-semibold text-slate-900">Danh sách yếu tố/bác sĩ ghi chép</h2>
      <State loading={grid.loading} res={grid.res} hasData={rows.length > 0}
        emptyText="Không có yếu tố/bác sĩ nào khớp từ khóa." />
      <DataTable rows={rows} preferred={BLYS_GRID_COLS} fieldLabels={{ ysmc: 'Tên phần tử' }}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls}
              onClick={() => setEditing({ entity: r, keyValue: rowKeyValue(r) })}>Sửa</button>
            <ConfirmDelete label="Xóa" busy={busy}
              onConfirm={() => void submit('/api/emr/blys',
                { action: 'delete', keyValue: rowKeyValue(r) }, 'Đã xóa yếu tố/bác sĩ.')} />
          </>
        )} />
      {editing && (
        <EntityForm
          title={editing.keyValue ? 'Sửa yếu tố/bác sĩ' : 'Thêm yếu tố/bác sĩ'}
          initial={editing.entity}
          fields={editing.keyValue ? undefined : sampleFields} requiredFields={['ysmc','BackgroundText','DataSource','yscode','AutoUpdate','Readonly','ListSource','TypeName']}
          fieldKinds={BLYS_FIELD_KINDS}
          fieldLabels={{ ysmc: 'Tên phần tử' }} /* dot-1475: Blys/Form gốc, khác ysmc='Bác sĩ' lưới bệnh nhân */
          submitLabel="Lưu"
          busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            void submit('/api/emr/blys', { action: 'submit', entity, keyValue: editing.keyValue },
              'Đã lưu yếu tố/bác sĩ.').then((r) => { if (r.ok === true) setEditing(null); });
          }}
        />
      )}
      <Notice msg={msg} />
    </>
  );
}

/** /benh-an/gui-duyet + /benh-an/nop-duyet — CommitRecord/BackRecord. */
export function CommitView({ mode }: { mode: 'commit' | 'back' }) {
  const [zyh, setZyh] = useState(DEFAULT_ZYH);
  const [keyword, setKeyword] = useState('');
  const [url, setUrl] = useState('/api/emr/patients?action=list&keyword=&rows=50');
  const { res, loading } = useBff(url);
  const { busy, msg, submit } = useSubmit();
  const rows = rowsOf(res);
  const isCommit = mode === 'commit';
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/emr/patients?${new URLSearchParams({ action: 'list', keyword, rows: '50' })}`);
      }}>
        <Field label="Từ khóa bệnh nhân" value={keyword} onChange={setKeyword} />
        <button type="submit" className={ghostCls}>Tìm bệnh nhân</button>
      </form>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Không có bệnh nhân nào khớp từ khóa." />
      <DataTable rows={rows} preferred={PAT_COLS}
        onRowClick={(r) => setZyh(fieldText(r, ['zyh', 'Zyh']))} />
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <Field label="Số nhập viện thực hiện" value={zyh} onChange={setZyh} />
        <button type="button" className={btnCls} disabled={busy || !zyh.trim()}
          onClick={() => void submit('/api/emr/records', { action: mode, zyh: zyh.trim() },
            isCommit ? 'Đã gửi/nộp duyệt bệnh án.' : 'Đã trả bệnh án về.')}>
          {isCommit ? 'Gửi/nộp duyệt bệnh án' : 'Trả bệnh án về'}
        </button>
      </div>
      <Notice msg={msg} />
      <LimitNote>
        {isCommit
          ? 'Nộp duyệt chuyển trạng thái bệnh án sang chờ duyệt theo hệ thống gốc; trả về được bằng trang nộp duyệt/trả bệnh án.'
          : 'Trả bệnh án về trạng thái đang ghi chép theo hệ thống gốc; gửi lại được bằng nộp duyệt.'}
      </LimitNote>
    </>
  );
}

/** /benh-an/lich-su — bệnh nhân đã ra viện + tra cứu + cây văn bản. */
export function HistoryView() {
  const [cqksrq, setCqksrq] = useState('2020-01-01');
  const [cqjsrq, setCqjsrq] = useState('2026-12-31');
  const [zyhKw, setZyhKw] = useState('');
  const [url, setUrl] = useState('/api/emr/patients?action=discharged&cqksrq=2020-01-01&cqjsrq=2026-12-31&rows=50');
  const [zyh, setZyh] = useState('');
  const { res, loading } = useBff(url);
  const rows = rowsOf(res);
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/emr/patients?${new URLSearchParams({ action: 'discharged', cqksrq, cqjsrq, zyh: zyhKw, rows: '50' })}`);
      }}>
        <Field label="Ra viện từ" type="date" value={cqksrq} onChange={setCqksrq} />
        <Field label="Ra viện đến" type="date" value={cqjsrq} onChange={setCqjsrq} />
        <Field label="Số nhập viện" value={zyhKw} onChange={setZyhKw} />
        <button type="submit" className={btnCls}>Tìm bệnh án lịch sử</button>
      </form>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Không có bệnh nhân ra viện nào trong khoảng đã chọn." />
      <DataTable rows={rows} preferred={PAT_COLS}
        onRowClick={(r) => setZyh(fieldText(r, ['zyh', 'Zyh']))} />
      {zyh && <RecordTreePanel zyh={zyh} />}
    </>
  );
}

/** /benh-an/noi-tru — thông tin nội trú + trang bìa chính + quyết toán. */
export function InpatientView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [applied, setApplied] = useState(initialZyh || DEFAULT_ZYH);
  const pat = useBff(`/api/emr/patients?${new URLSearchParams({ action: 'list', zyh: applied, rows: '10' })}`);
  const main = useBff(`/api/emr/home?action=main&zyh=${encodeURIComponent(applied)}`);
  const settle = useBff(`/api/emr/home?action=settlement&zyh=${encodeURIComponent(applied)}`);
  // dot-2268: GetSettlement là IList<PatZDListVO> (mảng, [] chưa
  // quyết toán) — render bảng dòng thật thay DetailList object cũ.
  const settleRows = rowsOf(settle.res);
  const rows = rowsOf(pat.res);
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(zyh.trim()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <button type="submit" className={btnCls}>Tra cứu nội trú</button>
      </form>
      <State loading={pat.loading} res={pat.res} hasData={rows.length > 0}
        emptyText="Không tìm thấy bệnh nhân nội trú với số nhập viện này." />
      <DataTable rows={rows} preferred={PAT_COLS} maxCols={10} />
      <State loading={main.loading} res={main.res} hasData={!!main.res?.data}
        emptyText="Chưa có trang bìa chính cho bệnh nhân này." />
      <DetailList data={(main.res?.data as Row | null) ?? null} title="Trang bìa chính bệnh án" />
      <h2 className="mt-5 text-base font-semibold text-slate-900">Quyết toán</h2>
      <State loading={settle.loading} res={settle.res} hasData={settleRows.length > 0}
        emptyText="Chưa có thông tin quyết toán cho bệnh nhân này." />
      <DataTable rows={settleRows} preferred={['ZYH', 'zyh', 'CreateTime']} maxCols={4} />
      <RecordTreePanel zyh={applied} />
    </>
  );
}

/** Danh sách sửa được (chẩn đoán/phẫu thuật trang bìa): sửa từng dòng, thêm, lưu cả danh sách. */
export function EditableList({
  title, rows, onSave, busy, emptyText, requiredFields, fieldKinds,
}: {
  title: string;
  rows: Row[];
  onSave: (list: Row[]) => void;
  busy: boolean;
  emptyText: string;
  requiredFields?: string[];
  /** Kiểu DTO đích của dòng (dot-1461): chẩn đoán BasyZdDto / phẫu thuật BasyOpDto. */
  fieldKinds?: EmrFieldKinds;
}) {
  const [list, setList] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const current = list ?? rows;
  const sampleFields = current[0]
    ? Object.keys(current[0]).filter((k) => current[0][k] === null || typeof current[0][k] !== 'object')
    : undefined;
  return (
    <section className="mt-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {current.length === 0 && <p className="mt-2 rounded bg-amber-50 p-3 text-sm text-amber-800">{emptyText}</p>}
      <DataTable rows={current} maxCols={8}
        actions={(r) => {
          const i = current.indexOf(r);
          return (
            <>
              <button type="button" className={ghostCls} onClick={() => setEditing(i)}>Sửa dòng</button>
              <ConfirmDelete label="Bỏ dòng" busy={busy}
                onConfirm={() => setList(current.filter((_, j) => j !== i))} />
            </>
          );
        }} />
      {editing !== null && current[editing] && (
        <EntityForm title={`Sửa dòng ${editing + 1}`} initial={current[editing]}
          fields={Object.keys(current[editing]).length === 0 ? sampleFields : undefined} requiredFields={requiredFields}
          fieldKinds={fieldKinds}
          submitLabel="Áp dụng vào danh sách" busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            setList(current.map((r, j) => (j === editing ? entity : r)));
            setEditing(null);
          }} />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={ghostCls}
          onClick={() => { setList([...current, {}]); setEditing(current.length); }}>
          Thêm dòng
        </button>
        <button type="button" className={btnCls} disabled={busy} onClick={() => onSave(current)}>
          Lưu {title.toLowerCase()}
        </button>
      </div>
      {editing !== null && current[editing] && Object.keys(current[editing]).length === 0 && sampleFields && (
        <p className="mt-2 text-sm text-slate-600">Dòng mới dùng trường của dòng mẫu hiện có.</p>
      )}
    </section>
  );
}

/** /benh-an/phau-thuat + /benh-an/phau-thuat/soan — phẫu thuật trang bìa. */
export function SurgeryView({ initialZyh, editMode }: { initialZyh: string; editMode?: boolean }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [bah, setBah] = useState('');
  const [applied, setApplied] = useState({ zyh: initialZyh || DEFAULT_ZYH, bah: '' });
  const { res, loading, reload } = useBff(
    `/api/emr/home?${new URLSearchParams({ action: 'op', zyh: applied.zyh, bah: applied.bah })}`,
  );
  const { busy, msg, submit } = useSubmit(reload);
  const rows = rowsOf(res);
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setApplied({ zyh: zyh.trim(), bah: bah.trim() }); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Số bệnh án (nếu có)" value={bah} onChange={setBah} />
        <button type="submit" className={btnCls}>Tra cứu phẫu thuật</button>
      </form>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Bệnh án chưa có phẫu thuật/thủ thuật nào trên trang bìa." />
      {editMode ? (
        <EditableList title="Phẫu thuật trang bìa" rows={rows} busy={busy} fieldKinds={BASY_OP_FIELD_KINDS}
          emptyText="Chưa có dòng phẫu thuật — thêm dòng rồi lưu."
          onSave={(list) => void submit('/api/emr/home', { action: 'submit-op', list },
            'Đã lưu danh sách phẫu thuật trang bìa.')} />
      ) : (
        <>
          <DataTable rows={rows} preferred={SURGERY_COLS} maxCols={10} />
          <p className="mt-3 text-sm">
            <Link prefetch={false} className="text-blue-700 underline" href={`/benh-an/phau-thuat/soan?zyh=${encodeURIComponent(applied.zyh)}`}>
              Soạn/sửa phẫu thuật trang bìa
            </Link>
          </p>
        </>
      )}
      <Notice msg={msg} />
    </>
  );
}

/** /benh-an/trang-bia/soan — ghi trang bìa + chẩn đoán + phẫu thuật. */
export function HomeEditView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [bah, setBah] = useState('');
  const [blmbId, setBlmbId] = useState('');
  const [applied, setApplied] = useState(initialZyh || DEFAULT_ZYH);
  const main = useBff(`/api/emr/home?action=main&zyh=${encodeURIComponent(applied)}`);
  const diag = useBff(`/api/emr/home?${new URLSearchParams({ action: 'diag', zyh: applied, bah })}`);
  const op = useBff(`/api/emr/home?${new URLSearchParams({ action: 'op', zyh: applied, bah })}`);
  const { busy, msg, submit } = useSubmit(() => { main.reload(); diag.reload(); op.reload(); });
  const [editingBasic, setEditingBasic] = useState(false);
  const mainRow = (main.res?.data as Row | null) ?? null;
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(zyh.trim()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Số bệnh án (nếu có)" value={bah} onChange={setBah} />
        <Field label="Mã mẫu trang bìa" value={blmbId} onChange={setBlmbId} />
        <button type="submit" className={btnCls}>Nạp trang bìa</button>
      </form>
      <State loading={main.loading} res={main.res} hasData={!!mainRow}
        emptyText="Bệnh nhân chưa có trang bìa chính — vẫn soạn được chẩn đoán/phẫu thuật bên dưới; ghi thông tin cơ bản cần vo từ trang bìa hiện có." />
      <DetailList data={mainRow} title="Thông tin cơ bản trang bìa" />
      {mainRow && !editingBasic && (
        <button type="button" className={`${ghostCls} mt-3`} onClick={() => setEditingBasic(true)}>
          Sửa thông tin cơ bản
        </button>
      )}
      {mainRow && editingBasic && (
        <EntityForm title="Sửa thông tin cơ bản trang bìa" initial={mainRow} requiredFields={['XM','JKKH','GJ','MZ','GG','NL','ZY','DH','XZZYB','GZDWJDZ','DWDH','DWYB','LXRXM','GX','LXRDH','LXRDZ','RYTJ','RYSJ']}
          fieldKinds={BASY_BASIC_FIELD_KINDS}
          submitLabel="Lưu trang bìa" busy={busy}
          onCancel={() => setEditingBasic(false)}
          onSubmit={(vo) => {
            void submit('/api/emr/home', { action: 'submit-basic', vo, reldto: null, blmbId },
              'Đã lưu trang bìa (hệ thống áp cổng quyết toán như web gốc).')
              .then((r) => { if (r.ok === true) setEditingBasic(false); });
          }} />
      )}
      <State loading={diag.loading} res={diag.res} hasData={rowsOf(diag.res).length > 0}
        emptyText="Trang bìa chưa có chẩn đoán." />
      <EditableList title="Chẩn đoán trang bìa" rows={rowsOf(diag.res)} busy={busy} requiredFields={['JBDM','JBMC']}
        fieldKinds={BASY_DIAG_FIELD_KINDS}
        emptyText="Chưa có dòng chẩn đoán — thêm dòng rồi lưu."
        onSave={(list) => void submit('/api/emr/home', { action: 'submit-diag', list, zyh: applied },
          'Đã lưu chẩn đoán trang bìa.')} />
      <State loading={op.loading} res={op.res} hasData={rowsOf(op.res).length > 0}
        emptyText="Trang bìa chưa có phẫu thuật." />
      <EditableList title="Phẫu thuật trang bìa" rows={rowsOf(op.res)} busy={busy} requiredFields={['SSJCZBM','SZ','SSJCZRQ']}
        fieldKinds={BASY_OP_FIELD_KINDS}
        emptyText="Chưa có dòng phẫu thuật — thêm dòng rồi lưu."
        onSave={(list) => void submit('/api/emr/home', { action: 'submit-op', list },
          'Đã lưu phẫu thuật trang bìa.')} />
      <Notice msg={msg} />
      <LimitNote>Trang bìa qua bản gốc — hệ thống gốc mang logic cổng quyết toán như web gốc; bệnh án đã quyết toán có thể bị hệ thống gốc từ chối, lỗi thật hiển thị ở trên.</LimitNote>
    </>
  );
}
