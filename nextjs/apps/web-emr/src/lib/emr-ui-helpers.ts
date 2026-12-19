/**
 * Helper thuần cho UI EMR dot-145 (client + unit test): đọc trường không phân
 * biệt hoa/thường (API .NET trả PascalCase/camelCase tùy entity), chọn cột
 * bảng, dựng form entity từ dòng thật, gộp sửa đổi giữ nguyên trường lồng,
 * parse đoạn lượng vào/ra (Srl/Scl), làm sạch HTML văn bản trước khi render.
 */

export type EmrUiRow = Record<string, unknown>;

/** Lấy trường theo danh sách tên ứng viên, không phân biệt hoa/thường. */
export function getField(row: EmrUiRow | null | undefined, names: string[]): unknown {
  if (!row) return undefined;
  const byLower = new Map(Object.keys(row).map((k) => [k.toLowerCase(), k]));
  for (const name of names) {
    const key = byLower.get(name.toLowerCase());
    if (key !== undefined && row[key] !== null && row[key] !== undefined && row[key] !== '') {
      return row[key];
    }
  }
  return undefined;
}

export function fieldText(row: EmrUiRow | null | undefined, names: string[]): string {
  const v = getField(row, names);
  return v === undefined ? '' : String(v);
}

/** Khóa dòng cho sửa/xóa: thử các tên khóa gốc thường gặp. */
export function rowKeyValue(row: EmrUiRow, extraNames: string[] = []): string {
  // dot-1328: KHÔNG fallback zyh/mzh — đó là khóa bệnh nhân, không phải PK
  // dòng; row thiếu Id (vd form thêm mới {zyh}) phải trả '' để UI dựng form
  // thêm mới thay vì gửi zyh làm keyValue sửa/xóa. Mọi caller hiện tại đều
  // có Id/id/keyValue/blid thật (quét idfield-scan §3.1).
  return fieldText(row, [...extraNames, 'Id', 'id', 'keyValue', 'blid', 'BlId']);
}

/**
 * dot-1328 Rules sửa: GetRuleItem backend trả LIST entity PascalCase
 * (MrWritingRulesEntity Bllx/RulesType/RulesDay/Remark/Px/Id) trong khi form
 * + SubmitRule DTO dùng lowercase (bllx/rulesType/.../id/czlx). Lấy data[0]
 * (chấp nhận cả object đơn) và map case; czlx suy từ id thật.
 */
export function ruleFormFromItem(data: unknown): EmrUiRow | null {
  const item = Array.isArray(data) ? data[0] : data;
  if (!item || typeof item !== 'object') return null;
  const row = item as EmrUiRow;
  const id = fieldText(row, ['Id', 'id']);
  return {
    bllx: fieldText(row, ['Bllx', 'bllx']),
    rulesType: fieldText(row, ['RulesType', 'rulesType']),
    rulesDay: fieldText(row, ['RulesDay', 'rulesDay']),
    remark: fieldText(row, ['Remark', 'remark']),
    px: fieldText(row, ['Px', 'px']),
    id,
    czlx: id ? 'update' : 'insert',
  };
}

/**
 * dot-1328 TemplateDuty assign: DTO AssignTemplateDutyRequest.list là JSON
 * STRING [{gxId,dutyCode,dutyName,ctrlLevel(int),zt(string)}]
 * (TemplateCtrlRequestDto), còn GetTemplateDuty trả row khóa `Id`
 * (isnull(b.Id,newid())Id) — map Id→gxId rồi JSON.stringify, bỏ trường thừa
 * (mbId/OrganizeId/CreateTime...) để không gửi khóa lạ.
 */
export function templateDutyListJson(rows: EmrUiRow[]): string {
  return JSON.stringify(rows.map((r) => ({
    gxId: fieldText(r, ['gxId', 'Id', 'id']),
    dutyCode: fieldText(r, ['dutyCode', 'DutyCode']),
    dutyName: fieldText(r, ['dutyName', 'DutyName']),
    ctrlLevel: Number(getField(r, ['ctrlLevel', 'CtrlLevel']) ?? 0) || 0,
    zt: String(getField(r, ['zt', 'Zt']) ?? '1'),
  })));
}

/**
 * dot-1328 SubmitHljl: DTO SubmitHljlRequest.data là List<HljldataVO> +
 * blId/zyh riêng — bọc data:[data], không gửi object đơn.
 */
export function hljlSubmitPayload(data: EmrUiRow, blId: string, zyh: string) {
  return { data: [data], blId, zyh };
}

/**
 * dot-1332 (emr-preferred-fieldtext-scan): preferred theo TÊN THẬT của VO/
 * serializer EMR.API từng endpoint (kiểm cả kế thừa + SQL select). Tên sai
 * bị pickColumns bỏ lặng lẽ rồi lấp cột audit/mã nội bộ — khóa bằng unit
 * test dot1332 với row mẫu đúng shape VO. PAT_COLS hợp nhất 4 scope
 * my/ward/discharged/list (phần PAT_COLS của dot-1312 BLOCKED gộp vào đây):
 * sex/age/cqrq/RecordStu là tên thật (xb/nl/cyrq/bazt không tồn tại), age chỉ
 * my/ward/discharged còn birth chỉ list, bqmc không scope nào trả (DTO thiếu
 * property) và blh trống ở my (SQL không select) nên bỏ khỏi mảng chung.
 */
