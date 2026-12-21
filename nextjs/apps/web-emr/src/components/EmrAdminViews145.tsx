'use client';

import { useState } from 'react';
import Link from 'next/link';
import { fieldLabel } from '@his-next/i18n';
import { DEFAULT_ZYH } from '@/lib/emr-record';
import {
  BLCTGL_COLS, BLCTGL_FIELD_KINDS, DIAG_COLS, OUTPATIENT_COLS, OUTPATIENT_TREE_COLS, RULES_FIELD_KINDS,
  RULES_TREE_COLS, STRUCTURE_ADD_FIELDS, STRUCTURE_COLS, STRUCTURE_DETAIL_COLS, STRUCTURE_DETAIL_FIELD_KINDS, STRUCTURE_ELEMENT_FIELD_KINDS,
  TEMPLATE_DUTY_FIELD_KINDS, blTableSelectorEdits, blTableSelectorUrl, blctglSubmitFields,
  elementMxSelectorEdits, elementMxSelectorUrl, elementSelectorEdits, elementSelectorUrl,
  emrFieldLabel, fieldText, isDeniedAutoColumn, rowKeyValue, ruleFormFromItem,
  structureDetailDefaultValueError, tableColumnSelectorEdits, tableColumnSelectorUrl,
} from '@/lib/emr-ui-helpers';
import {
  ConfirmDelete, DataTable, DetailList, EntityForm, Field, LimitNote, Notice, State,
  btnCls, ghostCls, inputCls, rowsOf, totalOf, useBff, useSubmit, type Row,
} from './EmrUi';

/** dot-1344: nhãn cục bộ EMR trước, map chung i18n sau. */
const labelOf = (key: string) => emrFieldLabel(key, fieldLabel);

/**
 * View quản trị EMR dot-145: cấu trúc Bljgh, quy tắc MedicalRules, quản lý
 * Blctgl, ngoại trú, báo cáo BASY, phân công quyền mẫu — dữ liệu thật qua
 * BFF /api/emr/* (EMR.API 5335). Form CRUD dựng từ trường thật của entity.
 */

function sampleFieldsOf(rows: Row[]): string[] | undefined {
  return rows[0]
    ? Object.keys(rows[0]).filter((k) => rows[0][k] === null || typeof rows[0][k] !== 'object')
    : undefined;
}

