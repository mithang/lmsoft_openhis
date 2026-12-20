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
  // dot-2050: fieldText nuôi keyValue sửa/xóa + option/mã hiển thị.
  // Chuỗi giữ nguyên, số hữu hạn/bool String(v) như cũ; object/mảng/
  // số không hữu hạn -> '' thay '[object Object]' làm khóa ma.
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (typeof v === 'boolean') return String(v);
  return '';
}

/** dot-2069: khớp từ khóa trên mọi ô dòng — chỉ chuỗi thật/số hữu
 * hạn (String(v) cũ khớp giả mảng/bool/Infinity/object-toString). */
export function rowMatchesKeyword(row: EmrUiRow, keyword: string): boolean {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return true;
  return Object.values(row).some((v) =>
    (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '')
      .toLowerCase()
      .includes(kw),
  );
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
 * dot-1463 empty: gốc FormQX.AcceptClick chỉ push dòng lev!="0"
 * (EnummbqxFp non=0/read=1/edit=2); không chọn dòng nào thì list="[]"
 * gửi đi và TempCtrlAssigned foreach rỗng = no-op thành công, KHÔNG xóa
 * phân công cũ. Dòng ctrlLevel=0/rỗng ({}) mà Next gửi trước đây bị
 * backend insert thành dòng "Chưa phân bổ" zt='1' (dutyCode rỗng nếu
 * dòng trống) — lọc tại đây như gốc. Tắt phân công vẫn đi qua
 * ctrlLevel 1/2 + zt='0' (toggle gốc giữ checkbox đã chọn).
 */
function ctrlLevelOf(v: unknown): number {
  // dot-2099: ctrlLevel DTO int (TemplateCtrlRequestDto) — Number()
  // trần nhận '0x2'->2/'1e1'->10/2.5/2147483648 thành mức quyền giả
  // hoặc bind int lỗi mờ; chỉ nguyên int32 thập phân thuần, rác -> 0
  // rồi lọc như gốc lev=0 (mẫu TEMPLATE_DUTY_FIELD_KINDS int).
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= -2147483648 && v <= 2147483647 ? v : 0;
  }
  if (typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return n >= -2147483648 && n <= 2147483647 ? n : 0;
  }
  return 0;
}