export const PAT_COLS = ['zyh', 'xm', 'sex', 'age', 'birth', 'cwmc', 'ryrq', 'cqrq', 'zdmc', 'ysmc', 'RecordStu'];
/** PatMedRecordTreeVO: Name/Docname/Blrq/Blzt/bllx/BlId (không có blmc). */
export const TREE_COLS = ['Name', 'docname', 'blrq', 'blzt', 'bllx', 'blid'];
export const OUTPATIENT_TREE_COLS = ['Name', 'docname', 'blrq', 'blzt', 'bllx'];
/** CqyzPrintVo đủ tzsj/deptname; LsyzPrintVo là zfsj/wardname — tách mảng. */
export const YZ_COLS_CQ = ['xmmc', 'yzpcmc', 'kssj', 'tzsj', 'ysgh', 'deptname', 'bedCode', 'yzzt'];
export const YZ_COLS_LS = ['xmmc', 'yzpcmc', 'kssj', 'zfsj', 'ysgh', 'wardname', 'bedCode', 'yzzt'];
/** bl_ElementDomainEntity: Table_Name/Table_EngLish_Name/Bllx/Px/Zt/Id. */
export const STRUCTURE_COLS = ['Table_Name', 'Table_EngLish_Name', 'Bllx', 'Id', 'Px', 'Zt'];
/** bl_bllxEntity (Rules-tree): bỏ text/name thừa không tồn tại. */
export const RULES_TREE_COLS = ['bllxmc', 'Id', 'bllx', 'ParentId', 'IsRoot'];
/** Blctgl: gốc wrapper {text,id,parentId}, con BlctglEntity {mc,qx,ctnr,zt}. */
export const BLCTGL_COLS = ['text', 'mc', 'id', 'parentId', 'qx', 'ctnr', 'zt'];
/** DiagnoseDTO qua SQL zdCode/zdmc zdName/icd10/zdlx (không zddm/zdmc/pym). */
export const DIAG_COLS = ['zdCode', 'zdName', 'icd10', 'zdlx'];
/** TreatEntityVO: nlshow/ghksmc/zlkssj, không có zdmc. */
export const OUTPATIENT_COLS = ['mzh', 'xm', 'xb', 'nlshow', 'ghksmc', 'zlkssj'];
/** InpWardPatTreeVO: hzxm/sex/nl/bqmc/rqrq (không text/xm/cwmc). */
export const NURSING_PAT_COLS = ['zyh', 'hzxm', 'sex', 'nl', 'bqmc', 'rqrq'];
/** HljldataVO: jlrq/jlwzsj/bqhlcontent/hsqm/zt (không rq/sj/nr). */
export const HLJL_COLS = ['jlrq', 'jlwzsj', 'bqhlcontent', 'hsqm', 'zt'];
/** AdviceListGridVO: yznr/yzlx/kssj/tzsj/ysmc/yzzt. */
export const ADVICE_COLS = ['yznr', 'yzlx', 'kssj', 'tzsj', 'ysmc', 'yzzt'];
/** Lis/PacsReportSqdhValueVo: sqdh/xm/sqsj/ztmc/syncStatus (xmmc/xb/xmCode/zje bị comment trong VO). */
export const LIS_PACS_COLS = ['sqdh', 'xm', 'sqsj', 'ztmc', 'syncStatus'];
/** Blys: gốc wrapper {text,id,parentId}, con BlysEntity {ysmc,yssjid,yscode}. */
export const BLYS_TREE_COLS = ['text', 'ysmc', 'id', 'parentId', 'yssjid', 'yscode'];
export const BLYS_GRID_COLS = ['ysmc', 'yscode', 'px', 'zt'];
/** BasyOpDto: SSJCZMC/SSJCZBM/SSJCZRQ/SZMC/MZFS/SSJB. */
export const SURGERY_COLS = ['SSJCZMC', 'SSJCZBM', 'SSJCZRQ', 'SZMC', 'MZFS', 'SSJB'];

/**
 * dot-1332 IsRoot an toàn: PatMedRecordTreeVO không có IsRoot (chỉ shape
 * Manage mới có) nên không dựa vào nó một mình — văn bản thật phải có BlId
 * riêng; KHÔNG fallback Id/id (nút nhóm mang Id sẽ bị coi là văn bản, link
 * Soạn/Xóa/Gộp sai đối tượng). IsRoot='1' nếu backend bổ sung sau vẫn chặn.
 */
export function isRecordDoc(row: EmrUiRow): boolean {
  return fieldText(row, ['IsRoot', 'isRoot']) !== '1'
    && !!fieldText(row, ['blid', 'BlId']);
}