/** /benh-an/cau-truc — cây yếu tố + chi tiết + CRUD + bảng/yếu tố phụ. */
export function StructureView() {
  const [elementId, setElementId] = useState('');
  // dot-1573: Table_EnlishName của nút cây đã bấm (Ex1 gốc) — nguồn
  // TableName cho TabColumnFloatingSelector; chưa bấm cây thì rỗng.
  const [selectedTableEnglishName, setSelectedTableEnglishName] = useState('');
  const [keyword, setKeyword] = useState('');
  const [detailUrl, setDetailUrl] = useState<string | null>(null);
  const [auxTab, setAuxTab] = useState<'bl-table' | 'blys-list' | 'blysmx'>('bl-table');
  const [auxUrl, setAuxUrl] = useState('/api/emr/structure?action=bl-table&keyword=');
  const [editing, setEditing] = useState<{ entity: Row; keyValue: string; detail: boolean } | null>(null);
  const tree = useBff('/api/emr/structure?action=tree');
  const detail = useBff(detailUrl);
  const aux = useBff(auxUrl);
  const { busy, msg, setMsg, submit } = useSubmit(() => { tree.reload(); detail.reload(); aux.reload(); });
  const treeRows = rowsOf(tree.res);
  const detailRows = rowsOf(detail.res);
  const auxRows = rowsOf(aux.res);
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={ghostCls}
          onClick={() => setEditing({ entity: {}, keyValue: '', detail: false })}>
          Thêm yếu tố cấu trúc
        </button>
        <Link prefetch={false} className={`${ghostCls} inline-flex items-center`} href="/benh-an/cau-truc/them">
          Trang thêm cấu trúc
        </Link>
      </div>
      <h2 className="mt-5 text-base font-semibold text-slate-900">Cây yếu tố cấu trúc bệnh án</h2>
      <State loading={tree.loading} res={tree.res} hasData={treeRows.length > 0}
        emptyText="Chưa có yếu tố cấu trúc nào." />
      <DataTable rows={treeRows} preferred={STRUCTURE_COLS} maxCols={9}
        onRowClick={(r) => {
          const id = rowKeyValue(r);
          setElementId(id);
          setSelectedTableEnglishName(fieldText(r, ['Table_EngLish_Name']));
          setDetailUrl(`/api/emr/structure?${new URLSearchParams({ action: 'detail', elementId: id, rows: '50' })}`);
        }}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls}
              onClick={() => setEditing({ entity: r, keyValue: rowKeyValue(r), detail: false })}>Sửa</button>
            <ConfirmDelete label="Xóa" busy={busy}
              onConfirm={() => void submit('/api/emr/structure',
                { action: 'delete', keyValue: rowKeyValue(r) }, 'Đã xóa yếu tố cấu trúc.')} />
          </>
        )} />
      <h2 className="mt-5 text-base font-semibold text-slate-900">
        Chi tiết yếu tố{elementId ? ` — ${elementId}` : ' (bấm dòng cây để xem)'}
      </h2>
      <State loading={detail.loading} res={detail.res} hasData={detailRows.length > 0}
        emptyText="Yếu tố chưa có chi tiết nào." />
      <DataTable rows={detailRows} preferred={STRUCTURE_DETAIL_COLS} maxCols={10}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls}
              onClick={() => setEditing({ entity: r, keyValue: rowKeyValue(r), detail: true })}>Sửa</button>
            <ConfirmDelete label="Xóa" busy={busy}
              onConfirm={() => void submit('/api/emr/structure',
                { action: 'delete-detail', keyValue: rowKeyValue(r) }, 'Đã xóa chi tiết yếu tố.')} />
          </>
        )} />
      <button type="button" className={`${ghostCls} mt-3`}
        onClick={() => setEditing({ entity: { elementId }, keyValue: '', detail: true })}>
        Thêm chi tiết yếu tố
      </button>
      <h2 className="mt-6 text-base font-semibold text-slate-900">Bảng cấu trúc / yếu tố phụ</h2>
      <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setAuxUrl(`/api/emr/structure?${new URLSearchParams({ action: auxTab, keyword })}`);
      }}>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          Nguồn
          <select className={inputCls} value={auxTab} onChange={(e) => setAuxTab(e.target.value as typeof auxTab)}>
            <option value="bl-table">Bảng cấu trúc</option>
            <option value="blys-list">Danh sách yếu tố</option>
            <option value="blysmx">Chi tiết yếu tố</option>
          </select>
        </label>
        <Field label="Từ khóa" value={keyword} onChange={setKeyword} />
        <button type="submit" className={btnCls}>Tìm</button>
      </form>
      <State loading={aux.loading} res={aux.res} hasData={auxRows.length > 0}
        emptyText="Không có dòng nào khớp từ khóa." />
      <DataTable rows={auxRows} maxCols={9} />
      {editing && (
        <EntityForm
          title={editing.detail ? 'Chi tiết yếu tố cấu trúc' : 'Yếu tố cấu trúc bệnh án'}
          initial={editing.entity}
          fields={editing.keyValue ? undefined : sampleFieldsOf(editing.detail ? detailRows : treeRows)}
          fieldKinds={editing.detail ? STRUCTURE_DETAIL_FIELD_KINDS : STRUCTURE_ELEMENT_FIELD_KINDS}
          requiredFields={editing.detail ? ['Table_Column_Code','Table_Colunn_Name','Table_Column_Type','Table_Column_No','Element_Name','Sybz','Element_ID','Element_Type','Px'] : ['Table_EngLish_Name','Table_Name','Regex']}
          ensureFields={editing.detail ? ['AreValuemc'] : undefined}
          fieldOptions={editing.detail ? {
            // dot-1529 select gốc Bljgh/Form: Sybz 1 Có/0 Không,
            // Element_Type theo EnumBlys (gồm -1 Danh mục để giá trị
            // cũ từ selector không mất hiển thị); '' placeholder giữ
            // required chặn trống như trước, không tự mặc định.
            Sybz: [{ value: '', label: '— Chọn cờ sử dụng —' }, { value: '1', label: '1 — Có' }, { value: '0', label: '0 — Không' }],
            Element_Type: [
              { value: '', label: '— Chọn loại phần tử —' },
              { value: '-1', label: '-1 — Danh mục' }, { value: '0', label: '0 — Văn bản' },
              { value: '1', label: '1 — Danh sách thả xuống' }, { value: '2', label: '2 — Danh sách thả xuống nhiều chọn' },
              { value: '3', label: '3 — Ngày (yyyy-MM-dd)' }, { value: '4', label: '4 — Giờ (HH:mm)' },
              { value: '5', label: '5 — Ngày giờ (yyyy-MM-dd HH:mm)' }, { value: '6', label: '6 — Số' },
            ],
          } : undefined}
          floatingSelector={editing.detail ? {
            // dot-1529 ElementFloatingSelector gốc trên Element_Name:
            // click/gõ mới tải GetYsList qua BFF blys-list sẵn có
            // (không tự tải lúc mount), cột ysdm/ysmc/yslxmc/ysdl,
            // chọn gán Element_Name/Element_Type/Element_ID/ysmxId
            // nguyên văn. Caption gốc 'Chọn chẩn đoán' là copy-paste
            // nên dùng 'Chọn phần tử' theo comment selector gốc.
            field: 'Element_Name',
            caption: 'Chọn phần tử',
            columns: [
              { key: 'ysdm', label: 'Mã phần tử' },
              { key: 'ysmc', label: 'Tên phần tử' },
              { key: 'yslxmc', label: 'Tên loại phần tử' },
              { key: 'ysdl', label: 'Phần tử cha' },
            ],
            load: async (keyword) => {
              const resp = await fetch(elementSelectorUrl(keyword));
              const j = (await resp.json()) as { ok: boolean; error?: string; data?: unknown };
              if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ');
              return rowsOf(j);
            },
            apply: elementSelectorEdits,
          } : undefined}
          floatingSelectors={editing.detail ? [{
            // dot-1555 ElementMxFloatingSelector gốc trên AreValuemc:
            // click/gõ mới tải GetElementMx qua BFF blysmx sẵn có với
            // keyword=ysmxId hiện tại trong edits (không lấy chữ đang
            // gõ, không tự tải lúc mount), cột ysmxcode/ysmxName,
            // chọn gán AreValuemc/AreValue nguyên văn. ysmxId rỗng
            // (chưa chọn phần tử) thì không dòng nào như gốc truy vấn
            // ysId='' — không fetch thừa, không bịa giá trị mặc định.
            field: 'AreValuemc',
            caption: 'Chọn giá trị phần tử',
            columns: [
              { key: 'ysmxcode', label: 'Mã' },
              { key: 'ysmxName', label: 'Giá trị' },
            ],
            load: async (_keyword, edits) => {
              const ysmxId = Object.entries(edits)
                .find(([k]) => k.toLowerCase() === 'ysmxid')?.[1] ?? '';
              if (!ysmxId.trim()) return [];
              const resp = await fetch(elementMxSelectorUrl(ysmxId));
              const j = (await resp.json()) as { ok: boolean; error?: string; data?: unknown };
              if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ');
              return rowsOf(j);
            },
            apply: elementMxSelectorEdits,
          }, {
            // dot-1573 TabColumnFloatingSelector gốc trên
            // Table_Column_Code: gốc chỉ gắn columnfloat() sau khi
            // bấm nút cây với TableName=Table_EnlishName của nút;
            // click/gõ mới tải GetTableColumnList qua BFF
            // table-columns với keyword=chữ đang gõ (không tự tải
            // lúc mount), cột column_id/columnName/columnType,
            // chọn gán Code/Colunn_Name/Type/No đúng handler gốc.
            // Chưa bấm cây (không biết bảng) thì không dòng nào —
            // không fetch thừa, vẫn gõ tay được như gốc trước khi
            // gắn selector.
            field: 'Table_Column_Code',
            caption: 'Chọn trường',
            columns: [
              { key: 'column_id', label: 'Số thứ tự' },
              { key: 'columnName', label: 'Trường' },
              { key: 'columnType', label: 'Kiểu trường' },
            ],
            load: async (keyword) => {
              if (!selectedTableEnglishName.trim()) return [];
              const resp = await fetch(tableColumnSelectorUrl(selectedTableEnglishName, keyword));
              const j = (await resp.json()) as { ok: boolean; error?: string; data?: unknown };
              if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ');
              return rowsOf(j);
            },
            apply: tableColumnSelectorEdits,
          }] : undefined}
          submitLabel={editing.detail ? 'Lưu chi tiết' : 'Lưu yếu tố'}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            // dot-1555 btn_edit gốc: Element_Type=1 mà AreValue trống
            // thì chặn lưu, không submit (gõ tay AreValuemc không đủ).
            if (editing.detail) {
              const defaultValueError = structureDetailDefaultValueError(entity);
              if (defaultValueError) {
                setMsg({ ok: false, text: defaultValueError });
                return;
              }
            }
            void submit('/api/emr/structure',
              { action: editing.detail ? 'submit-detail' : 'submit', entity, keyValue: editing.keyValue },
              'Đã lưu cấu trúc bệnh án.').then((r) => { if (r.ok === true) setEditing(null); });
          }}
        />
      )}
      <Notice msg={msg} />
    </>
  );
}