export function templateDutyListJson(rows: EmrUiRow[]): string {
  return JSON.stringify(rows
    .map((r) => ({
      gxId: fieldText(r, ['gxId', 'Id', 'id']),
      dutyCode: fieldText(r, ['dutyCode', 'DutyCode']),
      dutyName: fieldText(r, ['dutyName', 'DutyName']),
      // dot-2069: Number(['2']/true/'Infinity') cũ gửi mức giả/JSON null;
      // chỉ số hữu hạn/chuỗi số thật, rác -> 0 rồi lọc như gốc lev=0.
      // zt qua fieldText: mảng/object/Infinity -> '' -> mặc định '1' như vắng.
      ctrlLevel: ctrlLevelOf(getField(r, ['ctrlLevel', 'CtrlLevel'])),
      zt: fieldText(r, ['zt', 'Zt']) || '1',
    }))
    .filter((r) => r.ctrlLevel !== 0));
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
 * sex/age/cqrq/RecordStu là tên thật (xb/nl/cyrq/bazt không tồn tại), birth
 * chỉ list, blh trống ở my (SQL không select) nên bỏ khỏi mảng chung.
 * dot-1439: list (GetPatList/PatListVO) nay cũng trả age + bqmc (VO bổ sung
 * property, SQL age từ birth) nhưng 3 scope DTO còn lại không có bqmc nên
 * PAT_COLS chung vẫn không chứa bqmc — home đọc bqmc trực tiếp.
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
/**
 * dot-1529 cột chi tiết cấu trúc đúng lưới Bljgh/Index.cshtml gốc:
 * cột hiện Table_Column_Code/Colunn_Name/Column_Type/Column_No/
 * Element_ID/Element_Name/Element_Type/Element_Type_Name/AreValuemc/
 * Sybz; Id/AreValue/ysmxId/Px gốc hidden. Trước đây DataTable không
 * preferred nên tự lấp Id/ElementId/Table_Name rồi cắt ở 9 cột trước
 * Element_Type/Sybz, header các khóa chi tiết rơi về 'Trường dữ liệu'.
 */
export const STRUCTURE_DETAIL_COLS = [
  'Table_Column_Code', 'Table_Colunn_Name', 'Table_Column_Type', 'Table_Column_No',
  'Element_ID', 'Element_Name', 'Element_Type', 'Element_Type_Name', 'AreValuemc', 'Sybz',
];
/**
 * dot-1489 fallback thêm cấu trúc khi cây rỗng, đúng BlmlAdd.cshtml gốc:
 * hiện Table_EngLish_Name/Table_Name/Regex (bắt buộc) + Px, ẩn Id/Bllx (Bllx do
 * floating selector của Table_Name gán). dot-1498 đã wire selector đó
 * (BindBlTableFloatingSelector gốc) nhưng Bllx vẫn hiện thành trường nhập
 * để thấy/sửa giá trị selector gán và payload hợp lệ vẫn gửi được Bllx
 * như gốc kể cả khi không chọn; Id ẩn không hiện (thêm mới keyValue=''
 * như gốc). Trường rỗng bị applyEntityEdits bỏ khỏi payload nên submit
 * trống Px/Bllx tương đương gốc gửi '' (backend mặc định). Không còn
 * trường Blys lạc ysmc/ysbm/parentId/remark/zt của fallback cũ.
 */
export const STRUCTURE_ADD_FIELDS = ['Table_EngLish_Name', 'Table_Name', 'Regex', 'Px', 'Bllx'];

/**
 * dot-1498 floating selector Table_Name đúng BlmlAdd.cshtml +
 * BindBlTableFloatingSelector (page.common.js) gốc: click/gõ vào
 * Table_Name mới tải (clickautotrigger + keyup, KHÔNG tự tải lúc mount)
 * GET /MedicalRecordManage/Bljgh/GetBlTable?keyword=<giá trị Table_Name>
 * — Next qua BFF allowlist sẵn có action=bl-table -> EMR.API GetBlTable
 * (bl_bllx zt='1', đúng org, IsRoot='0', bllxmc chứa keyword). Cột gốc:
 * bllx ẩn, bllxmc 'Tên bệnh án', relTB 'Tên bảng'. Chọn dòng gán đúng
 * itemdbclickhandler gốc: Table_Name=bllxmc, Bllx=bllx,
 * Table_EngLish_Name=relTB — chuỗi nguyên văn ('001' giữ nguyên, relTB
 * null/rỗng thành '' để required chặn như gốc, không bịa tên bảng).
 */
export function blTableSelectorUrl(keyword: string): string {
  return `/api/emr/structure?${new URLSearchParams({ action: 'bl-table', keyword })}`;
}

export function blTableSelectorEdits(row: EmrUiRow): Record<string, string> {
  return {
    Table_Name: fieldText(row, ['bllxmc']),
    Bllx: fieldText(row, ['bllx']),
    Table_EngLish_Name: fieldText(row, ['relTB']),
  };
}

/**
 * dot-1529 floating selector Element_Name đúng Bljgh/Index.cshtml +
 * ElementFloatingSelector (page.common.js) gốc: click/gõ vào
 * Element_Name mới tải GET /MedicalRecordManage/Bljgh/GetYsList
 * ?keyword=<giá trị Element_Name> — gốc GetYsList gọi repo GetBlys,
 * đúng EMR.API GetBlysList và BFF allowlist sẵn có action=blys-list.
 * Cột hiện gốc: ysdm 'Mã phần tử', ysmc 'Tên phần tử', yslxmc 'Tên
 * loại phần tử', ysdl 'Phần tử cha' (ysId/yslx/BindingPath ẩn). Chọn
 * dòng gán đúng handler gốc: Element_Name=ysmc, Element_Type=yslx,
 * Element_ID=BindingPath, ysmxId=ysId — chuỗi nguyên văn ('001' giữ
 * nguyên, BindingPath rỗng thành '' để required chặn như gốc).
 * Selector Table_Column_Code gốc (GetTableColumnList) wire ở
 * dot-1573 (tableColumnSelectorUrl/Edits bên dưới).
 */
export function elementSelectorUrl(keyword: string): string {
  return `/api/emr/structure?${new URLSearchParams({ action: 'blys-list', keyword })}`;
}

export function elementSelectorEdits(row: EmrUiRow): Record<string, string> {
  return {
    Element_Name: fieldText(row, ['ysmc']),
    Element_Type: fieldText(row, ['yslx']),
    Element_ID: fieldText(row, ['BindingPath']),
    ysmxId: fieldText(row, ['ysId']),
  };
}

/**
 * dot-1555 floating selector AreValuemc đúng Bljgh/Index.cshtml +
 * ElementMxFloatingSelector (page.common.js) gốc: click/gõ vào
 * AreValuemc mới tải GET /MedicalRecordManage/Bljgh/GetElementMx
 * ?keyword=<ysmxId hiện tại> (ajaxparameters gốc lấy options.ysId =
 * $('#ysmxId').val() lúc ysmxFloat(), KHÔNG lấy chữ đang gõ) — gốc
 * GetElementMx gọi repo GetBlysmx (bl_ysmx where ysId=@keyword and
 * sybz=1 and zt=1), đúng EMR.API GetBlysmx và BFF allowlist sẵn có
 * action=blysmx. Cột hiện gốc: ysmxcode 'Mã', ysmxName 'Giá trị'
 * (ysId ẩn), caption 'Chọn giá trị phần tử'. Chọn dòng gán đúng
 * handler gốc: AreValuemc=ysmxName, AreValue=ysmxcode — chuỗi
 * nguyên văn ('001' giữ nguyên). AreValuemc là cột hiển thị VO
 * (join ysmx.ysmxname), AreValue mới là mã lưu vào entity.
 */
export function elementMxSelectorUrl(ysmxId: string): string {
  return `/api/emr/structure?${new URLSearchParams({ action: 'blysmx', keyword: ysmxId })}`;
}

export function elementMxSelectorEdits(row: EmrUiRow): Record<string, string> {
  return {
    AreValuemc: fieldText(row, ['ysmxName']),
    AreValue: fieldText(row, ['ysmxcode']),
  };
}

/**
 * dot-1573 floating selector Table_Column_Code đúng Bljgh/Index.cshtml
 * columnfloat() + TabColumnFloatingSelector (page.common.js) gốc:
 * chỉ gắn sau khi bấm nút cây (TableName = Table_EnlishName của nút,
 * Ex1 gốc), click/gõ vào Table_Column_Code mới tải
 * GET /MedicalRecordManage/Bljgh/GetTableColumnList
 * ?TableName=<bảng đã chọn>&keyword=<chữ đang gõ> — gốc gọi repo
 * GetTabColumnList (sys.columns/sys.types where
 * object_id=@tabName and col.name like @keyword order by column_id);
 * dot-1573 bổ sung EMR.API GetTableColumnList gọi đúng repo đó nhưng
 * chỉ cho bảng đã cấu hình trong tổ chức (Table_EngLish_Name, Zt=1)
 * để không liệt kê schema bảng tùy ý, qua BFF action=table-columns.
 * Cột hiện gốc: column_id 'Số thứ tự', columnName 'Trường',
 * columnType 'Kiểu trường' (max_length/scale ẩn), caption
 * 'Chọn trường'. Chọn dòng gán đúng handler gốc:
 * Table_Column_Code=columnName, Table_Colunn_Name=columnName,
 * Table_Column_No=column_id, Table_Column_Type=columnType riêng
 * varchar thành 'varchar(<max_length>)' (kiểu khác giữ nguyên, kể cả
 * nvarchar; varchar thiếu max_length thì giữ 'varchar' thay vì
 * 'varchar()' vô nghĩa). Chuỗi nguyên văn, rỗng không bịa.
 */
export function tableColumnSelectorUrl(tableName: string, keyword: string): string {
  return `/api/emr/structure?${new URLSearchParams({ action: 'table-columns', tableName, keyword })}`;
}

export function tableColumnSelectorEdits(row: EmrUiRow): Record<string, string> {
  const columnName = fieldText(row, ['columnName']);
  const columnType = fieldText(row, ['columnType']).trim();
  const maxLength = fieldText(row, ['max_length']).trim();
  return {
    Table_Column_Code: columnName,
    Table_Colunn_Name: columnName,
    Table_Column_Type: columnType === 'varchar' && maxLength
      ? `varchar(${maxLength})`
      : columnType,
    Table_Column_No: fieldText(row, ['column_id']),
  };
}

/**
 * dot-1555 chặn lưu chi tiết cấu trúc đúng btn_edit gốc Bljgh/Index:
 * Element_Type == "1" (danh sách thả xuống) mà AreValue trống thì
 * modalAlert 'Vui lòng chọn phần tử giá trị mặc định' và không lưu.
 * Trước đây Next chỉ required Element_Name/Type/ID nên gõ tay
 * AreValuemc (AreValue trống/lệch) vẫn submit được. Loại khác hoặc
 * AreValue có mã ('001' giữ nguyên) thì qua như gốc.
 */
export function structureDetailDefaultValueError(entity: EmrUiRow): string | null {
  const type = fieldText(entity, ['Element_Type']).trim();
  const areValue = fieldText(entity, ['AreValue']).trim();
  return type === '1' && !areValue ? 'Vui lòng chọn phần tử giá trị mặc định' : null;
}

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
 * dot-1344 nhãn cục bộ EMR: key preferred/*_COLS (rà lại tại tip dot-1332
 * fb9da18f3) chưa có trong map chung @his-next/i18n nên header/form rơi về
 * 'Trường dữ liệu' hàng loạt. Map cục bộ thay vì phình map chung (key generic
 * text/name/mc/xy chỉ đúng nghĩa trong EMR). Căn cứ: scan §2.8 + comment VO/
 * entity gốc (zc='Chức danh' SysStaffEntity, ysqk='Tình hình ăn uống'
 * bl_hljl_ybEntity, xy='Thở oxy' cùng entity — KHÔNG phải 'Huyết áp' như
 * scan đoán, proc in usp_hljld của vendor chưa kiểm được alias; SZMC/MZFS
 * BasyOpDto, qx/mc/ctnr BlctglEntity, yssjid='Phần tử cấp trên' form Blys
 * gốc, Table_Name/Table_EngLish_Name form BlmlAdd gốc, cqrq/rqrq ngày
 * ra/vào khu theo view CIS gốc, zfsj alias tzsj trong SQL CIS).
 * kssj/name/parentId ghi đè cục bộ: map chung 'Từ ngày'/'Dữ liệu'/'Loại cha'
 * sai nghĩa trong lưới y lệnh/cây EMR.
 */
export const EMR_FIELD_LABELS: Record<string, string> = {
  age: 'Tuổi', birth: 'Ngày sinh', sex: 'Giới tính', cqrq: 'Ngày ra khu',
  rqrq: 'Ngày vào khu', cwmc: 'Tên giường', bqmc: 'Tên khu bệnh',
  hzxm: 'Họ tên bệnh nhân', nlshow: 'Tuổi', ghksmc: 'Khoa đăng ký',
  zlkssj: 'Thời gian bắt đầu khám',
  Name: 'Tên', name: 'Tên', text: 'Tên', mc: 'Tên', parentId: 'Mục cha',
  blrq: 'Ngày ghi bệnh án', blzt: 'Trạng thái bệnh án',
  bllxmc: 'Tên loại bệnh án', Blmbmc: 'Tên mẫu bệnh án', IsRoot: 'Mục gốc',
  Table_Name: 'Tên bảng', Table_EngLish_Name: 'Tên bảng (tiếng Anh)',
  rulesType: 'Loại quy tắc', rulesDay: 'Số ngày quy tắc',
  qx: 'Quyền thư mục', mlqx: 'Quyền thư mục', mlmc: 'Tên thư mục',
  ctnr: 'Nội dung mục từ', yssjid: 'Phần tử cấp trên', yscode: 'Mã phần tử',
  zdCode: 'Mã chẩn đoán', zdName: 'Tên chẩn đoán', zdlx: 'Loại chẩn đoán',
  gh: 'Mã nhân viên', DepartmentCode: 'Mã khoa', zc: 'Chức danh',
  MobilePhone: 'Điện thoại',
  Score: 'Điểm', TotalScore: 'Tổng điểm',
  xmmc: 'Tên hạng mục', yzpcmc: 'Tên tần suất', kssj: 'Thời gian bắt đầu',
  tzsj: 'Thời gian dừng', zfsj: 'Thời gian dừng', ysgh: 'Mã bác sĩ',
  yzzt: 'Trạng thái y lệnh', yznr: 'Nội dung y lệnh', yzlx: 'Loại y lệnh',
  sqdh: 'Số phiếu yêu cầu', sqsj: 'Thời gian yêu cầu', ztmc: 'Tên trạng thái',
  syncStatus: 'Trạng thái đồng bộ',
  rqsj: 'Ngày giờ', tw: 'Nhiệt độ', ml: 'Mạch', hxpl: 'Nhịp thở',
  xy: 'Thở oxy', ysqk: 'Tình hình ăn uống', hsqm: 'Điều dưỡng ký tên',
  sj: 'Thời gian', hllx: 'Loại chăm sóc', jlrq: 'Ngày ghi',
  jlwzsj: 'Thời gian ghi chép', bqhlcontent: 'Nội dung chăm sóc',
  SZMC: 'Tên bác sĩ phẫu thuật chính', MZFS: 'Phương pháp gây mê',
  // dot-1475 nhãn thô còn lại: khóa khai tường minh trong form/lưới
  // (requiredFields/ensureFields/fields/checkbox) chưa có nhãn nên hiện
  // 'Trường dữ liệu' trùng lặp. Căn cứ view gốc .NET đã dịch:
  // HljlGraph.cshtml (ghi chép điều dưỡng bl_hljldata), NursingRecord
  // Form/Index.cshtml (phiếu điều dưỡng + 6 checkbox), MRHomePage
  // MainPatInfo.cshtml (trang bìa Basy), Blys/Form.cshtml (phần tử),
  // BlmlAdd.cshtml (Regex), MedicalRules czlx=insert/update.
  // Xung đột nghĩa theo ngữ cảnh KHÔNG đưa vào map toàn cục: xy phiếu
  // điều dưỡng='Thở oxy' nhưng Hljl='Huyết áp', nl trang bìa/cây BN=
  // 'Tuổi' nhưng Hljl='Lượng nước tiểu', ysmc lưới BN/y lệnh='Bác sĩ'
  // nhưng Blys='Tên phần tử' — các form/lưới đó truyền fieldLabels
  // override (emrFieldLabelOverride) thay vì đổi nhãn toàn cục.
  cxxdjc: 'Liên tục theo dõi điện tim', xroyx: 'Thở oxy (L/phút)',
  hljb: 'Cấp độ điều dưỡng cơ bản', xzjs: 'Hỗ trợ ăn uống/nước',
  pbjyxkt: 'Vỗ lưng và ho khạc hiệu quả', ycyf: 'Phòng ngừa loét do tì đè',
  ddyf: 'Phòng ngừa ngã', qtjh: 'Điều dưỡng cơ bản khác',
  zkhl: 'Điều dưỡng chuyên khoa', dglb: 'Phân loại ống thông/biện pháp',
  hlzd: 'Hướng dẫn điều dưỡng', wy: 'Dịch dạ dày, đơn vị ml',
  mb: 'Mạch (lần/phút)', hx: 'Hô hấp (lần/phút)',
  ybhd: 'Độ bão hòa oxy (%)',
  hlgcjg: 'Theo dõi tình trạng bệnh và biện pháp',
  hlczjg: 'Kết quả thao tác điều dưỡng', gms: 'Tiền sử dị ứng',
  dghl: 'Mô tả chăm sóc ống thông', jybq: 'Tóm tắt tình trạng bệnh',
  zbdmbz: 'Mạch động mạch mu chân',
  fcssaqb: 'Phát bảng kiểm tra an toàn phẫu thuật',
  shssaqb: 'Thu hồi bảng kiểm tra an toàn phẫu thuật',
  fcssfxpgb: 'Phát bảng đánh giá rủi ro phẫu thuật',
  shssfxpgb: 'Thu hồi bảng đánh giá rủi ro phẫu thuật',
  glbz: 'Dấu hiệu cách ly',
  JKKH: 'Số hồ sơ bệnh án', GJ: 'Quốc tịch', MZ: 'Dân tộc',
  DH: 'Điện thoại', XZZYB: 'Mã bưu chính địa chỉ hiện tại',
  GZDWJDZ: 'Địa chỉ nơi làm việc', DWDH: 'Điện thoại cơ quan',
  DWYB: 'Mã bưu chính cơ quan', LXRXM: 'Người liên hệ',
  GX: 'Quan hệ với bệnh nhân', LXRDH: 'Điện thoại người liên hệ',
  LXRDZ: 'Địa chỉ người liên hệ',
  BackgroundText: 'Nền văn bản', DataSource: 'Nguồn dữ liệu',
  AutoUpdate: 'Có tự động cập nhật không', Readonly: 'Có chỉ đọc không',
  ListSource: 'Có danh sách thả xuống không', TypeName: 'Loại phần tử',
  Description: 'Ghi chú', Value: 'Giá trị phần tử',
  UserEditable: 'Cho phép sửa', EditStyle: 'Kiểu sửa',
  Style: 'Kiểu hiển thị', BindingPath: 'Đường dẫn', Format: 'Định dạng',
  yslx: 'Loại phần tử (mã)', yslxmc: 'Tên loại phần tử',
  ysbm: 'Mã yếu tố',
  Regex: 'Khớp biểu thức chính quy', czlx: 'Loại thao tác',
  // dot-1529 nhãn chi tiết cấu trúc Bljgh/Index+Form.cshtml gốc (khóa
  // required ternary dot-1475 quét sót nên form/lưới hiện 'Trường dữ
  // liệu' trùng lặp): Index 'Mã trường/Tên trường/Kiểu trường/Số thứ
  // tự trường/Phần tử mã/Tên phần tử/Loại phần tử/Loại phần tử tên/
  // Giá trị mặc định/Cờ sử dụng', Form Element_ID 'Phần tử ID' ->
  // 'Mã phần tử'. AreValue gốc hidden (mã), AreValuemc hiện (tên) nên
  // phân biệt '(mã)'. ElementId/ysmxId gốc hidden không nhãn — nhãn
  // mô tả theo FK trong code (ElementId=bl_ElementDomain.Id,
  // ysmxId=ysId phần tử đã chọn). ysdm/ysdl theo colModel
  // ElementFloatingSelector gốc (lưới phụ blys-list dùng chung).
  Table_Column_Code: 'Mã trường', Table_Colunn_Name: 'Tên trường',
  Table_Column_Type: 'Kiểu trường', Table_Column_No: 'Số thứ tự trường',
  Element_ID: 'Mã phần tử', Element_Name: 'Tên phần tử',
  Element_Type: 'Loại phần tử', Element_Type_Name: 'Tên loại phần tử',
  Sybz: 'Cờ sử dụng', AreValue: 'Giá trị mặc định (mã)',
  AreValuemc: 'Giá trị mặc định', ElementId: 'Mã yếu tố cấu trúc',
  ysmxId: 'Mã chi tiết yếu tố', ysdm: 'Mã phần tử', ysdl: 'Phần tử cha',
};

const EMR_FIELD_LABELS_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(EMR_FIELD_LABELS).map(([k, v]) => [k.toLowerCase(), v]),
);

