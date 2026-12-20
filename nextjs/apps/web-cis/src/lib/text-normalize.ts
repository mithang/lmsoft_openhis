/**
 * Chuẩn hoá chuỗi hiển thị/tìm kiếm dùng chung web-cis (dot-1578).
 *
 * Residual sau dot-1535/1548/1563: nhiều điểm còn dùng `??`/`||` với
 * chuỗi chỉ-khoảng-trắng (truthy) nên fallback không chạy — tên/mã
 * trắng chặn giá trị thật phía sau, ô hiển thị trắng thay vì '—',
 * filter trắng/đệm gửi nguyên văn upstream. Cột char của vendor đệm
 * khoảng trắng nên "chỉ khoảng trắng" phải coi như thiếu ở mọi tầng
 * so khớp/hiển thị/gửi đi, nhất quán các vòng trước.
 */

/** Giá trị đầu tiên không trống sau trim; tất cả trống/thiếu -> ''. */
export function firstNonBlank(
  ...values: readonly unknown[]
): string {
  for (const v of values) {
    // dot-1640: msg/error upstream dạng object/số từng làm .trim()
    // vỡ cả nhánh lỗi; chỉ chuỗi mới là text/mã dùng được.
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s !== '') return s;
  }
  return '';
}

/** dot-2064: identity/mã từ dữ liệu gốc — chỉ chuỗi (trim) và số
 * hữu hạn; bool/object/mảng/số không hữu hạn/chuỗi 'Infinity'/'NaN'
 * dạng chữ -> '' như thiếu dữ liệu (mẫu dot-2053/2060 identityText).
 * Trước đây String(...) biến mảng ['KS01'] thành mã/khóa 'KS01' giả,
 * object thành '[object Object]', bool thành 'true', Infinity
 * thành mã hiển thị/so khớp được. displayText vẫn giữ cho ô hiển
 * thị thường (bool Có/Không, mảng vô hướng nối ', '). */