/** /benh-an/cau-truc/them — thêm yếu tố cấu trúc. */
export function StructureAddView() {
  const tree = useBff('/api/emr/structure?action=tree');
  const { busy, msg, submit } = useSubmit(() => tree.reload());
  const rows = rowsOf(tree.res);
  const [formKey, setFormKey] = useState(0);
  return (
    <>
      <State loading={tree.loading} res={tree.res} hasData={rows.length > 0}
        emptyText="Chưa có yếu tố cấu trúc nào — biểu mẫu thêm vẫn dùng trường mặc định bên dưới." />
      <EntityForm
        key={formKey}
        title="Thêm yếu tố cấu trúc bệnh án"
        initial={{}}
        fields={sampleFieldsOf(rows) ?? STRUCTURE_ADD_FIELDS}
        fieldKinds={STRUCTURE_ELEMENT_FIELD_KINDS}
        requiredFields={['Table_EngLish_Name','Table_Name','Regex']}
        floatingSelector={{
          // dot-1498 BindBlTableFloatingSelector gốc trên Table_Name:
          // click/gõ mới tải GetBlTable qua BFF bl-table sẵn có (không
          // tự tải lúc mount), cột bllxmc/relTB, chọn gán
          // Table_Name/Bllx/Table_EngLish_Name nguyên văn. Caption gốc
          // 'Chọn giá trị phần tử' là copy-paste từ ElementMx nên dùng
          // đúng nội dung cột 'Tên bệnh án'.
          field: 'Table_Name',
          caption: 'Chọn tên bệnh án',
          columns: [
            { key: 'bllxmc', label: 'Tên bệnh án' },
            { key: 'relTB', label: 'Tên bảng' },
          ],
          load: async (keyword) => {
            const resp = await fetch(blTableSelectorUrl(keyword));
            const j = (await resp.json()) as { ok: boolean; error?: string; data?: unknown };
            if (j.ok !== true) throw new Error(typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ');
            return rowsOf(j);
          },
          apply: blTableSelectorEdits,
        }}
        submitLabel="Thêm yếu tố"
        busy={busy}
        onCancel={() => setFormKey((k) => k + 1)}
        onSubmit={(entity) => {
          void submit('/api/emr/structure', { action: 'submit', entity, keyValue: '' },
            'Đã thêm yếu tố cấu trúc.').then((r) => { if (r.ok === true) setFormKey((k) => k + 1); });
        }}
      />
      <Notice msg={msg} />
      <p className="mt-3 text-sm">
        <Link prefetch={false} className="text-blue-700 underline" href="/benh-an/cau-truc">Về cây cấu trúc bệnh án</Link>
      </p>
    </>
  );
}

/** /quy-tac — quy tắc bệnh án MedicalRules. */
export function RulesView() {
  const [bllx, setBllx] = useState('');
  const [listUrl, setListUrl] = useState('/api/emr/rules?action=list&bllx=');
  const [editing, setEditing] = useState<Row | null>(null);
  const tree = useBff('/api/emr/rules?action=bllx-tree');
  const list = useBff(listUrl);
  const { busy, msg, setMsg, submit } = useSubmit(() => list.reload());
  const treeRows = rowsOf(tree.res);
  const rows = rowsOf(list.res);
  const openItem = async (r: Row) => {
    const id = rowKeyValue(r);
    const resp = await fetch(`/api/emr/rules?${new URLSearchParams({ action: 'item', id })}`);
    const j = await resp.json();
    // dot-1328: GetRuleItem trả list entity PascalCase — data[0] + map case
    // sang field form lowercase, nếu không form trống và id='' + czlx=update.
    if (j.ok === true) setEditing((ruleFormFromItem(j.data) ?? ruleFormFromItem(r) ?? r) as Row);
    else setMsg({ ok: false, text: `Lỗi: ${typeof j.error === 'string' && j.error.trim() ? j.error.trim() : 'không rõ'}` });
  };
  return (
    <>
      <h2 className="mt-4 text-base font-semibold text-slate-900">Loại văn bản áp quy tắc</h2>
      <State loading={tree.loading} res={tree.res} hasData={treeRows.length > 0}
        emptyText="Chưa có loại văn bản nào trong cây quy tắc." />
      <DataTable rows={treeRows} preferred={RULES_TREE_COLS}
        onRowClick={(r) => {
          const v = fieldText(r, ['bllx', 'Id', 'id', 'code']);
          setBllx(v);
          setListUrl(`/api/emr/rules?${new URLSearchParams({ action: 'list', bllx: v })}`);
        }} />
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setListUrl(`/api/emr/rules?${new URLSearchParams({ action: 'list', bllx })}`);
      }}>
        <Field label="Loại văn bản" value={bllx} onChange={setBllx} />
        <button type="submit" className={btnCls}>Tải quy tắc</button>
        <button type="button" className={ghostCls}
          onClick={() => setEditing({ bllx, rulesType: '', rulesDay: '', remark: '', px: '', id: '', czlx: 'insert' })}>
          Thêm quy tắc
        </button>
      </form>
      <h2 className="mt-5 text-base font-semibold text-slate-900">Danh sách quy tắc</h2>
      <State loading={list.loading} res={list.res} hasData={rows.length > 0}
        emptyText="Loại văn bản này chưa có quy tắc nào." />
      <DataTable rows={rows} preferred={['bllx', 'rulesType', 'rulesDay', 'remark', 'px', 'id']} maxCols={9}
        actions={(r) => (
          <>
            <button type="button" className={ghostCls} onClick={() => void openItem(r)}>Sửa</button>
            <ConfirmDelete label="Xóa" busy={busy}
              onConfirm={() => void submit('/api/emr/rules',
                { action: 'delete', id: rowKeyValue(r) }, 'Đã xóa quy tắc bệnh án.')} />
          </>
        )} />
      {editing && (
        <EntityForm title="Quy tắc bệnh án" initial={editing}
          fields={['bllx', 'rulesType', 'rulesDay', 'remark', 'px', 'id', 'czlx']} requiredFields={['bllx','rulesType','rulesDay','remark']}
          fieldKinds={RULES_FIELD_KINDS}
          submitLabel="Lưu quy tắc" busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            const body = {
              action: 'submit',
              bllx: String(entity.bllx ?? ''), rulesType: String(entity.rulesType ?? ''),
              rulesDay: String(entity.rulesDay ?? ''), remark: String(entity.remark ?? ''),
              px: String(entity.px ?? ''), id: String(entity.id || entity.Id || ''),
              czlx: String(entity.czlx ?? (entity.id || entity.Id ? 'update' : 'insert')),
            };
            void submit('/api/emr/rules', body, 'Đã lưu quy tắc bệnh án.')
              .then((r) => { if (r.ok === true) setEditing(null); });
          }} />
      )}
      <Notice msg={msg} />
    </>
  );
}