/** Nhãn cục bộ EMR (không phân biệt hoa/thường); undefined nếu không có. */
export function emrLocalLabel(key: string): string | undefined {
  return EMR_FIELD_LABELS[key] ?? EMR_FIELD_LABELS_LOWER[key.toLowerCase()];
}

/**
 * Nhãn hiển thị EMR: ưu tiên map cục bộ, còn lại map chung i18n truyền vào
 * (helpers giữ thuần, không import i18n vì emr-api phía server cũng dùng).
 */
export function emrFieldLabel(key: string, sharedLabel: (key: string) => string): string {
  return emrLocalLabel(key) ?? sharedLabel(key);
}

/**
 * dot-1475 nhãn theo ngữ cảnh form/lưới: khóa trùng tên khác nghĩa giữa
 * các DTO (xy/nl/ysmc, xem EMR_FIELD_LABELS) — override của đúng
 * form/lưới thắng map cục bộ/chung, so khớp không phân biệt hoa/thường.
 */
export function emrFieldLabelOverride(
  key: string,
  overrides: Record<string, string> | undefined,
  sharedLabel: (key: string) => string,
): string {
  if (overrides) {
    if (overrides[key]) return overrides[key];
    const lower = key.toLowerCase();
    for (const [k, v] of Object.entries(overrides)) {
      if (k.toLowerCase() === lower) return v;
    }
  }
  return emrFieldLabel(key, sharedLabel);
}