/**
 * dot-1332 Blctgl submit: form không nguồn nào có trường `type` nên trước
 * đây type luôn '' — tạo mục gốc không vào nhánh mulu của SubmitBlctgl
 * (parentId='0', qx=mlqx, mc=mlmc), dòng mới parentId='' + qx=0 không hiện
 * ở cây nào. Tạo mới không cha -> type='mulu'; mlqx rỗng lấy quyền đang lọc
 * cây (fallbackQx); mlmc lấy mc người dùng gõ; qx map vào entity cho nhánh
 * mục con (backend giữ entity.qx) khi có mlqx thật, không ghi đè khi sửa.
 */
export function blctglSubmitFields(
  entity: EmrUiRow, parentIdState: string, keyValue: string, fallbackQx: string,
): { entity: EmrUiRow; type: string; mlqx: string; mlmc: string; parentId: string } {
  const parentId = fieldText(entity, ['parentId']) || parentIdState;
  // Fallback quyền lọc chỉ khi tạo mới — sửa mục không được ghi đè qx gốc
  // (trừ khi người dùng chọn mlqx tường minh trong form).
  const explicitMlqx = fieldText(entity, ['mlqx']);
  const mlqx = explicitMlqx || (!keyValue ? fallbackQx : '');
  const mlmc = fieldText(entity, ['mlmc', 'mc', 'name', 'text']);
  const isRootCreate = !keyValue && !parentId;
  return {
    entity: mlqx ? { ...entity, qx: mlqx } : entity,
    type: isRootCreate ? 'mulu' : '',
    mlqx,
    mlmc,
    parentId,
  };
}

/**
 * Cột bảng: cột ưu tiên (nếu có trong dữ liệu) trước, rồi các trường vô hướng
 * còn lại theo thứ tự xuất hiện; tối đa `max` cột để mobile không vỡ layout
 * (bảng vẫn cuộn ngang trong khung).
 */
export function pickColumns(rows: EmrUiRow[], preferred: string[] = [], max = 8): string[] {
  if (rows.length === 0) return preferred.slice(0, max);
  const present = new Map<string, string>();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      if (v === null || typeof v !== 'object') present.set(k.toLowerCase(), k);
    }
  }
  const cols: string[] = [];
  for (const p of preferred) {
    const actual = present.get(p.toLowerCase());
    if (actual && !cols.includes(actual)) cols.push(actual);
  }
  for (const actual of present.values()) {
    if (cols.length >= max) break;
    if (!cols.includes(actual)) cols.push(actual);
  }
  return cols.slice(0, max);
}

/** Trường vô hướng của entity để dựng form sửa (bỏ object/array lồng). */
export function scalarEntries(row: EmrUiRow): [string, string][] {
  return Object.entries(row)
    .filter(([, v]) => v === null || typeof v !== 'object')
    .map(([k, v]) => [k, v === null || v === undefined ? '' : String(v)]);
}

/**
 * Gộp giá trị form (chuỗi) vào entity gốc: giữ nguyên trường lồng không sửa,
 * ép lại số/bool theo kiểu gốc khi parse được, chuỗi rỗng giữ rỗng (không
 * tự ý thành null — backend/domain gốc quyết).
 */
export function applyEntityEdits(original: EmrUiRow, edits: Record<string, string>): EmrUiRow {
  const out: EmrUiRow = { ...original };
  for (const [k, raw] of Object.entries(edits)) {
    const orig = original[k];
    if (typeof orig === 'number' && raw.trim() !== '' && !Number.isNaN(Number(raw))) {
      out[k] = Number(raw);
    } else if (typeof orig === 'boolean' && (raw === 'true' || raw === 'false')) {
      out[k] = raw === 'true';
    } else {
      out[k] = raw;
    }
  }
  return out;
}

/**
 * Đoạn lượng vào/ra điều dưỡng: mỗi dòng "khóa=giá trị; khóa=giá trị".
 * Dòng trống bỏ qua; đoạn không có '=' giữ ở trường `value`.
 */
export function parseSegments(text: string): EmrUiRow[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const seg: EmrUiRow = {};
      for (const part of line.split(';')) {
        const p = part.trim();
        if (!p) continue;
        const eq = p.indexOf('=');
        if (eq > 0) seg[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
        else seg.value = p;
      }
      return seg;
    });
}

export function formatSegments(rows: EmrUiRow[]): string {
  return rows
    .map((r) =>
      Object.entries(r)
        .filter(([, v]) => v === null || typeof v !== 'object')
        .map(([k, v]) => `${k}=${v ?? ''}`)
        .join('; '),
    )
    .join('\n');
}

/**
 * Làm sạch HTML văn bản bệnh án trước khi render xem trước/in: bỏ script,
 * iframe/object/embed, thuộc tính on* và href/src javascript:. Nội dung gốc
 * từ DB bệnh viện (file dùng chung) — vẫn không render script lạ.
 */
export function sanitizeRecordHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|form)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\/?\s*(script|iframe|object|embed|form|link|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '');
}

/** HTML → text thuần cho textarea sửa khi không dùng contenteditable. */
export function htmlToText(html: string): string {
  return sanitizeRecordHtml(html)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|tr|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Text thuần → HTML đoạn văn đơn giản (escape trước, không chèn markup lạ). */
export function textToHtml(text: string): string {
  const esc = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return esc
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, '<br/>')}</p>`)
    .join('');
}
