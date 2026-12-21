'use client';

import { useState } from 'react';
import { DEFAULT_ZYH } from '@/lib/emr-record';
import { hospitalDateOffset, hospitalYearOffset } from '@/lib/local-date';
import {
  HLJL_COLS, HLJL_FIELD_KINDS, NURSING_CHECKBOX_FIELDS, NURSING_FIELD_KINDS, NURSING_PAT_COLS,
  fieldText, formatSegments,
  normalizeNursingCheckboxFields, parseSegments, rowKeyValue,
} from '@/lib/emr-ui-helpers';
import {
  ConfirmDelete, DataTable, EntityForm, Field, LimitNote, Notice, State,
  btnCls, ghostCls, inputCls, rowsOf, totalOf, useBff, useSubmit, type Row,
} from './EmrUi';
import { parseSrlSclResp } from '@/lib/srl-scl-payload';

/**
 * View điều dưỡng dot-145 — NursingRecord gốc qua BFF /api/emr/nursing.
 * hllx grid gốc (NursingRecordController.GetGridJson): "1"=phiếu theo dõi
 * (WZ), "2"=phiếu sau mổ (SS), còn lại phiếu chung (YB — vào/ra viện dùng
 * phiếu chung). Form sửa dựng từ trường thật của GetNursingForm.
 */