/**
 * dot-1344 denylist cột của pickColumns: cột nhạy cảm/kỹ thuật không được
 * lấp vào bảng khi preferred thiếu/không đủ (trước đây sfzh/cardno/
 * OrganizeId/CreatorCode... hiện thành cột kèm nhãn fallback).
 * dot-1377 (residual verify dot-1369): denylist áp cho CẢ nhánh preferred
 * (kể cả khi rows rỗng) — trường kỹ thuật/nhạy cảm không bao giờ thành cột
 * dù khai preferred tường minh, để preferred thêm sau này không vô tình lộ
 * OrganizeId/AppId/CreatorCode... Cột nghiệp vụ preferred hiện tại không
 * thuộc denylist (khóa bằng test dot1377: mọi *_COLS + preferred inline
 * giữ đủ, vd Id trong STRUCTURE/RULES/BLCTGL/BLYS_COLS là chủ đích khóa
 * dòng và không nằm trong denylist). So khớp không phân biệt hoa/thường;
 * nhóm credential khớp theo đoạn tên (token/pwd/secret/password/apikey).
 * Ranh giới dot-1356 giữ nguyên: EntityForm/scalarEntries không qua
 * denylist này, vẫn giữ mọi trường nhập/sửa.
 */
export const EMR_DENIED_AUTO_COLS = [
  'OrganizeId', 'TopOrganizeId', 'sfzh', 'zjh', 'cardno', 'lxrdh',
  'CreatorCode', 'LastModifierCode', 'AppId', 'idcard', 'identitycard',
];
const DENIED_AUTO_LOWER = new Set(EMR_DENIED_AUTO_COLS.map((k) => k.toLowerCase()));
const DENIED_AUTO_PATTERN = /(password|passwd|pwd|secret|token|apikey|api_key|authorization|sessionid)/i;

export function isDeniedAutoColumn(key: string): boolean {
  return DENIED_AUTO_LOWER.has(key.toLowerCase()) || DENIED_AUTO_PATTERN.test(key);
}