/** /quan-ly-benh-an + {xem,chan-doan,hieu-luc} — Blctgl cây CRUD + chẩn đoán. */
export function BlctglView({ mode }: { mode: 'main' | 'xem' | 'chan-doan' | 'hieu-luc' }) {
  const [parentId, setParentId] = useState('');
  const [qx, setQx] = useState('1');
  const [keyword, setKeyword] = useState('');
  const [zdlx, setZdlx] = useState('');
  const [treeUrl, setTreeUrl] = useState('/api/emr/blctgl?action=tree&parentId=&qx=1');
  const [diagUrl, setDiagUrl] = useState('/api/emr/blctgl?action=diag&keyword=&zdlx=&rows=50');
  const [editing, setEditing] = useState<{ entity: Row; keyValue: string } | null>(null);
  const tree = useBff(treeUrl);
  const diag = useBff(diagUrl);
  const { busy, msg, submit } = useSubmit(() => { tree.reload(); diag.reload(); });
  const treeRows = rowsOf(tree.res);
  const diagRows = rowsOf(diag.res);
  const readOnly = mode === 'xem';
  return (
    <>
      {(mode === 'main' || mode === 'xem' || mode === 'hieu-luc') && (
        <>
          <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
            e.preventDefault();
            setTreeUrl(`/api/emr/blctgl?${new URLSearchParams({ action: 'tree', parentId, qx })}`);
          }}>
            <Field label="Mã mục cha" value={parentId} onChange={setParentId} />
            <Field label={mode === 'hieu-luc' ? 'Quyền/hiệu lực' : 'Quyền'} value={qx} onChange={setQx} options={[{ value: '1', label: '1 — Cá nhân' }, { value: '2', label: '2 — Khoa' }, { value: '0', label: '0 — Toàn viện' }]} />
            <button type="submit" className={btnCls}>Tải cây danh mục</button>
            {!readOnly && (
              <button type="button" className={ghostCls}
                onClick={() => setEditing({ entity: { parentId }, keyValue: '' })}>
                Thêm mục danh mục
              </button>
            )}
          </form>
          <h2 className="mt-5 text-base font-semibold text-slate-900">Cây danh mục quản lý bệnh án</h2>
          <State loading={tree.loading} res={tree.res} hasData={treeRows.length > 0}
            emptyText="Chưa có mục danh mục nào ở cấp đã chọn." />
          <DataTable rows={treeRows} preferred={BLCTGL_COLS} maxCols={9}
            onRowClick={(r) => setParentId(rowKeyValue(r))}
            actions={readOnly ? undefined : (r) => (
              <>
                <button type="button" className={ghostCls}
                  onClick={() => setEditing({ entity: r, keyValue: rowKeyValue(r) })}>Sửa</button>
                <ConfirmDelete label="Xóa" busy={busy}
                  onConfirm={() => void submit('/api/emr/blctgl',
                    { action: 'delete', keyValue: rowKeyValue(r) }, 'Đã xóa mục danh mục bệnh án.')} />
              </>
            )} />
          {mode === 'hieu-luc' && (
            <LimitNote>Hiệu lực/quyền mục danh mục sửa qua trường mlqx của mục — bấm Sửa ở dòng cần đổi.</LimitNote>
          )}
        </>
      )}
      {(mode === 'main' || mode === 'xem' || mode === 'chan-doan') && (
        <>
          <form className="mt-5 flex flex-wrap items-end gap-2" onSubmit={(e) => {
            e.preventDefault();
            setDiagUrl(`/api/emr/blctgl?${new URLSearchParams({ action: 'diag', keyword, zdlx, rows: '50' })}`);
          }}>
            <Field label="Từ khóa chẩn đoán" value={keyword} onChange={setKeyword} />
            <Field label="Loại chẩn đoán" value={zdlx} onChange={setZdlx} options={[{ value: '', label: 'Tất cả' }, { value: '1', label: '1 — Chẩn đoán Tây y' }, { value: '2', label: '2 — Chẩn đoán Đông y' }]} />
            <button type="submit" className={btnCls}>Tìm chẩn đoán</button>
          </form>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Chẩn đoán quản lý bệnh án</h2>
          <State loading={diag.loading} res={diag.res} hasData={diagRows.length > 0}
            emptyText="Không có chẩn đoán nào khớp từ khóa." />
          {diagRows.length > 0 && (
            <p className="mt-2 text-sm text-slate-600">{diagRows.length}{totalOf(diag.res) ? ` / ${totalOf(diag.res)}` : ''} chẩn đoán</p>
          )}
          <DataTable rows={diagRows} preferred={DIAG_COLS} maxCols={9} />
        </>
      )}
      {editing && (
        <EntityForm title="Mục danh mục quản lý bệnh án" initial={editing.entity}
          fields={editing.keyValue ? undefined : sampleFieldsOf(treeRows)} requiredFields={['mc']} ensureFields={['ctnr','mlmc','mlqx']} fieldTypes={{ ctnr: 'textarea' }}
          fieldKinds={BLCTGL_FIELD_KINDS}
          fieldOptions={{ mlqx: [{ value: '', label: '— Chọn quyền —' }, { value: '1', label: '1 — Cá nhân' }, { value: '2', label: '2 — Khoa' }, { value: '0', label: '0 — Toàn viện' }] }}
          submitLabel="Lưu mục" busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={(entity) => {
            // dot-1332: type='mulu' khi tạo mục gốc + map qx (blctglSubmitFields).
            const f = blctglSubmitFields(entity, parentId, editing.keyValue, qx);
            void submit('/api/emr/blctgl', {
              action: 'submit', entity: f.entity, keyValue: editing.keyValue,
              type: f.type, mlqx: f.mlqx, mlmc: f.mlmc, parentId: f.parentId,
            }, 'Đã lưu mục danh mục bệnh án.').then((r) => { if (r.ok === true) setEditing(null); });
          }} />
      )}
      <Notice msg={msg} />
    </>
  );
}