export function NursingView({
  presetHllx = '',
  presetNote,
}: {
  presetHllx?: string;
  presetNote?: string;
}) {
  const [hllx, setHllx] = useState(presetHllx);
  const [zyh, setZyh] = useState(DEFAULT_ZYH);
  const [kssj, setKssj] = useState('');
  const [jsrq, setJsrq] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [keyword, setKeyword] = useState('');
  const [gridUrl, setGridUrl] = useState(
    `/api/emr/nursing?${new URLSearchParams({ action: 'grid', hllx: presetHllx, zyh: DEFAULT_ZYH, rows: '50' })}`,
  );
  const [patUrl, setPatUrl] = useState('/api/emr/nursing?action=pat-tree&zyzt=&keyword=');
  const [editing, setEditing] = useState<{ entity: Row; keyValue: string } | null>(null);
  const grid = useBff(gridUrl);
  const patTree = useBff(patUrl);
  const { busy, msg, setMsg, submit } = useSubmit(() => grid.reload());
  const rows = rowsOf(grid.res);
  const patRows = rowsOf(patTree.res);
  const sampleFields = rows[0]
    ? Object.keys(rows[0]).filter((k) => rows[0][k] === null || typeof rows[0][k] !== 'object')
    : undefined;

  const search = () => {
    setGridUrl(`/api/emr/nursing?${new URLSearchParams({
      action: 'grid', hllx, zyh, kssj, jsrq, wardCode, rows: '50',
    })}`);
    setPatUrl(`/api/emr/nursing?${new URLSearchParams({ action: 'pat-tree', zyzt: '', keyword })}`);
  };

  const openForm = async (r: Row) => {
    const keyValue = rowKeyValue(r);
    const resp = await fetch(`/api/emr/nursing?${new URLSearchParams({ action: 'form', hllx, keyValue })}`);
    const j = await resp.json();
    // dot-2268: GetNursingForm SUCCESS luôn entity object (backend
    // throw khi không thấy phiếu) — ok mà data không phải object là
    // lệch spec, báo lỗi tường minh thay mở form từ dòng lưới giả.
    if (j.ok === true && j.data && typeof j.data === 'object' && !Array.isArray(j.data)) {
      setEditing({ entity: j.data as Row, keyValue });
    } else {
      setMsg({ ok: false, text: `Lỗi: ${typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'Dữ liệu phiếu điều dưỡng trả về không đúng định dạng'}` });
    }
  };

  return (
    <>
      {presetNote && <LimitNote>{presetNote}</LimitNote>}
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); search(); }}>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          Loại phiếu
          <select className={inputCls} value={hllx} onChange={(e) => setHllx(e.target.value)}>
            <option value="">Phiếu chung / vào / ra viện (YB)</option>
            <option value="1">Phiếu theo dõi (WZ)</option>
            <option value="2">Phiếu sau mổ (SS)</option>
          </select>
        </label>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Từ ngày" type="date" value={kssj} onChange={setKssj} />
        <Field label="Đến ngày" type="date" value={jsrq} onChange={setJsrq} />
        <Field label="Mã khoa/phòng bệnh" value={wardCode} onChange={setWardCode} />
        <Field label="Từ khóa cây bệnh nhân" value={keyword} onChange={setKeyword} />
        <button type="submit" className={btnCls}>Tìm phiếu</button>
        <button type="button" className={ghostCls}
          onClick={() => setEditing({ entity: { zyh }, keyValue: '' })}>
          Thêm phiếu
        </button>
      </form>

      <h2 className="mt-5 text-base font-semibold text-slate-900">Cây bệnh nhân điều dưỡng</h2>
      <State loading={patTree.loading} res={patTree.res} hasData={patRows.length > 0}
        emptyText="Chưa có bệnh nhân nào trong cây điều dưỡng." />
      <DataTable rows={patRows} preferred={NURSING_PAT_COLS}
        onRowClick={(r) => {
          const v = fieldText(r, ['zyh', 'Zyh', 'id', 'Id']);
          if (v) setZyh(v);
        }} />

      <h2 className="mt-5 text-base font-semibold text-slate-900">Danh sách phiếu điều dưỡng</h2>
      <State loading={grid.loading} res={grid.res} hasData={rows.length > 0}
        emptyText="Không có phiếu điều dưỡng nào khớp điều kiện." />
      {rows.length > 0 && (
        <p className="mt-2 text-sm text-slate-600">{rows.length}{totalOf(grid.res) ? ` / ${totalOf(grid.res)}` : ''} phiếu</p>
      )}
      <DataTable rows={rows} preferred={['zyh', 'xm', 'rq', 'sj', 'hllx', 'hsqm', 'zt']} maxCols={9}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls} onClick={() => void openForm(r)}>Mở phiếu</button>
            <ConfirmDelete label="Xóa phiếu" busy={busy}
              onConfirm={() => void submit('/api/emr/nursing',
                { action: 'delete', hllx, keyValue: rowKeyValue(r) },
                'Đã xóa/hủy hiệu lực phiếu điều dưỡng.')} />
          </>
        )} />
      {editing && (
        <EntityForm
          title={editing.keyValue ? 'Sửa phiếu điều dưỡng' : 'Thêm phiếu điều dưỡng'}
          initial={editing.entity}
          fields={editing.keyValue ? undefined : sampleFields} requiredFields={['zyh','xm','rq','sj']}
          fieldKinds={NURSING_FIELD_KINDS}
          ensureFields={['hlgcjg','hlczjg','gms','dghl','jybq',...NURSING_CHECKBOX_FIELDS]}
          fieldTypes={{ hlgcjg: 'textarea', hlczjg: 'textarea', gms: 'textarea', dghl: 'textarea', jybq: 'textarea', zbdmbz: 'checkbox', fcssaqb: 'checkbox', shssaqb: 'checkbox', fcssfxpgb: 'checkbox', shssfxpgb: 'checkbox', glbz: 'checkbox' }}
          submitLabel="Lưu phiếu"
          busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            // dot-1446: gốc luôn post đủ 6 checkbox 'true'/'false' mỗi
            // lần lưu (kể cả không chạm/tạo mới) — chuẩn hóa tại đây,
            // preload Field vẫn nhận '1'/'true' là checked.
            void submit('/api/emr/nursing', { action: 'submit', hllx, entity: normalizeNursingCheckboxFields(entity), keyValue: editing.keyValue },
              'Đã lưu phiếu điều dưỡng.').then((r) => { if (r.ok === true) setEditing(null); });
          }}
        />
      )}
      <Notice msg={msg} />
      <SrlSclPanel initialZyh={zyh} />
      <HljlPanel initialZyh={zyh} />
    </>
  );
}