export function identityText(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** Ô hiển thị: null/thiếu/chỉ-khoảng-trắng -> '—', đệm -> đã trim. */
export function displayText(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  // dot-1607: số không hữu hạn (NaN/Infinity từ upstream) hiện '—'
  // như thiếu, không hiện thô 'NaN'/'Infinity' trong ô dữ liệu.
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  // dot-1631: object lồng từ upstream hiện '[object Object]' trong ô;
  // mảng vô hướng nối ', ', object coi như thiếu.
  if (Array.isArray(v)) {
    // dot-1640: phần tử boolean/số không hữu hạn trong mảng từng
    // hiện 'true, NaN, Infinity' — như ô vô hướng ở trên.
    const parts = v
      .filter(
        (x) =>
          x !== null &&
          x !== undefined &&
          typeof x !== 'object' &&
          !(typeof x === 'number' && !Number.isFinite(x)),
      )
      .map((x) => (typeof x === 'boolean' ? (x ? 'Có' : 'Không') : String(x).trim()))
      .filter((x) => x !== '');
    return parts.length > 0 ? parts.join(', ') : '—';
  }
  if (typeof v === 'object') return '—';
  const s = String(v).trim();
  return s === '' ? '—' : s;
}

/**
 * Cột CisWorkspace chứng minh được kiểu vô hướng ngày/tên/mã
 * (dot-1913, phân xử từng cột thay blanket ô generic): fixture VO
 * dot-1336 (birth/Birthday/sqsj/jzsj/rqrq/cqrq/ryrq/CreateTime/rq/
 * ghsj, xm/hzxm/mzh/zyh/cfh), schema BFF nullableStr (birth/ryrq/
 * ghsj/csny/ghrq, BRCSRQ), nhãn field-labels (csrq/cyrq/ksrq/jsrq/
 * kssj/jssj/RYSJ/CYSJ/sssj/LastModifyTime, blh/kh) + tiền lệ
 * normalize birth/ryrq dot-1863, ghrq dot-1907, account dot-1900.
 * Boolean/mảng/object ở các cột này là sai kiểu chắc chắn, không
 * phải giá trị thật. Cột boolean thật trong cùng grid (Gender,
 * bdsfxm — fixture dot-1336) và cột lạ/trạng thái chưa phân xử
 * (xb/zt) KHÔNG có trong tập này nên qua formatCellValue
 * (dot-2057: bool cột cờ Có/Không, object/mảng '—' thay JSON
 * thô). dot-2058 phân xử nốt Paras/Tools/HeadIcon/Paralist theo
 * VO gốc: ReportConfigVO Paras/Tools string, SysStaffEntity
 * HeadIcon string (mảng/object ở đó là sai kiểu -> '—' đúng),
 * Paralist IList<ReportPara{p string}> là mảng thật duy nhất —
 * workspaceCellText hiện tên tham số thay '—'.
 *
 * dot-1921 mở rộng từng cột còn lại của chính fixture VO dot-1336
 * (expectedCols 12 workspace): mã/tên vô hướng Id/cfId/gh/zjlx/
 * Name/py/DepartmentCode/zc/ghks/kdks/ywlsh/brxz/brly/ks/ysgh/
 * bqCode/bqmc/BedNo/RptName/RptSource/CreatorCode/DietType/
 * DietGroup/hljb + tên hlysname/brfoodname/pfqkname/gdhlname +
 * tuổi nl + giờ sj (số 8, cis-write nhãn 'giờ' sj:8) — fixture
 * đều chuỗi/số/null, schema/nhãn corroborate (Id/zjlx/brxz/ks/
 * bqCode nullableStr/optStr BFF, gh 'Mã nhân viên', cfId 'Mã đơn
 * thuốc', py 'Mã vần', bqmc 'Tên khu bệnh'); LastModifierCode
 * cùng cặp cột hiển thị CreatorCode (cis-sensitive).
 *
 * dot-1926 phân xử cột trạng thái/cờ/giới tính còn lại của fixture
 * bằng VO gốc từng workspace (verify dot-1921 PASS, residual này):
 * shzt/qyzt/cfzt string ElectronicPrescriptionVO (don-thuoc-dien-tu,
 * SQL qyzt/cfzt là tên trạng thái), ywbz/ywlx string QueueInfo
 * (hang-doi; ywlx int? MsgNoticeVO cũng vô hướng), sqzt int?
 * ClinicApplyInfoVO (hoi-chan; cis-write số 1-4, boolean bị loại
 * dot-1652), sex string InpWardPatTreeVO (wardRow; BFF nullableStr
 * cis-api, sexLabel boolean -> '—') — toàn repo không VO nào khai
 * boolean/mảng cho 7 tên này nên boolean/mảng/object là sai kiểu
 * chắc chắn. Ngược lại xb/zt/Gender KHÔNG thêm: có VO boolean thật
 * trùng tên (SysDepartmentBindingVO bool xb Sett, SurgeryEntity
 * bool zt, SysStaffEntity bool? Gender) nên khớp theo tên toàn cục
 * không chắc chắn; boolean/mảng thật + cột lạ giữ nguyên.
 */
const WORKSPACE_SCALAR_COLUMNS: ReadonlySet<string> = new Set([
  // Ngày/giờ
  'birth', 'birthday', 'csny', 'csrq', 'brcsrq', 'ryrq', 'rqrq',
  'cqrq', 'cyrq', 'sqsj', 'jzsj', 'ghsj', 'ghrq', 'createtime',
  'lastmodifytime', 'rq', 'ksrq', 'jsrq', 'kssj', 'jssj', 'rysj',
  'cysj', 'sssj', 'startdate', 'enddate', 'starttime', 'endtime',
  'sj',
  // Họ tên / mã vô hướng
  'xm', 'hzxm', 'brxm', 'zyh', 'mzh', 'blh', 'cfh', 'kh', 'account',
  // dot-1921: mã/tên/tuổi fixture dot-1336 (xem trên)
  'id', 'cfid', 'gh', 'zjlx', 'name', 'py', 'departmentcode', 'zc',
  'ghks', 'kdks', 'ywlsh', 'brxz', 'brly', 'ks', 'ysgh', 'nl',
  'bqcode', 'bqmc', 'bedno', 'rptname', 'rptsource', 'creatorcode',
  'lastmodifiercode', 'diettype', 'dietgroup', 'hljb', 'hlysname',
  'brfoodname', 'pfqkname', 'gdhlname',
  // dot-1926: trạng thái/cờ/giới tính VO gốc string/int (xem trên);
  // xb/zt/Gender có VO boolean trùng tên nên không thêm.
  'shzt', 'qyzt', 'cfzt', 'ywbz', 'ywlx', 'sqzt', 'sex',
]);

/**
 * dot-1931: xb/zt phân xử theo slug workspace + VO gốc, không theo
 * tên toàn cục (bool xb SysDepartmentBindingVO Sett, bool zt
 * SurgeryEntity vẫn tồn tại ngoài các slug này). xb string hiển thị
 * trong slice-10: QueueInfo hang-doi, ClinicApplyInfoVO hoi-chan/
 * lich-hen-phong-kham, OperatPatVO chi-dinh-phau-thuat,
 * OutpatientDetailVO tra-cuu-ngoai-tru; xb string ngoài slice-10
 * hiện tại: OutpatientNursequeryVO dieu-duong-ngoai-tru. zt string
 * (ngoài slice-10 hiện tại, phòng thủ khi mở rộng cột/row subset):
 * QueueInfo/ClinicApplyInfoVO như trên, SysStaffEntity he-thong,
 * InPatientPatientSearchVO benh-an-goc/nhap-vien, ReportConfigVO
 * bao-cao, InpatientDietBaseEntity tu-van-dinh-duong,
 * InpatientVitalSignsEntity (base của Dto) sinh-hieu. Gender
 * KHÔNG có slug nào: he-thong SysStaffEntity bool? Gender là
 * boolean thật, giữ Có/Không. Slug lạ/thiếu slug giữ nguyên cũ.
 *
 * dot-1936 phân xử tiếp cột workspace NGOÀI fixture dot-1336 khác
 * xb/zt theo đúng VO gốc từng slug (verify dot-1931 PASS, residual
 * này; base 544f734ca): di-ung PatientGmxxDetailVO
 * (GetPatientGmxxList) xmCode/xmmc/gmlx/gmlxmc trong slice-10 +
 * gmyp/Remark/CreatorName ngoài slice; chuan-bi-thuoc
 * SysMedicineProfitLossReasonEntity (GetLossProfitReasonListByType)
 * syyyId/syyy/sybz/zt string + px int?; mau-benh-an
 * MRTemplateListBO (SelectTemplateList) mbId/mbmc; mau-chi-dinh
 * InspectionTemplateTreeVO (GetTemplateListByType) mbId/mbmc/dlmc;
 * mau-don-thuoc PresTemplateTree (SelectCfTemplateList)
 * mbmc/cflx int/mbId; danh-muc VisitDeptSetVO (SelectVisitDeptSet)
 * staffName/subordinateDeptCode/subordinateDeptName; chi-dinh
 * CurrentViewVO (GetTodayValidService) yzId/clbz/yznr/tzsj/
 * yzzt int/zh int?/lrz; kho-khoa VProductStorageEntity
 * (GetProductStorage) ksName/productId/wzmc/lb/slStr/zkc int/
 * lsjStr/lsj decimal trong slice-10; tu-dien-phu
 * SysAuxiliaryDictionaryEntity (GetListByOrg) zt string (Code/
 * ParentId không xử: Code thuộc quyết menu numeric của parent,
 * ParentId đã strip denylist). Cột còn lại của các VO này đã có
 * trong allowlist74 (Id/xm/csrq/sex/blh/mzh, CreatorCode/
 * CreateTime/LastModifyTime/LastModifierCode, account/ysgh,
 * kssj, ks/py/Name) nên không lặp. Boolean/mảng/object ở đúng
 * slug+cột trên là sai kiểu chắc chắn; slug khác/thiếu slug giữ
 * nguyên, không nới allowlist74.
 *
 * dot-1944 phân xử nốt workspace ngoài fixture còn lại của
 * residual dot-1936 theo VO gốc tại base 544f734ca:
 * benh-an-goc/nhap-vien InPatientPatientSearchVO
 * (GetInPatSearchPaginationList) WardCode/WardName/bedCode string
 * (zyh/blh/xm/sex/birth/ryrq/rqrq đã allowlist74, zt dot-1931 giữ);
 * tra-cuu-ngoai-tru OutpatientDetailVO
 * (GetOutpatientDetailGridJson) brxzmc/jzks string, cfs/jcs int,
 * cfje/jcje/fjxm decimal (jzsj/mzh/xm allowlist, xb dot-1931);
 * chi-dinh-xet-nghiem YCYL_DtxdscDTO (GetJcDtxdmc, object đơn ->
 * một dòng) PatientID/PlaceerOrderNo/FileType/FileNo/
 * FileTotalNum/FileStreams/FileHash/CheckNumber/FileDesc/
 * Sjscjgmc đều string; dieu-duong-ngoai-tru
 * OutpatientNursequeryVO (skintesfrom) cfmxId/ypcode/ypmc/zh/
 * cfmxnr/yfcode/ypyfmc/lrjg/barcode/yscode/ysmc/CreatorName/
 * LastModifierName/cancel/iscancel/gmxxid string, cflx int?,
 * je decimal (mzh/blh/xm/sex/kssj/cfId/cfh/CreateTime/
 * LastModifyTime allowlist, xb dot-1931); in-an-dieu-tri
 * TreatmentPrintVO (GetDetailGridJson) zxrq DateTime, mcsl/zyxz/
 * fzxh int?, dw/yznr/lrz/zt/bedcode/clbz string (Id/zyh/
 * createtime/creatorcode/hzxm allowlist); in-an-ngoai-le
 * ExecReportReportRightVO (QueryExecDetailGridJson) yzId/clbz/
 * yzh/yznr/shz/zxz/ypyfdm/isjf string, zh/lyxh int?, zxsj
 * DateTime?, yzlx int, dj/sl/je decimal? (hzxm/zyh allowlist);
 * nghiep-vu-chinh/danh-sach-benh-nhan/kham-benh
 * PatientVisitInfoVO (GetPatientVisitList) jzlx/jzlxmc/jzId/
 * mzzyh/ksmc/jszt/jsztmc string (xm/kh/sj allowlist); don-thuoc
 * getdzcfnrxs List<string> -> CisWorkspace bọc {value} nên value
 * string; kho-khoa VProductStorageEntity ngoài slice-10 (verify
 * dot-1936 bổ sung) lsze/jj/minjj/jjze decimal, bmdwmc/zxdwmc/gg/
 * brand/sccj/yxqStr/pc/ph string, yxq DateTime?, zhyz/kykcsl int,
 * kcyjz int?, wzjj/wzlsj decimal?. chi-dinh-phau-thuat OperatPatVO
 * hết cột (zyh/xm/nl/py
 * allowlist, xb dot-1931); tu-van-benh-nhan/vat-ly-tri-lieu
 * RehabVO py/Name allowlist, Code không xử (quyết menu numeric
 * parent). Boolean/mảng/object đúng slug+cột -> null; slug
 * khác/thiếu slug/Code/Gender giữ nguyên, allowlist74 không nới.
 */
const WORKSPACE_SLUG_SCALAR_COLUMNS: ReadonlyMap<
  string,
  ReadonlySet<string>
> = new Map([
  ['hang-doi', new Set(['xb', 'zt'])],
  ['hoi-chan', new Set(['xb', 'zt'])],
  ['lich-hen-phong-kham', new Set(['xb', 'zt'])],
  ['chi-dinh-phau-thuat', new Set(['xb'])],
  // dot-1944: VO gốc workspace ngoài fixture còn lại (xem trên)
  ['tra-cuu-ngoai-tru', new Set(['xb', 'brxzmc', 'jzks', 'cfs', 'cfje', 'jcs', 'jcje', 'fjxm'])],
  ['dieu-duong-ngoai-tru', new Set(['xb', 'cfmxid', 'ypcode', 'ypmc', 'zh', 'cfmxnr', 'yfcode', 'ypyfmc', 'lrjg', 'cflx', 'barcode', 'yscode', 'ysmc', 'creatorname', 'lastmodifiername', 'cancel', 'iscancel', 'gmxxid', 'je'])],
  ['he-thong', new Set(['zt'])],
  ['benh-an-goc', new Set(['zt', 'wardcode', 'wardname', 'bedcode'])],
  ['nhap-vien', new Set(['zt', 'wardcode', 'wardname', 'bedcode'])],
  ['chi-dinh-xet-nghiem', new Set(['patientid', 'placeerorderno', 'filetype', 'fileno', 'filetotalnum', 'filestreams', 'filehash', 'checknumber', 'filedesc', 'sjscjgmc'])],
  ['in-an-dieu-tri', new Set(['zxrq', 'mcsl', 'dw', 'zyxz', 'yznr', 'lrz', 'zt', 'bedcode', 'clbz', 'fzxh'])],
  ['in-an-ngoai-le', new Set(['yzid', 'clbz', 'yzh', 'zh', 'yznr', 'zxsj', 'shz', 'zxz', 'yzlx', 'ypyfdm', 'lyxh', 'isjf', 'dj', 'sl', 'je'])],
  ['nghiep-vu-chinh', new Set(['jzlx', 'jzlxmc', 'jzid', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'])],
  ['danh-sach-benh-nhan', new Set(['jzlx', 'jzlxmc', 'jzid', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'])],
  ['kham-benh', new Set(['jzlx', 'jzlxmc', 'jzid', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'])],
  ['don-thuoc', new Set(['value'])],
  ['bao-cao', new Set(['zt'])],
  ['tu-van-dinh-duong', new Set(['zt'])],
  ['sinh-hieu', new Set(['zt'])],
  // dot-1936: VO gốc workspace ngoài fixture (xem trên)
  ['di-ung', new Set(['xmcode', 'xmmc', 'gmlx', 'gmlxmc', 'gmyp', 'remark', 'creatorname'])],
  ['chuan-bi-thuoc', new Set(['syyyid', 'syyy', 'sybz', 'zt', 'px'])],
  ['mau-benh-an', new Set(['mbid', 'mbmc'])],
  ['mau-chi-dinh', new Set(['mbid', 'mbmc', 'dlmc'])],
  ['mau-don-thuoc', new Set(['mbmc', 'cflx', 'mbid'])],
  ['danh-muc', new Set(['staffname', 'subordinatedeptcode', 'subordinatedeptname'])],
  ['chi-dinh', new Set(['yzid', 'clbz', 'yznr', 'tzsj', 'yzzt', 'zh', 'lrz'])],
  ['kho-khoa', new Set(['ksname', 'productid', 'wzmc', 'lb', 'slstr', 'zkc', 'lsjstr', 'lsj', 'lsze', 'jj', 'minjj', 'jjze', 'bmdwmc', 'zxdwmc', 'gg', 'brand', 'sccj', 'yxqstr', 'yxq', 'zhyz', 'kykcsl', 'kcyjz', 'wzjj', 'wzlsj', 'pc', 'ph'])],
  ['tu-dien-phu', new Set(['zt'])],
]);

/**
 * Đối số ô CisWorkspace đưa vào formatCellValue (dot-1913): chuỗi
 * đệm trim/trắng -> null như dot-1578; cột ngày/tên/mã ở trên mà
 * boolean/mảng/object sai kiểu -> null (hiện '—' thay Có/Không/
 * JSON thô), số (kể cả 0) giữ nguyên như cũ; cột còn lại truyền
 * thẳng để boolean/mảng thật không đổi. dot-1931: thêm slug tùy
 * chọn để xb/zt chỉ chuẩn hoá ở workspace VO string đã chứng minh.
 */
export function workspaceCellArg(
  value: unknown,
  column: string,
  slug?: string,
): unknown {
  if (typeof value === 'string') return value.trim() || null;
  const col = column.trim().toLowerCase();
  if (
    typeof value !== 'number' &&
    (WORKSPACE_SCALAR_COLUMNS.has(col) ||
      (slug !== undefined &&
        (WORKSPACE_SLUG_SCALAR_COLUMNS.get(slug.trim())?.has(col) ??
          false)))
  ) {
    return null;
  }
  return value;
}

/** dot-2058: format riêng cột mảng thật Paralist (bao-cao,
 * ReportConfigVO.Paralist IList<ReportPara> — ReportList SQL
 * không select nên thường null, ReportConfInfo mới dựng từ
 * Paras.Split(',')): nối tên tham số p ', ' — cùng nội dung cột
 * Paras chuỗi đã hiện nguyên văn nên không lộ thêm gì, không
 * JSON thô/key kỹ thuật khác (orgId lồng bị bỏ). Phần tử không
 * phải object {p: chuỗi không trống} bị bỏ; mảng rỗng/toàn rác
 * -> '—'. Cột khác hoặc giá trị không phải mảng -> null để
 * caller lùi formatCellValue(workspaceCellArg(...)) như cũ
 * (Paras/Tools/HeadIcon chuỗi hiện nguyên, mảng sai kiểu '—'). */
export function workspaceCellText(
  value: unknown,
  column: string,
): string | null {
  if (column.trim().toLowerCase() !== 'paralist' || !Array.isArray(value)) {
    return null;
  }
  const parts = value
    .map((x) =>
      x !== null && typeof x === 'object' && !Array.isArray(x)
        ? (x as { p?: unknown }).p
        : undefined,
    )
    .filter((x): x is string => typeof x === 'string' && x.trim() !== '')
    .map((x) => x.trim());
  return parts.length > 0 ? parts.join(', ') : '—';
}

/** Tham số query BFF: đệm trim, chỉ-khoảng-trắng/thiếu -> undefined
 * (dot-1597: `sp.get(x) ?? undefined` giữ '   ' nên z.coerce.number
 * biến yzzt trắng thành 0 lọc nhầm trạng thái, page/limit trắng
 * thành 0 -> 400, enum yzlx/order đệm -> 400, sort trắng gửi
 * nguyên văn upstream thay mặc định). */
export function cleanQueryParam(
  v: string | null | undefined,
): string | undefined {
  const s = (v ?? '').trim();
  return s === '' ? undefined : s;
}

/** Chuỗi lỗi hiển thị: lỗi trắng/đệm từ BFF/upstream không chặn
 * fallback (dot-1597: json.error với toán tử ??/|| fallback với
 * error='   ' hiện hộp lỗi trắng; đệm giữ nguyên văn). */
export function errorText(
  fallback: string,
  ...values: readonly (string | null | undefined)[]
): string {
  return firstNonBlank(...values, fallback);
}

/** Lý do reject hiển thị (dot-1607): Error message trắng/rỗng hoặc
 * chuỗi trắng lùi fallback — trước đây String(reason) hiện 'Error:'
 * / ô trắng ở trang chủ + connection-status; đệm trim. */
export function reasonText(fallback: string, reason: unknown): string {
  // dot-1640: reason object từng hiện '[object Object]' ở banner.
  const raw =
    reason instanceof Error
      ? reason.message
      : typeof reason === 'string'
        ? reason
        : '';
  return firstNonBlank(raw, fallback);
}

/** Chuẩn hoá tìm kiếm contains (dot-1607): trim + gộp khoảng trắng
 * liên tiếp + thường — từ khóa 'khoa  noi' (2 dấu cách) từng trượt
 * dòng 'Khoa Noi', tên dòng đệm/gộp khác nhau cũng trượt. */
export function searchText(v: unknown): string {
  // dot-1631: object thành '[object object]' nên từ khóa 'object'
  // khớp giả mọi dòng có field lồng; chỉ vô hướng/mảng vô hướng mới tìm.
  if (Array.isArray(v)) {
    return v
      .filter((x) => x !== null && x !== undefined && typeof x !== 'object')
      .map((x) => searchText(x))
      .filter((x) => x !== '')
      .join(' ');
  }
  if (v === null || v === undefined || typeof v === 'object') return '';
  // dot-1640: boolean hiện 'Có/Không' nên tìm theo nhãn đó, không
  // khớp giả 'true'; NaN/Infinity không phải từ khóa thật.
  if (typeof v === 'boolean') return v ? 'có' : 'không';
  if (typeof v === 'number' && !Number.isFinite(v)) return '';
  return String(v).trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Ngày/giờ query ISO hợp lệ thật (dot-1631): tham số ksrq/jsrq gọi
 * thẳng BFF từng gửi '2026-02-30'/chuỗi rác cho DateTime? gốc
 * (GetPatientVisitList) thành 502 khó hiểu. Nhận yyyy-MM-dd và
 * yyyy-MM-dd[T ]HH:mm(:ss), kiểm ngày tồn tại thật. */
export function isValidIsoDateParam(value: string): boolean {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(
      value.trim(),
    );
  if (!m) return false;
  const [, y, mo, d, hh, mm, ss] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (
    date.getUTCFullYear() !== Number(y) ||
    date.getUTCMonth() !== Number(mo) - 1 ||
    date.getUTCDate() !== Number(d)
  ) {
    return false;
  }
  return (
    hh === undefined ||
    (Number(hh) <= 23 && Number(mm) <= 59 && (ss === undefined || Number(ss) <= 59))
  );
}

/** Gộp khoảng trắng liên tiếp (dot-1619): tìm kiếm danh mục qua
 * foldSearchText (package dùng chung, chỉ bỏ dấu/thường) còn trượt
 * từ khóa 2 dấu cách như các tìm kiếm dot-1607 đã sửa. */
export function collapseSearchWhitespace(v: string): string {
  return v.trim().replace(/\s+/g, ' ');
}

/** Số thập phân vendor dạng khác (dot-1756): optNum/menuPx từng chỉ
 * nhận '-?\d+(\.\d+)?' nên '+5'/'.5'/'5.' thành null như thiếu,
 * trái normalizeNumericCode dot-1743 đã nhận '+1'/'1.'. Chỉ thập
 * phân nguyên văn (dấu +/-, thiếu phần nguyên hoặc phần thập phân)
 * mới đọc; hex/khoa học/boolean/object là thiếu. KHÔNG dùng cho
 * write form — '+5'/'.5' ở write vẫn chặn fail-closed dot-1662. */
export function parseDecimalNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const text = v.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

/** Cờ boolean vendor dạng khác (dot-1756): optBool catalog/users và
 * asBool SSO từng chỉ nhận '1'/'0'/'true'/'false' nên ' 01 '/' +1 '/
 * '1.0'/'-0' thành null/undefined như thiếu cờ, trái yjbz PACS
 * dot-1743. null/undefined giữ nguyên để schema phân biệt thiếu;
 * giá trị lạ -> null. */
export function normalizeOptBool(
  v: unknown,
): boolean | null | undefined {
  if (v === null || v === undefined) return v;
  if (v === true || normalizeNumericCode(v) === '1') return true;
  if (v === false || normalizeNumericCode(v) === '0') return false;
  if (typeof v === 'string') {
    const text = v.trim().toLowerCase();
    if (text === 'true') return true;
    if (text === 'false') return false;
  }
  return null;
}

/** Tham số nguyên query BFF (dot-1756): z.coerce.number từng nhận
 * '0x10'/'1e2' thành 16/100 như parsePaginationParam dot-1662 đã
 * chặn ở drug-usage; '+5'/'05'/'5.'/'5.0' là nguyên thật. Phân số
 * thật/hex/khoa học -> null để schema pipe number 400 tường minh. */
export function parseDecimalIntParam(v: unknown): number | null {
  const n = parseDecimalNumber(v);
  return n !== null && Number.isInteger(n) ? n : null;
}

/** testId từ prop (dot-1756): testId đệm/chứa khoảng trắng từng ra
 * data-testid=" khoa -search" không khớp selector E2E; gộp khoảng
 * trắng thành '-', trắng/rỗng lùi fallback. */
export function normalizeTestId(v: unknown, fallback: string): string {
  const text = typeof v === 'string' ? v.trim().replace(/\s+/g, '-') : '';
  return text || fallback;
}

/** Số đếm/tổng hiển thị (dot-1619): total/records vendor âm, thập
 * phân, NaN/Infinity hoặc nhỏ hơn số dòng đã trả từng hiện thô
 * ('Tổng -3', 'Trang 1/2.5', '5 / 2 người dùng'). Chuẩn hoá số
 * nguyên >= minimum (thường = số dòng thật đã có); chuỗi số đệm
 * vẫn đọc được, giá trị lạ lùi minimum. */
export function safeCount(value: unknown, minimum = 0): number {
  const min = Number.isFinite(minimum)
    ? Math.min(Math.max(0, Math.trunc(minimum)), Number.MAX_SAFE_INTEGER)
    : 0;
  // dot-1662: chuỗi hex/khoa học ('0x10'/'1e3') không phải số đếm
  // thập phân vendor; tổng cực lớn kẹp MAX_SAFE_INTEGER để phân
  // trang/format không ra số không biểu diễn chính xác được.
  const text = typeof value === 'string' ? value.trim() : '';
  // dot-1756: total '+12'/'12.' và nhóm nghìn bằng khoảng trắng
  // ('1 000', NBSP) từng lùi minimum dù là tổng thật; nhóm phải đúng
  // 1-3 chữ số rồi từng nhóm 3 ('1 00' vẫn lạ -> minimum), hex/khoa
  // học vẫn bị chặn như dot-1662.
  const grouped = /^\+?\d{1,3}(?:[ \u00a0]\d{3})+(?:\.0*)?$/.test(text)
    ? text.replace(/[ \u00a0]/g, '')
    : text;
  const n =
    typeof value === 'number' ? value : (parseDecimalNumber(grouped) ?? NaN);
  return Number.isFinite(n) && n >= 0
    ? Math.min(Math.max(Math.trunc(n), min), Number.MAX_SAFE_INTEGER)
    : min;
}

/** Giá trị đầu tiên của searchParams Next (dot-1662): param lặp
 * (?q=a&q=b) Next trả string[] — .trim() trên mảng từng vỡ 500
 * trang chủ/deep-link; chỉ chuỗi đầu tiên mới là giá trị dùng. */
export function firstQueryValue(
  value: string | string[] | null | undefined,
): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.find((v): v is string => typeof v === 'string');
  }
  return undefined;
}

/** Giá trị searchParams trang không mơ hồ (dot-1696): dot-1690 đã
 * 400 param lặp mâu thuẫn ở API route, nhưng trang deep-link còn
 * firstQueryValue lấy giá trị đầu (?zyh=001&zyh=002 tự tra bệnh nhân
 * 001, ?zyh=&zyh=002 trắng che mã thật). Lặp mâu thuẫn sau trim ->
 * undefined (không tự điền/tự tra sai người); lặp giống hệt/đệm ->
 * giá trị đã trim. */
export function unambiguousQueryValue(
  value: string | string[] | null | undefined,
): string | undefined {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return undefined;
  const values = new Set(
    value.filter((v): v is string => typeof v === 'string').map((v) => v.trim()),
  );
  return values.size === 1 ? [...values][0] : undefined;
}

/** Param trang lặp mâu thuẫn (dot-1732): unambiguousQueryValue bỏ
 * giá trị mâu thuẫn để không tra sai người (dot-1696) nhưng 4 trang
 * deep-link bỏ im lặng — người dùng tưởng liên kết đã áp dụng
 * trong khi ô tra cứu trống/tab mặc định. Trang chủ đã cảnh báo
 * q/page từ dot-1704; helper này để các trang còn lại cảnh báo
 * cùng mẫu. Lặp giống hệt/đệm không mâu thuẫn. */
export function hasConflictingQueryValue(
  value: string | string[] | null | undefined,
): boolean {
  // dot-1743 (verify dot-1732 §5): mảng rỗng không phải mâu thuẫn.
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    unambiguousQueryValue(value) === undefined
  );
}

/** Mã enum số nguyên vendor (dot-1743): Sex DRG đã chuẩn hoá
 * '01'/'+1'/'1.0'/'1.' = 1 từ dot-1713/1732, nhưng các mã enum
 * nguyên khác (yplx/ghzt/yzzt/zybz/sex/zt/locked/yjbz) còn so
 * nguyên văn nên cùng giá trị đó thành "không rõ"/lọc trượt/đang
 * nằm sai. Chỉ dạng nguyên thập phân (dấu +/-, số 0 đầu, phần
 * thập phân toàn 0) mới chuẩn hoá; mã lạ giữ nguyên văn đã trim
 * để hiển thị, boolean/object là thiếu. KHÔNG dùng cho mã định
 * danh có số 0 đầu thật (yfCode '008', DeptCode '01', zyh). */
export function normalizeNumericCode(v: unknown): string {
  const text =
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  const m = /^([+-]?)(\d+)(?:\.0*)?$/.exec(text);
  if (!m) return text;
  const digits = m[2].replace(/^0+(?=\d)/, '');
  return digits === '0' ? '0' : `${m[1] === '-' ? '-' : ''}${digits}`;
}

/** Param query API lặp với giá trị mâu thuẫn (dot-1690): sp.get()
 * lấy giá trị đầu, bỏ giá trị sau im lặng (?zyh=001&zyh=002 tra
 * bệnh nhân 001 như không có 002; ?zyh=&zyh=002 trắng che mã thật),
 * riêng nguoi-dung Object.fromEntries lại lấy giá trị cuối — ngược
 * nhau. Trả danh sách khóa (trong `keys` route thật sự đọc) có >1
 * giá trị phân biệt sau trim để route 400 tường minh; lặp giống hệt
 * (?page=1&page=1, đệm khác nhau) không mâu thuẫn, param lạ không xét. */
export function conflictingQueryParams(
  sp: URLSearchParams,
  keys: readonly string[],
): string[] {
  return keys.filter((key) => {
    const values = new Set(sp.getAll(key).map((v) => v.trim()));
    return values.size > 1;
  });
}

/** Lỗi + chi tiết panel chặn: trắng = thiếu từng phần, cả hai
 * thiếu -> câu mặc định thay đoạn trắng (dot-1597). */
export function blockedErrorText(
  error: string | null | undefined,
  detail: string | null | undefined,
): string {
  const e = firstNonBlank(error);
  const d = firstNonBlank(detail);
  if (e && d) return `${e} — ${d}`;
  return e || d || 'Không tải được dữ liệu';
}

/**
 * Lọc tìm kiếm gửi BFF/upstream: trim từng giá trị, bỏ khóa
 * trống/chỉ-khoảng-trắng (trước đây `v !== ''` giữ cả '   ' và mã
 * đệm ' 01000 ' gửi nguyên văn nên khớp chính xác phía gốc trượt).
 * Giá trị '0' vẫn giữ — chỉ khoảng trắng mới là thiếu.
 */
export function cleanSearchFilters(
  filters: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(filters)) {
    // dot-1662: khóa __proto__/constructor/prototype không phải
    // filter nghiệp vụ; giá trị sai kiểu runtime không vỡ .trim().
    if (['__proto__', 'constructor', 'prototype'].includes(k)) continue;
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s !== '') out[k] = s;
  }
  return out;
}

/** So sánh 2 mốc ISO đã qua isValidIsoDateParam theo đúng instant
 * (dot-1652): so chuỗi thô coi '2026-01-05 10:00:00' > '2026-01-05
 * 10:00' nên khoảng ngày bằng nhau khác format bị 400 oan; ngày
 * không giờ = 00:00:00 như DateTime gốc. Trả âm/0/dương. */
export function compareIsoDateParam(a: string, b: string): number {
  const key = (v: string): string => {
    const m =
      /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(v.trim());
    if (!m) return v.trim();
    return `${m[1]} ${m[2] ?? '00'}:${m[3] ?? '00'}:${m[4] ?? '00'}`;
  };
  const ka = key(a);
  const kb = key(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/** Chỉ dòng object thật trong mảng BFF (dot-1652): phần tử
 * null/vô hướng/mảng lồng từng vỡ render/khóa dòng ở các bảng chỉ
 * kiểm Array.isArray(data) như CatalogClient dot-1640 đã sửa. */
export function objectRows<T>(rows: readonly unknown[]): T[] {
  return rows.filter(
    (r): r is T => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
}

/** Cờ `found` của BFF tra cứu phải là boolean thật và khớp có/không
 * dữ liệu (dot-1811): contract route luôn trả found:true+data hoặc
 * found:false+data rỗng/null, nhưng JSON cast không bảo đảm — từng
 * chỗ chỉ kiểm `found === false`/`=== true` từng nhánh nên
 * found:'false'/1/thiếu hẳn kèm data vẫn hiện hồ sơ như tìm thấy
 * (InpatientInfoSearch), còn TreatmentInfoSearch bỏ qua found nên
 * found:false kèm dòng vẫn hiện bệnh nhân. Sai kiểu/thiếu/mâu thuẫn
 * đều là sai shape, fail-closed như guard ok dot-1792. */
export function foundFlagConsistent(found: unknown, hasData: boolean): boolean {
  return (found === true && hasData) || (found === false && !hasData);
}

/**
 * Có ký tự điều khiển U+0000–U+001F hoặc U+007F không.
 * dot-2005: vòng lặp charCode thay regex ký tự điều khiển (lint
 * no-control-regex ở next build) — tương đương hệt khoảng cũ.
 */
export function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Đích redirect sau đăng nhập/adopt — CHỈ path tương đối cùng origin.
 * Đệm khoảng trắng quanh path thật vẫn nhận (trim trước); URL tuyệt
 * đối, `//evil`, backslash, trống -> '/'. Dùng chung LoginForm +
 * sso-adopt để không lệch luật chống open-redirect.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  const target = (next ?? '').trim();
  // dot-1597 (verify dot-1578 CONDITIONAL): ký tự điều khiển giữa
  // chuỗi — '/\t/evil.example' (và \n/\r) qua được guard '/' + '//'
  // nhưng URL parser xoá tab/newline thành '//evil.example'
  // open-redirect qua ?next=/%09/evil.example. Reject, không nới guard khác.
  if (
    // dot-1662: mọi ký tự điều khiển (không chỉ tab/CR/LF) và dấu
    // phân cách mã hóa ngay sau '/' ('/%2f', '/%5c', '/%2e%2e')
    // từng qua guard rồi router/server chuẩn hoá thành đường khác.
    hasControlChar(target) ||
    !target.startsWith('/') ||
    target.startsWith('//') ||
    /^\/%(?:2f|5c|2e)/i.test(target) ||
    target.includes('\\')
  ) {
    return '/';
  }
  return target;
}