/** /benh-an-ngoai-tru — danh sách + bệnh nhân + cây văn bản ngoại trú. */
export function OutpatientView() {
  // Mặc định mjzbz=1 (khám ngoại trú thông thường) để trang load dữ liệu
  // ngay khi mở — backend coi rỗng là không hợp lệ (dot-145 fix verifier).
  const [mjzbz, setMjzbz] = useState('1');
  const [keyword, setKeyword] = useState('');
  const [url, setUrl] = useState('/api/emr/outpatient?action=list&mjzbz=1&keyword=&rows=50');
  const [mzh, setMzh] = useState('');
  const list = useBff(url);
  const pat = useBff(mzh ? `/api/emr/outpatient?action=pat&mzh=${encodeURIComponent(mzh)}` : null);
  const tree = useBff(mzh ? `/api/emr/outpatient?action=tree&mzh=${encodeURIComponent(mzh)}` : null);
  const rows = rowsOf(list.res);
  const treeRows = rowsOf(tree.res);
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/emr/outpatient?${new URLSearchParams({ action: 'list', mjzbz, keyword, rows: '50' })}`);
      }}>
        <Field label="Loại khám" value={mjzbz} onChange={setMjzbz} options={[{ value: '1', label: '1 — Ngoại trú' }, { value: '2', label: '2 — Cấp cứu' }]} />
        <Field label="Từ khóa" value={keyword} onChange={setKeyword} />
        <button type="submit" className={btnCls}>Tìm bệnh án ngoại trú</button>
      </form>
      <State loading={list.loading} res={list.res} hasData={rows.length > 0}
        emptyText="Không có bệnh án ngoại trú nào khớp điều kiện." />
      {rows.length > 0 && (
        <p className="mt-4 text-sm text-slate-600">{rows.length}{totalOf(list.res) ? ` / ${totalOf(list.res)}` : ''} lượt ngoại trú — bấm dòng để xem bệnh nhân + cây văn bản</p>
      )}
      <DataTable rows={rows} preferred={OUTPATIENT_COLS} maxCols={9}
        onRowClick={(r) => setMzh(fieldText(r, ['mzh', 'Mzh']))} />
      {mzh && (
        <>
          <State loading={pat.loading} res={pat.res} hasData={!!pat.res?.data}
            emptyText="Không tìm thấy bệnh nhân ngoại trú với mã này." />
          <DetailList data={(pat.res?.data as Row | null) ?? null} title={`Bệnh nhân ngoại trú — ${mzh}`} />
          <h2 className="mt-5 text-base font-semibold text-slate-900">Cây văn bản ngoại trú</h2>
          <State loading={tree.loading} res={tree.res} hasData={treeRows.length > 0}
            emptyText="Lượt ngoại trú chưa có văn bản bệnh án nào." />
          <DataTable rows={treeRows} preferred={OUTPATIENT_TREE_COLS} />
        </>
      )}
    </>
  );
}

/**
 * Render dữ liệu BASY in được. Shape payload GetBasyReportData (backend
 * EmrController.GetBasyReportData): { main: object trang bìa, diag: mảng
 * chẩn đoán, op: mảng phẫu thuật, fee: object viện phí } — DetailList chỉ
 * hiện trường scalar nên phải bóc `main`/`fee`, không render thẳng payload
 * (dot-145 fix verifier: trang trống dù API có dữ liệu).
 */
export function BasyReport({ data }: { data: Row }) {
  const asRow = (v: unknown): Row | null =>
    v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Row) : null;
  const asRows = (v: unknown): Row[] =>
    Array.isArray(v) ? v.filter((r): r is Row => r !== null && typeof r === 'object') : [];
  const main = asRow(data.main);
  const fee = asRow(data.fee);
  const diag = asRows(data.diag);
  const op = asRows(data.op);
  // Payload phẳng thật (không khóa main/diag/op/fee) vẫn render như
  // cũ; shape BASY có main null hợp lệ (dot-2268) không coi là phẳng
  // để tránh render trùng diag/op ở mục lồng.
  const hasBasyShape = ['main', 'diag', 'op', 'fee'].some((k) => k in data);
  const flat = hasBasyShape ? null : data;
  // dot-1356: mục lồng hiện key ở h3 — key thuộc denylist dot-1344
  // (nhạy cảm/kỹ thuật/credential) không render cả mục.
  const nested = flat
    ? Object.entries(flat).filter(
        (entry): entry is [string, Row[]] =>
          !isDeniedAutoColumn(entry[0])
          && Array.isArray(entry[1]) && entry[1].length > 0 && typeof entry[1][0] === 'object',
      )
    : [];
  return (
    <div className="mt-4 rounded border border-slate-300 bg-white p-4 print:border-0 print:p-0">
      <h2 className="text-center text-lg font-bold text-slate-900">TRANG BÌA BỆNH ÁN</h2>
      <DetailList data={main ?? flat} />
      {diag.length > 0 && (
        <section className="mt-4">
          <h3 className="text-base font-semibold text-slate-900">Chẩn đoán</h3>
          <DataTable rows={diag} maxCols={10} />
        </section>
      )}
      {op.length > 0 && (
        <section className="mt-4">
          <h3 className="text-base font-semibold text-slate-900">Phẫu thuật / thủ thuật</h3>
          <DataTable rows={op} maxCols={10} />
        </section>
      )}
      {fee && <DetailList data={fee} title="Viện phí" />}
      {nested.map(([k, rows]) => (
        <section key={k} className="mt-4">
          <h3 className="text-base font-semibold text-slate-900">{labelOf(k)}</h3>
          <DataTable rows={rows} maxCols={10} />
        </section>
      ))}
    </div>
  );
}

/** /bao-cao + /benh-an/xem-truoc — BasyReportData render trang bìa in được. */
export function ReportView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [applied, setApplied] = useState(initialZyh || DEFAULT_ZYH);
  const { res, loading } = useBff(`/api/emr/home?action=basy-report&zyh=${encodeURIComponent(applied)}`);
  const data = (res?.data as Row | null) ?? null;
  // dot-2268: SUCCESS luôn {main,diag,op,fee} nhưng main/fee null +
  // diag/op [] là chưa có dữ liệu trang bìa thật, hiện rỗng trung
  // thực thay khung báo cáo trống.
  const hasBasy = !!data && (data.main != null || data.fee != null
    || (Array.isArray(data.diag) && data.diag.length > 0)
    || (Array.isArray(data.op) && data.op.length > 0));
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2 print:hidden" onSubmit={(e) => { e.preventDefault(); setApplied(zyh.trim()); }}>
        <Field label="Số nhập viện" value={zyh} onChange={setZyh} />
        <button type="submit" className={btnCls}>Tải báo cáo trang bìa</button>
        <button type="button" className={ghostCls} disabled={!data} onClick={() => window.print()}>
          In trang bìa
        </button>
      </form>
      <State loading={loading} res={res} hasData={hasBasy}
        emptyText="Bệnh nhân chưa có dữ liệu trang bìa BASY để báo cáo." />
      {data && hasBasy && <BasyReport data={data} />}
      <LimitNote>
        Báo cáo dựng từ dữ liệu gốc (trang bìa + chẩn đoán + phẫu thuật) ngay trên cổng —
        SSRS ngoài của bản gốc không có trong contract, bố cục in là bản web tương đương nội dung.
      </LimitNote>
    </>
  );
}

/** /mau-benh-an/cau-hinh — phân công quyền mẫu; soạn mẫu DCSoft ghi giới hạn. */
export function TemplateDutyView() {
  const [blmbId, setBlmbId] = useState('');
  const [dutyUrl, setDutyUrl] = useState<string | null>(null);
  const [list, setList] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const templates = useBff('/api/benh-an/mau');
  const duty = useBff(dutyUrl);
  const { busy, msg, submit } = useSubmit(() => duty.reload());
  const tplRows = rowsOf(templates.res);
  const dutyRows = list ?? rowsOf(duty.res);
  return (
    <>
      <LimitNote>
        Trang này nối phân công quyền mẫu thật. Soạn/sửa nội dung
        mẫu gốc bằng trình soạn gốc vẫn bị chặn cứng —
        không sửa template gốc; nạp HTML mẫu để soạn văn bản cho bệnh nhân ở trang soạn ghi chép.
      </LimitNote>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setList(null);
        setDutyUrl(`/api/emr/template-duty?${new URLSearchParams({ action: 'duty', blmbId })}`);
      }}>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
          Mẫu bệnh án
          <select className={inputCls} value={blmbId} onChange={(e) => setBlmbId(e.target.value)}>
            <option value="">— Chọn mẫu —</option>
            {tplRows.map((t, i) => {
              const id = fieldText(t, ['Id', 'id', 'Mbbm']);
              return <option key={i} value={id}>{fieldText(t, ['Mbbm'])} — {fieldText(t, ['Mbmc'])}</option>;
            })}
          </select>
        </label>
        <Field label="Hoặc nhập mã mẫu" value={blmbId} onChange={setBlmbId} />
        <button type="submit" className={btnCls} disabled={!blmbId}>Tải phân công quyền</button>
      </form>
      <State loading={templates.loading} res={templates.res} hasData={tplRows.length > 0}
        emptyText="Chưa tải được danh sách mẫu bệnh án." />
      {dutyUrl && (
        <>
          <h2 className="mt-5 text-base font-semibold text-slate-900">Phân công quyền mẫu — {blmbId}</h2>
          <State loading={duty.loading} res={duty.res} hasData={dutyRows.length > 0}
            emptyText="Mẫu chưa được phân công quyền cho ai." />
          <DataTable rows={dutyRows} maxCols={9}
            actions={(r) => {
              const i = dutyRows.indexOf(r);
              return (
                <>
                  <button type="button" className={ghostCls} onClick={() => setEditing(i)}>Sửa dòng</button>
                  <ConfirmDelete label="Bỏ dòng" busy={busy}
                    onConfirm={() => setList(dutyRows.filter((_, j) => j !== i))} />
                </>
              );
            }} />
          {editing !== null && dutyRows[editing] && (
            <EntityForm title={`Sửa phân công dòng ${editing + 1}`} initial={dutyRows[editing]}
              fields={Object.keys(dutyRows[editing]).length === 0 ? sampleFieldsOf(dutyRows) : undefined}
              fieldKinds={TEMPLATE_DUTY_FIELD_KINDS}
              submitLabel="Áp dụng vào danh sách" busy={busy}
              onCancel={() => setEditing(null)}
              onSubmit={(entity) => {
                setList(dutyRows.map((r, j) => (j === editing ? entity : r)));
                setEditing(null);
              }} />
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={ghostCls}
              onClick={() => { setList([...dutyRows, {}]); setEditing(dutyRows.length); }}>
              Thêm dòng phân công
            </button>
            <button type="button" className={btnCls} disabled={busy || !blmbId}
              onClick={() => void submit('/api/emr/template-duty',
                { action: 'assign', list: dutyRows, mbId: blmbId },
                'Đã lưu phân công quyền mẫu.')}>
              Lưu phân công quyền mẫu
            </button>
          </div>
        </>
      )}
      <Notice msg={msg} />
    </>
  );
}