/**
 * dot-1356: cùng denylist dot-1344 áp cho hiển thị chi tiết tự suy
 * (DetailList + dt trang bìa EmrRecordViews + mục lồng h3 BasyReport) —
 * trước đây các chỗ này hiện MỌI trường vô hướng kể cả sfzh/cardno/lxrdh/
 * OrganizeId/CreatorCode/AppId/token. Ranh giới: EntityForm/scalarEntries
 * GIỮ nguyên mọi trường nhập/sửa (vd LXRDH là requiredFields trang bìa,
 * payload sửa cần trường gốc) — chỉ strip ở tầng HIỂN THỊ chi tiết, dữ
 * liệu gốc trong row không bị đụng nên keyValue/thao tác từ row riêng
 * (rowKeyValue ở DataTable actions) không ảnh hưởng.
 */
export function detailEntries(data: EmrUiRow | null | undefined): [string, unknown][] {
  if (!data) return [];
  return Object.entries(data).filter(
    ([k, v]) => v !== null && v !== '' && typeof v !== 'object' && !isDeniedAutoColumn(k),
  );
}

/**
 * Cột bảng: cột ưu tiên (nếu có trong dữ liệu) trước, rồi các trường vô hướng
 * còn lại theo thứ tự xuất hiện; denylist cột nhạy cảm/kỹ thuật áp cho cả
 * hai nhánh (dot-1377) kể cả preferred khi rows rỗng; tối đa `max` cột để
 * mobile không vỡ layout (bảng vẫn cuộn ngang trong khung).
 */
export function pickColumns(rows: EmrUiRow[], preferred: string[] = [], max = 8): string[] {
  if (rows.length === 0) {
    return preferred.filter((p) => !isDeniedAutoColumn(p)).slice(0, max);
  }
  const present = new Map<string, string>();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      if (v === null || typeof v !== 'object') present.set(k.toLowerCase(), k);
    }
  }
  const cols: string[] = [];
  for (const p of preferred) {
    const actual = present.get(p.toLowerCase());
    if (actual && !cols.includes(actual) && !isDeniedAutoColumn(actual)) cols.push(actual);
  }
  for (const actual of present.values()) {
    if (cols.length >= max) break;
    if (!cols.includes(actual) && !isDeniedAutoColumn(actual)) cols.push(actual);
  }
  return cols.slice(0, max);
}

/**
 * dot-2042: tổng số cột đủ điều kiện hiển thị (vô hướng, ngoài denylist,
 * distinct không phân biệt hoa/thường như `present` trong pickColumns).
 * DataTable cắt ở `maxCols` cột — trước đây cắt im lặng, cột nghiệp vụ
 * thứ maxCols+1 trở đi mất không dấu vết (mẫu OR dot-2040/MRMS parity).
 * Nay UI ghi rõ "hiển thị X cột đầu trên tổng Y cột".
 */
export function eligibleColumnCount(rows: EmrUiRow[]): number {
  const present = new Set<string>();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      if ((v === null || typeof v !== 'object') && !isDeniedAutoColumn(k)) {
        present.add(k.toLowerCase());
      }
    }
  }
  return present.size;
}

/** Trường vô hướng của entity để dựng form sửa (bỏ object/array lồng). */
export function scalarEntries(row: EmrUiRow): [string, string][] {
  return Object.entries(row)
    .filter(([, v]) => v === null || typeof v !== 'object')
    .map(([k, v]): [string, string] => [
      k,
      // dot-2071: số không hữu hạn thành '' như scalarFormText
      // dot-2063, thay String(v) 'Infinity'/'NaN' trong form sửa;
      // bool giữ 'true'/'false' (checkbox gốc dot-1446), chuỗi
      // nguyên văn, số hữu hạn, null/thiếu '' như cũ.
      typeof v === 'string' || typeof v === 'boolean'
        ? String(v)
        : typeof v === 'number' && Number.isFinite(v)
          ? String(v)
          : '',
    ]);
}

/**
 * dot-1446 checkbox điều dưỡng: 6 trường string trong cả 3 entity
 * bl_hljl_yb/wz/ss. Giá trị GỐC chứng minh từ web .NET: Form/SSForm/
 * WZForm checkbox không value, formSerialize (framework-ui) post
 * boolean is(':checked') -> form-encode 'true'/'false' vào string
 * entity (controller/service không convert), preload formSerialize
 * nhận cả 'true' lẫn '1' là checked. Vậy '1'/'0' KHÔNG phải dạng gốc
 * khi ghi (chỉ là dạng cũ có thể còn trong DB) — không map sang
 * '1'/'0'. Lệch thật trước dot-1446: tạo mới/sửa gốc null mà không
 * chạm checkbox thì edits '' bị applyEntityEdits bỏ field (lưu null),
 * gốc '1'/'0' không chạm thì giữ nguyên dạng cũ; trong khi gốc luôn
 * post đủ 6 checkbox boolean mỗi lần lưu. Chuẩn hóa khi lưu phiếu:
 * checked ('1'/'true'/true/1) -> 'true', còn lại -> 'false'.
 */
export const NURSING_CHECKBOX_FIELDS = [
  'zbdmbz', 'fcssaqb', 'shssaqb', 'fcssfxpgb', 'shssfxpgb', 'glbz',
] as const;

export function normalizeNursingCheckboxFields(entity: EmrUiRow): EmrUiRow {
  const out: EmrUiRow = { ...entity };
  for (const k of NURSING_CHECKBOX_FIELDS) {
    const v = entity[k];
    out[k] = v === true || v === 1 || v === '1' || v === 'true' ? 'true' : 'false';
  }
  return out;
}

/**
 * dot-1453: khóa DateTime KHÔNG-nullable duy nhất trong mọi DTO đích của
 * EntityForm (rà EmrRequests.cs + entity/VO/DTO, residual dot-1446):
 * CreateTime (bl_ElementDomain/detail, Blctgl, Blys, BasyVO, nursing
 * bl_hljl_yb/wz/ss) và SSJCZRQ (BasyOpDto). ''/khoảng trắng vào các khóa
 * này là lỗi deserialize chắc chắn: ViDateTimeJsonConverter (đăng ký
 * AddNewtonsoftJson EMR.API) ném JsonSerializationException "Cannot
 * convert empty value to System.DateTime"; nursing qua JObject.ToObject
 * Newtonsoft mặc định cũng lỗi ''->DateTime (dot-1407). Bỏ field an toàn
 * như numeric dot-1446: CreateTime update không nơi nào copy từ payload
 * (repo copy chọn lọc lên dbEntity / nursing ignoreProps / PatBasyInfoSet
 * không copy), insert backend tự set DateTime.Now (element/detail/
 * blctgl/blys/nursing) — riêng HljldataVO.CreateTime là DateTime? nhưng
 * BtnSubmit bỏ qua (insert getdate()) nên bỏ field tương đương ''->null;
 * SSJCZRQ bỏ field = default -> OpListSubmit chặn bằng FailedException
 * "Ngày phẫu thuật không đúng định dạng." (không ghi hỏng, ngày phẫu
 * thuật không xóa trắng được). Ngược lại DateTime? (LastModifyTime mọi
 * entity, HljldataVO Create/LastModify, BasyOpDto
 * SSKSSJ/SSJSSJ/SQYFKJGYS/MZKSSJNYR) '' bind null đúng gốc
 * (ViNullableDateTimeJsonConverter trả null) nên GIỮ '' để xóa thật;
 * trường ngày dạng string (BasyVO CSRQ/RYSJ/CYSJ, HljldataVO
 * jlrq/jlwzsj) '' cũng là xóa thật — không đụng.
 */