/** Lượng vào/ra (Srl/Scl): nạp đoạn thật, sửa dạng tên|số lượng|đơn vị|cách dùng, lưu SaveSrlScl. */
function SrlSclPanel({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh);
  const [rq, setRq] = useState('');
  const [sj, setSj] = useState('');
  const [bllx, setBllx] = useState('');
  const [kind, setKind] = useState<'srl' | 'scl'>('srl');
  const [text, setText] = useState('');
  const { busy, msg, setMsg, submit } = useSubmit();
  const load = async () => {
    try {
      const r = await fetch(`/api/emr/nursing?${new URLSearchParams({ action: 'srlscl', zyh, rq, sj, bllx })}`);
      const j: unknown = await r.json();
      // dot-1407: GetSrlScl trả {srl:[...], scl:[...]} — lấy đúng nhánh
      // theo loại đang chọn (trước đây đọc như mảng nên luôn trống).
      // dot-2204: payload lạ -> lỗi tường minh, KHÔNG xoá textarea
      // thành rỗng giả (tránh nhập đoạn mới rồi lưu đè batch thật);
      // rỗng thật [] vẫn nạp 0 đoạn như cũ.
      const parsed = parseSrlSclResp(j, kind);
      if (parsed.ok) {
        setText(formatSegments(parsed.rows));
        setMsg({ ok: true, text: `Đã nạp ${parsed.rows.length} đoạn lượng vào/ra.` });
      } else setMsg({ ok: false, text: `Lỗi: ${parsed.error}` });
    } catch {
      setMsg({ ok: false, text: 'Lỗi: Không gọi được máy chủ' });
    }
  };
  return (
    <section className="mt-6 rounded border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold text-slate-900">Lượng vào / lượng ra</h2>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Ngày" type="date" value={rq} onChange={setRq} />
        <Field label="Giờ" type="time" value={sj} onChange={setSj} />
        <Field label="Loại văn bản" value={bllx} onChange={setBllx} />
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          Loại
          <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as 'srl' | 'scl')}>
            <option value="srl">Lượng vào</option>
            <option value="scl">Lượng ra</option>
          </select>
        </label>
        <button type="button" className={ghostCls} onClick={() => void load()}>Nạp đoạn</button>
      </div>
      <label className="mt-3 flex flex-col gap-1 text-sm text-slate-600">
        Các đoạn (mỗi dòng: tên|số lượng|đơn vị|cách dùng hoặc tính chất)
        <textarea className={`${inputCls} min-h-28 w-full font-mono`} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'vd: Dịch truyền|500|ml|truyền tĩnh mạch'} />
      </label>
      <button type="button" className={`${btnCls} mt-3`} disabled={busy}
        onClick={() => void submit('/api/emr/nursing',
          { action: 'save-srlscl', kind, segments: parseSegments(text), zyh, rq, sj, bllx },
          'Đã lưu lượng vào/ra.')}>
        Lưu lượng vào/ra
      </button>
      <Notice msg={msg} />
    </section>
  );
}