export const EMR_NON_NULLABLE_DATETIME_FIELDS = ['CreateTime', 'SSJCZRQ'] as const;
const NON_NULLABLE_DATETIME_LOWER = new Set(
  EMR_NON_NULLABLE_DATETIME_FIELDS.map((k) => k.toLowerCase()),
);

/**
 * dot-1461 (residual dot-1453): chuỗi số ở trường MỚI (gốc undefined/null)
 * trước đây giữ nguyên chuỗi vì helper generic không biết DTO đích là int
 * ('2.5' bind lỗi deserialize toàn request), decimal ('2.5' đúng) hay mã
 * chuỗi ('001' phải giữ, ép Number thành 1). Audit DTO đích từng
 * EntityForm (EmrRequests.cs + entity/VO/DTO) cho thấy KHÔNG dùng được
 * map toàn cục theo tên: Px là string (bl_ElementDomain) nhưng int
 * (detail/Blys/Rules), Id int (structure) nhưng string (Blys/Basy/Blctgl
 * ID), Zt int (structure) nhưng zt string (Blctgl/Blys/Basy), qx int?
 * (Blctgl) nhưng QX decimal? (BasyVO), NL decimal (BasyVO) nhưng nl
 * string (HljldataVO), tw/ml/hxpl string (nursing/Hljl) dù trông như số.
 * Vì vậy metadata khai THEO FORM/DTO đích dưới đây (mỗi map chỉ dùng cho
 * đúng form gửi tới DTO đó); trường không khai giữ hành vi cũ (không
 * đoán). EntityForm validate theo map (lỗi tiếng Việt trước khi gửi),
 * applyEntityEdits convert int/decimal hợp lệ thành Number, mã chuỗi giữ
 * nguyên văn kể cả '001'.
 */
export type EmrFieldKind = 'int' | 'decimal' | 'string';
export type EmrFieldKinds = Record<string, EmrFieldKind>;

function fieldKinds(ints: string[], decimals: string[], strings: string[]): EmrFieldKinds {
  const out: EmrFieldKinds = {};
  for (const k of ints) out[k] = 'int';
  for (const k of decimals) out[k] = 'decimal';
  for (const k of strings) out[k] = 'string';
  return out;
}

/** SubmitElementRequest -> bl_ElementDomainEntity: Id/Zt int, Px STRING. */
export const STRUCTURE_ELEMENT_FIELD_KINDS = fieldKinds(
  ['Id', 'Zt'], [],
  ['OrganizeId', 'Bllx', 'Table_EngLish_Name', 'Table_Name', 'Regex', 'Px', 'CreatorCode', 'LastModifierCode'],
);
/** SubmitElementDetailRequest -> bl_ElementDomain_DetailEntity. */
export const STRUCTURE_DETAIL_FIELD_KINDS = fieldKinds(
  ['Id', 'ElementId', 'Table_Column_No', 'Element_Type', 'Sybz', 'Px', 'Zt'], [],
  ['OrganizeId', 'Table_Name', 'Table_Column_Code', 'Table_Colunn_Name', 'Table_Column_Type',
    'Element_ID', 'Element_Name', 'Element_Type_Name', 'ysmxId', 'AreValue', 'CreatorCode', 'LastModifierCode'],
);
/** SubmitRuleRequest: rulesDay int, px int?; bllx/rulesType/id/czlx string. */
export const RULES_FIELD_KINDS = fieldKinds(
  ['rulesDay', 'px'], [], ['bllx', 'rulesType', 'remark', 'id', 'czlx'],
);
/** SubmitBlctglRequest -> BlctglEntity: qx int?, zt/ID/parentId string. */
export const BLCTGL_FIELD_KINDS = fieldKinds(
  ['qx'], [],
  ['ID', 'OrganizeId', 'mc', 'ksbm', 'ctnr', 'py', 'parentId', 'CreatorCode', 'LastModifierCode', 'zt', 'mlqx', 'mlmc'],
);
/** SubmitBlysRequest -> BlysEntity: ListSource/yslx/px int?, còn lại string. */
export const BLYS_FIELD_KINDS = fieldKinds(
  ['ListSource', 'yslx', 'px'], [],
  ['CreatorCode', 'LastModifierCode', 'zt', 'OrganizeId', 'yssjid', 'ysmc', 'yscode',
    'BackgroundText', 'DataSource', 'BindingPath', 'AutoUpdate', 'Readonly', 'TypeName',
    'Description', 'UserEditable', 'EditStyle', 'Value', 'Id', 'Style', 'Format'],
);
/**
 * SubmitNursingRequest -> bl_hljl_yb/wz/ssEntity: mọi trường nghiệp vụ là
 * string (kể cả sinh hiệu tz/tw/hxpl/ml/ssy/szy/xybhd/xy và checkbox
 * dot-1446) — '36.5' nhiệt độ và mã '001' giữ nguyên chuỗi.
 */
export const NURSING_FIELD_KINDS = fieldKinds(
  [], [],
  ['Id', 'rq', 'sj', 'zyh', 'xm', 'hldj', 'hllx', 'tz', 'tw', 'hxpl', 'ml', 'ssy', 'szy',
    'xybhd', 'xy', 'ysqk', 'zt', 'OrganizeId', 'CreatorCode', 'LastModifierCode',
    ...NURSING_CHECKBOX_FIELDS],
);
/** SubmitHljlRequest -> HljldataVO: tw/nl/... string, không trường số. */
export const HLJL_FIELD_KINDS = fieldKinds(
  [], [],
  ['Id', 'blId', 'jlrq', 'tw', 'mb', 'hx', 'xy', 'ybhd', 'hljb', 'nl', 'zt', 'jlwzsj',
    'mbbh', 'OrganizeId', 'CreatorCode', 'LastModifierCode'],
);
/** SubmitHomeDiagRequest -> BasyZdDto: ZDOrder int, JBDM/ZDLX/zt string. */
export const BASY_DIAG_FIELD_KINDS = fieldKinds(
  ['ZDOrder'], [],
  ['Id', 'BAH', 'ZYH', 'JBDM', 'JBMC', 'RYBQ', 'RYBQMS', 'CYQK', 'CYQKMS', 'zt', 'ZDLX', 'ZDLB'],
);
/** SubmitHomeOpRequest -> BasyOpDto: SSOrder/SSLX int, SQZBSJT decimal?. */
export const BASY_OP_FIELD_KINDS = fieldKinds(
  ['SSOrder', 'SSLX'], ['SQZBSJT'],
  ['Id', 'BAH', 'ZYH', 'SSJCZBM', 'SSJB', 'SSJCZMC', 'SZ', 'YZ', 'EZ', 'QKDJ', 'QKYHLB',
    'MZFS', 'MZYS', 'zt', 'QKYHDJ', 'SZMC', 'YZMC', 'EZMC', 'MZYSMC', 'MZFSMS', 'MZFJ_ASA',
    'QKBW', 'SSQKGR', 'SSBFZ', 'SSBFZMC'],
);
/**
 * SubmitHomeBasicRequest -> BasyVO: NL decimal, cyts/BZYYSNL int?, các
 * trường decimal? còn lại liệt kê đủ theo VO; mã chuỗi (JKKH/BAH/ZYH/
 * SFZH/bưu chính/điện thoại...) giữ nguyên văn.
 */
export const BASY_BASIC_FIELD_KINDS = fieldKinds(
  ['cyts', 'BZYYSNL'],
  ['NL', 'BZYZSNL', 'XSECSTZ', 'XSERYTZ', 'RYSJS', 'CYSJS', 'QJCS', 'QJCGCS', 'HXB', 'XXB',
    'XJ', 'QX', 'ZTXHS', 'BDB', 'LCD', 'SZQXZ', 'SZQXY', 'SZQXN', 'RYQ_T', 'RYQ_XS', 'RYQ_F',
    'RYH_T', 'RYH_XS', 'RYH_F', 'ZFY', 'ZFJE', 'YLFUF', 'ZLCZF', 'HLF', 'QTFY', 'BLZDF',
    'SYSZDF', 'YXXZDF', 'LCZDXMF', 'FSSZLXMF', 'WLZLF', 'SSZLF', 'MAF', 'SSF', 'KFF', 'ZYZLF',
    'XYF', 'KJYWF', 'ZCYF', 'ZCYF1', 'XF', 'BDBLZPF', 'QDBLZPF', 'NXYZLZPF', 'XBYZLZPF',
    'HCYYCLF', 'YYCLF', 'YCXYYCLF', 'QTF', 'BZLZF', 'ZYBLZHZF', 'ZYZL', 'ZYWZ', 'ZYGS',
    'ZCYJF', 'ZYTNZL', 'ZYGCZL', 'ZYTSZL', 'ZYQT', 'ZYTSTPJG', 'BZSS', 'ZYZJF', 'SYCXSJ',
    'LYTXNSDZ'],
  ['Id', 'JKKH', 'ZYCS', 'BAH', 'PATID', 'ZYH', 'XB', 'GG', 'MZ', 'SFZH', 'ZY', 'HY', 'DH',
    'XZZYB', 'HKDYB', 'DWDH', 'DWYB', 'GX', 'LXRDH', 'RYTJ', 'RYKB', 'RYBF', 'ZKKB', 'CYKB',
    'CYBF', 'SJZYTS', 'MZZDDM', 'RYZDDM', 'BLZDDM', 'BLH', 'XX', 'RH', 'LYFS', 'zt', 'bazt',
    'CreatorCode', 'LastModifierCode'],
);
/** AssignTemplateDutyRequest.list -> TemplateCtrlRequestDto: ctrlLevel int. */
export const TEMPLATE_DUTY_FIELD_KINDS = fieldKinds(
  ['ctrlLevel'], [], ['gxId', 'Id', 'dutyCode', 'dutyName', 'zt'],
);

function kindOf(kinds: EmrFieldKinds | undefined, key: string): EmrFieldKind | undefined {
  if (!kinds) return undefined;
  if (kinds[key]) return kinds[key];
  const lower = key.toLowerCase();
  for (const [k, v] of Object.entries(kinds)) {
    if (k.toLowerCase() === lower) return v;
  }
  return undefined;
}

const INT_RE = /^[+-]?\d+$/;

/**
 * dot-2095: trường gốc là số nhưng không khai kinds (ô text) —
 * Number() trần nhận '0x10'->16/'1e2'->100 thành giá trị giả gửi
 * ghi thật. Chỉ thập phân thường (+5/.5/5./-5 binder gốc nhận);
 * kinds decimal dot-1461 giữ exponent như cũ.
 */
export function isPlainDecimalText(value: string): boolean {
  const t = value.trim();
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t) && Number.isFinite(Number(t));
}
const DECIMAL_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

/** dot-2099: trần decimal.MaxValue dạng double (mẫu base dot-1906/
 * 2095) — Number(trần thật) serialize vượt trần nên chặn >=. */
const DECIMAL_MAX_NUMBER = Number('79228162514264337593543950335');

/** Dạng chuẩn hóa sign:digits:exp10 (mẫu decimal-precision base). */
function normalizeDecimalText(value: string): string | null {
  const m = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/.exec(value.trim());
  if (!m) return null;
  const [, sign, mantissa, expPart] = m;
  const dot = mantissa.indexOf('.');
  const intPart = dot === -1 ? mantissa : mantissa.slice(0, dot);
  const fracPart = dot === -1 ? '' : mantissa.slice(dot + 1);
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (digits === '') return '0';
  let exp10 = (expPart ? Number(expPart) : 0) - fracPart.length;
  const trimmed = digits.replace(/0+$/, '');
  exp10 += digits.length - trimmed.length;
  digits = trimmed;
  return `${sign === '-' ? '-' : '+'}:${digits}:${exp10}`;
}

function isValidKindValue(kind: EmrFieldKind, raw: string): boolean {
  const v = raw.trim();
  if (kind === 'int') {
    // int DTO là Int32 — ngoài khoảng cũng là lỗi bind backend.
    return INT_RE.test(v) && Number(v) >= -2147483648 && Number(v) <= 2147483647;
  }
  if (kind === 'decimal') {
    // dot-2099: decimal DTO (NL/SQZBSJT/ZFY... BasyVO) trước đây chỉ
    // finite nên 1e29 qua rồi bind decimal tràn lỗi mờ, còn
    // 123456789.123456789 bị Number() ở applyEntityEdits làm tròn
    // ghi sai lặng lẽ. Chặn vượt decimal.MaxValue + mất chính xác
    // double như base dot-2095; 1e2/2.5/1.5000/-5 giữ nguyên.
    if (!DECIMAL_RE.test(v)) return false;
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) >= DECIMAL_MAX_NUMBER) return false;
    const typed = normalizeDecimalText(v);
    const sent = normalizeDecimalText(String(n));
    return typed !== null && sent === typed;
  }
  return true;
}