/** Ghi chép điều dưỡng Hljl: danh sách + thêm/sửa/xóa. */
function HljlPanel({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh);
  // dot-1328: HljlLoadData chỉ có SQL khi có CẢ zyh VÀ blId (+ khoảng ngày
  // jlwzsj between kssj/jssj; backend mặc định hôm nay..mai nên ghi chép cũ
  // bị ẩn) — panel phải gửi blId + khoảng ngày rộng mặc định, sửa được.
  const [blId, setBlId] = useState('');
  // dot-2042: không toISOString (UTC lùi 1 ngày 00:00–07:00 ICT).
  // dot-2049: lịch bệnh viện ICT tường minh, không getter local —
  // máy ngoài múi giờ bệnh viện từng lệch kssj/jssj 1 ngày.
  const [kssj, setKssj] = useState(() => hospitalYearOffset(new Date(), -1));
  const [jssj, setJssj] = useState(() => hospitalDateOffset(new Date(), 1));
  const hljlUrl = (z: string, b: string, k: string, j: string) =>
    `/api/emr/nursing?${new URLSearchParams({ action: 'hljl', zyh: z, blId: b, kssj: k, jssj: j, rows: '50' })}`;
  const [url, setUrl] = useState(() => hljlUrl(initialZyh, '', kssj, jssj));
  const [editing, setEditing] = useState<Row | null>(null);
  const { res, loading, reload } = useBff(url);
  const { busy, msg, submit } = useSubmit(reload);
  const rows = rowsOf(res);
  const sampleFields = rows[0]
    ? Object.keys(rows[0]).filter((k) => rows[0][k] === null || typeof rows[0][k] !== 'object')
    : undefined;
  return (
    <section className="mt-6 rounded border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold text-slate-900">Ghi chép điều dưỡng</h2>
      <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(hljlUrl(zyh, blId, kssj, jssj));
      }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <Field label="Mã bệnh án" value={blId} onChange={setBlId} />
        <Field label="Từ ngày" type="date" value={kssj} onChange={setKssj} />
        <Field label="Đến ngày" type="date" value={jssj} onChange={setJssj} />
        <button type="submit" className={ghostCls}>Tải ghi chép</button>
        <button type="button" className={ghostCls} onClick={() => setEditing({ zyh, blId })}>Thêm ghi chép</button>
      </form>
      <State loading={loading} res={res} hasData={rows.length > 0}
        emptyText="Chưa có ghi chép — cần nhập đúng Số nhập viện + Mã bệnh án (blId) và khoảng ngày." />
      <DataTable rows={rows} preferred={HLJL_COLS} maxCols={9}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls} onClick={() => {
              const b = fieldText(r, ['blId', 'BlId']); if (b) setBlId(b);
              setEditing(r);
            }}>Sửa</button>
            <ConfirmDelete label="Xóa" busy={busy}
              onConfirm={() => void submit('/api/emr/nursing',
                { action: 'delete-hljl', id: rowKeyValue(r) }, 'Đã xóa ghi chép điều dưỡng.')} />
          </>
        )} />
      {editing && (
        <EntityForm title="Ghi chép điều dưỡng" initial={editing}
          fields={fieldText(editing, ['Id', 'id']) ? undefined : sampleFields} /* dot-1328: thêm mới {zyh,blId} không phải sửa — blId/zyh không phải PK dòng */
          /* dot-1463 empty: gốc BtnSubmit chặn thiếu jlwzsj/jlrq; lưới rỗng
             sampleFields undefined nên form thêm mới chỉ có {zyh,blId} và
             lưu được dòng rỗng mồ côi — required blId/jlwzsj/jlrq (luôn
             hiện kể cả lưới rỗng) + ensure trường lâm sàng HljldataVO. */
          requiredFields={['blId', 'jlwzsj', 'jlrq']}
          ensureFields={['tw', 'mb', 'hx', 'xy', 'ybhd', 'cxxdjc', 'xroyx', 'hljb',
            'xzjs', 'pbjyxkt', 'ycyf', 'ddyf', 'qtjh', 'zkhl', 'dglb', 'hlzd',
            'nl', 'wy', 'bqhlcontent', 'hsqm']}
          fieldTypes={{ bqhlcontent: 'textarea' }}
          fieldLabels={{ xy: 'Huyết áp (mmHg)', nl: 'Lượng nước tiểu (ml)' }} /* dot-1475: HljlGraph gốc, khác xy/nl phiếu điều dưỡng/trang bìa */
          fieldKinds={HLJL_FIELD_KINDS}
          submitLabel="Lưu ghi chép" busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(data) => {
            void submit('/api/emr/nursing',
              { action: 'submit-hljl', data, blId: blId || fieldText(data, ['blId', 'BlId']), zyh },
              'Đã lưu ghi chép điều dưỡng.').then((r) => { if (r.ok === true) setEditing(null); });
          }} />
      )}
      <Notice msg={msg} />
    </section>
  );
}