/**
 * dot-1461: trường khai int/decimal mà nhập sai dạng ('2.5' vào int, chữ
 * vào decimal, '1e999' tràn) -> trả trường lỗi đầu tiên để EntityForm
 * chặn bằng tiếng Việt trước onSubmit; rỗng không lỗi (xóa trắng xử lý ở
 * applyEntityEdits dot-1407/1446), string/không khai không lỗi.
 */
export function entityFieldKindError(
  edits: Record<string, string>, kinds?: EmrFieldKinds,
): { key: string; kind: EmrFieldKind } | null {
  for (const [k, raw] of Object.entries(edits)) {
    const kind = kindOf(kinds, k);
    if ((kind === 'int' || kind === 'decimal') && raw.trim() !== '' && !isValidKindValue(kind, raw)) {
      return { key: k, kind };
    }
  }
  return null;
}

/**
 * Gộp giá trị form (chuỗi) vào entity gốc: giữ nguyên trường lồng không sửa,
 * ép lại số/bool theo kiểu gốc khi parse được, chuỗi rỗng giữ rỗng (không
 * tự ý thành null — backend/domain gốc quyết), trừ số gốc (dot-1446) và
 * khóa DateTime không-nullable (dot-1453) xóa trắng thì bỏ field.
 * dot-1461: có `kinds` (metadata theo DTO đích của form) thì int/decimal
 * hợp lệ convert Number kể cả trường mới/gốc null, mã string giữ nguyên
 * văn; giá trị sai dạng giữ nguyên chuỗi tại đây (EntityForm đã chặn bằng
 * entityFieldKindError — helper không tự sửa/đoán), không khai kinds thì
 * hành vi cũ nguyên vẹn.
 */
export function applyEntityEdits(
  original: EmrUiRow, edits: Record<string, string>, kinds?: EmrFieldKinds,
): EmrUiRow {
  const out: EmrUiRow = { ...original };
  for (const [k, raw] of Object.entries(edits)) {
    const orig = original[k];
    // dot-1407: trường form thêm mới (không có trong entity gốc hoặc gốc
    // null) mà để trống thì BỎ khỏi payload thay vì gửi '' — backend
    // Newtonsoft bind '' vào int/DateTime/decimal không-nullable là lỗi
    // deserialize (vd Zt/CreateTime của entity cấu trúc, ZDOrder chẩn
    // đoán trang bìa), trong khi bỏ trường thì backend dùng mặc định.
    // Trường gốc chuỗi có giá trị mà người dùng xóa trắng vẫn giữ ''
    // (xóa thật).
    if (raw === '' && (orig === undefined || orig === null)) {
      delete out[k];
      continue;
    }
    // dot-1461: metadata theo DTO đích thắng suy luận từ giá trị gốc —
    // mã string giữ nguyên văn ('001', kể cả gốc đang là số do dòng mẫu
    // trả số, xóa trắng gửi '' xóa thật); int/decimal xóa trắng bỏ field
    // như dot-1446 kể cả gốc null/string; hợp lệ convert Number kể cả
    // trường mới; sai dạng giữ chuỗi (EntityForm chặn trước, xem
    // entityFieldKindError).
    const kind = kindOf(kinds, k);
    if (kind === 'string') {
      out[k] = raw;
      continue;
    }
    if (kind === 'int' || kind === 'decimal') {
      if (raw.trim() === '') {
        delete out[k];
      } else {
        out[k] = isValidKindValue(kind, raw) ? Number(raw.trim()) : raw;
      }
      continue;
    }
    // dot-1446: trường GỐC LÀ SỐ mà xóa trắng (kể cả khoảng trắng) thì
    // BỎ field thay vì gửi ''/khoảng trắng. Căn cứ DTO đích EntityForm:
    // nullable (Blctgl qx int?, Blys ListSource/yslx/px int?, BasyOp
    // SSLX int?/SQZBSJT decimal?, BasyVO decimal? trừ NL) bỏ field =
    // null khi insert, = giữ giá trị cũ ở update skip-null (Blys
    // ListSource ?? cũ) — tương đương ''->null đã chứng minh dot-1407;
    // không-nullable (bl_ElementDomain Id/Zt, detail
    // Id/ElementId/Table_Column_No/Element_Type/Sybz/Px/Zt, ZDOrder,
    // SSOrder, NL decimal) '' là lỗi deserialize chắc chắn (harness
    // dot-1407), bỏ field -> backend mặc định 0 như trường mới
    // dot-1407. Không gửi null: helper generic không biết DTO và chưa
    // chứng minh null bind được vào số không-nullable. Hệ quả ghi rõ:
    // xóa trắng số nullable ở update skip-null không xóa được giá trị
    // cũ (backend không phân biệt), số không-nullable thành 0.
    if (typeof orig === 'number' && raw.trim() === '') {
      delete out[k];
      continue;
    }
    // dot-1453: xóa trắng khóa DateTime không-nullable (CreateTime/
    // SSJCZRQ, xem EMR_NON_NULLABLE_DATETIME_FIELDS) thì BỎ field thay
    // vì gửi '' gây lỗi deserialize toàn request. So khớp không phân
    // biệt hoa/thường vì Newtonsoft bind property cũng vậy. DateTime?
    // và ngày string không nằm trong danh sách nên vẫn giữ '' (xóa thật).
    if (raw.trim() === '' && NON_NULLABLE_DATETIME_LOWER.has(k.toLowerCase())) {
      delete out[k];
      continue;
    }
    if (typeof orig === 'number' && raw.trim() !== '' && isPlainDecimalText(raw)) {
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
 * dot-1407 đoạn lượng vào/ra điều dưỡng đúng contract backend
 * SaveSrlSclRequest.segments = List<string[]> (gốc .NET SubmitSrl/
 * SubmitScl nhận srlstr "mc|ml|dw|tj,mc|ml|dw|ysxz"): mỗi dòng text là
 * một đoạn "tên|số lượng|đơn vị|cách dùng (lượng vào) hoặc tính chất
 * (lượng ra)". Trước đây parse thành object {khóa:giá trị} nên
 * Newtonsoft không bind được vào string[] — lưu luôn lỗi.
 * Dòng trống bỏ qua; phần thừa sau phần thứ 4 giữ nguyên để backend
 * kiểm (backend lấy 4 phần đầu, chặn phần rỗng).
 */
export function parseSegments(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split('|').map((p) => p.trim()));
}

/**
 * Dòng bl_hljl_srscl thật (GetSrlScl trả {srl:[...], scl:[...]}) →
 * text đoạn: mc|ml|dw|tj (lượng vào) hoặc mc|ml|dw|ysxz (lượng ra),
 * đúng thứ tự parts[0..3] của SaveSrlBatch/SaveSclBatch.
 */
export function formatSegments(rows: EmrUiRow[]): string {
  return rows
    .map((r) =>
      [
        fieldText(r, ['mc']),
        fieldText(r, ['ml']),
        fieldText(r, ['dw']),
        fieldText(r, ['tj', 'ysxz']),
      ].join('|'),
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
