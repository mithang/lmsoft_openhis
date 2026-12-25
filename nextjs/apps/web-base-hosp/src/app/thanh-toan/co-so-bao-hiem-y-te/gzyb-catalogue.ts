/**
 * GzybBaseInfo (dot-2393, verify387 A071-A074) — hằng số + parse
 * fail-closed cho trang Cơ sở dữ liệu BHYT, đối chiếu Web MVC gốc:
 * - Danh mục: Areas/Settlement/Views/GzybBaseInfo/
 *   MedicalInsuranceCatalogue.cshtml select #XZNR (13 mã tải xuống;
 *   1304/1312/1316-1319 là tab tra cứu qua dịch vụ BHYT cục bộ,
 *   không thuộc CatalogueData/GetVer).
 * - Cột: SELECT từng mã trong GzybBaseInfoDmnService.
 *   Get_G_yb_mluCommon_Info (VO G_yb_mluCommon_Info); Catalogl.js
 *   mlbh() gốc nằm ở static resource ngoài repo nên nhãn lấy từ
 *   comment VO/SQL, trường chưa rõ nhãn giữ nguyên mã trường.
 * - GetVer: {bbh} (Header ?? "0"); MaxLsh: {maxlsh} int, null khi
 *   API bắt lỗi như gốc trả rỗng; CatalogueData: paged {rows,records}.
 */
import { isConsistentPagedCounts } from '@/lib/pagination';

export interface GzybCatalogue {
  code: string;
  label: string;
}

export const GZYB_CATALOGUES: GzybCatalogue[] = [
  { code: '1301', label: '[1301] Tải danh mục thuốc Tây và thuốc thành phẩm Đông y' },
  { code: '1302', label: '[1302] Tải danh mục thuốc Đông y dạng thang' },
  { code: '1303', label: '[1303] Tải danh mục chế phẩm của cơ sở y tế' },
  { code: '1305', label: '[1305] Tải danh mục hạng mục dịch vụ y tế' },
  { code: '1306', label: '[1306] Tải danh mục vật tư y tế' },
  { code: '1307', label: '[1307] Tải danh mục bệnh và chẩn đoán' },
  { code: '1308', label: '[1308] Tải danh mục phẫu thuật' },
  { code: '1309', label: '[1309] Tải danh mục bệnh mạn tính/đặc biệt ngoại trú' },
  { code: '1310', label: '[1310] Tải danh mục bệnh thanh toán theo bệnh' },
  { code: '1311', label: '[1311] Tải danh mục bệnh phẫu thuật trong ngày' },
  { code: '1313', label: '[1313] Tải danh mục hình thái học u bướu' },
  { code: '1314', label: '[1314] Tải danh mục bệnh Đông y' },
  { code: '1315', label: '[1315] Tải danh mục chứng hậu Đông y' },
];

export function isGzybCatalogueCode(v: string): boolean {
  return GZYB_CATALOGUES.some((c) => c.code === v);
}

const LABELS: Record<string, string> = {
  MED_LIST_CODG: 'Mã danh mục y tế',
  REG_NAME: 'Tên đăng ký',
  // dot-2456 (review 53): nhãn cột 1301/1303/1306 theo comment
  // VO G_yb_wm_tcmpat_info_bVO gốc, trước hiện mã trường thô.
  DRUGSTDCODE: 'Mã chuẩn của thuốc',
  DRUG_DOSFORM: 'Dạng bào chế thuốc',
  DRUG_DOSFORM_NAME: 'Tên dạng bào chế thuốc',
  DRUG_TYPE: 'Loại thuốc',
  DRUG_SPEC: 'Quy cách thuốc',
  REG_DOSFORM: 'Dạng bào chế đăng ký',
  REG_SPEC: 'Quy cách đăng ký',
  EACH_DOS: 'Liều dùng mỗi lần',
  OTC_FLAG: 'Cờ thuốc không kê đơn',
  PACMATL: 'Chất liệu bao bì',
  EFCC_ATD: 'Chức năng và chỉ định',
  MIN_PAC_CNT: 'Số lượng đóng gói nhỏ nhất',
  MIN_PACUNT: 'Đơn vị đóng gói nhỏ nhất',
  MIN_PREPUNT: 'Đơn vị bào chế nhỏ nhất',
  DRUG_EXPY: 'Hạn dùng của thuốc',
  MIN_PRCUNT: 'Đơn vị tính giá nhỏ nhất',
  PRODENTP_CODE: 'Mã doanh nghiệp sản xuất',
  PRODENTP_NAME: 'Tên doanh nghiệp sản xuất',
  MKT_STAS: 'Trạng thái thị trường',
  DRUG_PRODNAME: 'Tên thương mại của thuốc',
  TCMHERB_NAME: 'Tên thuốc Đông y dạng thang',
  HI_GENNAME: 'Tên chung BHYT',
  SERVITEM_NAME: 'Tên hạng mục dịch vụ',
  DIAG_CODE: 'Mã chẩn đoán',
  DIAG_NAME: 'Tên chẩn đoán',
  OPRN_OPRT_CODE: 'Mã phẫu thuật',
  OPRN_OPRT_NAME: 'Tên phẫu thuật',
  OPSP_DISE_CODE: 'Mã bệnh mạn tính/đặc biệt',
  OPSP_DISE_NAME: 'Tên bệnh mạn tính/đặc biệt',
  BYDISE_SETL_LIST_CODE: 'Mã bệnh thanh toán theo bệnh',
  BYDISE_SETL_DISE_NAME: 'Tên bệnh thanh toán theo bệnh',
  DAYSRG_DISE_LIST_CODE: 'Mã bệnh phẫu thuật trong ngày',
  DAYSRG_DISE_NAME: 'Tên bệnh phẫu thuật trong ngày',
  TMOR_CELL_TYPE_CODE: 'Mã hình thái học u bướu',
  TMOR_CELL_TYPE: 'Hình thái học u bướu',
  DISE_TYPE_CODE: 'Mã bệnh Đông y',
  DISE_TYPE_NAME: 'Tên bệnh Đông y',
  SDS_TYPE_CODE: 'Mã chứng hậu Đông y',
  SDS_TYPE_NAME: 'Tên chứng hậu Đông y',
  BEGNDATE: 'Ngày bắt đầu',
  ENDDATE: 'Ngày kết thúc',
  BEGNTIME: 'Thời gian bắt đầu',
  ENDTIME: 'Thời gian kết thúc',
  VER: 'Số phiên bản',
  VER_NAME: 'Tên phiên bản',
  VALI_FLAG: 'Hiệu lực',
};

const COLUMNS: Record<string, string[]> = {
  '1301': ['MED_LIST_CODG', 'REG_NAME', 'DRUGSTDCODE', 'DRUG_DOSFORM', 'DRUG_DOSFORM_NAME', 'DRUG_TYPE', 'DRUG_SPEC', 'REG_DOSFORM', 'REG_SPEC', 'EACH_DOS', 'OTC_FLAG', 'PACMATL', 'EFCC_ATD', 'MIN_PAC_CNT', 'MIN_PACUNT', 'MIN_PREPUNT', 'DRUG_EXPY', 'MIN_PRCUNT', 'PRODENTP_CODE', 'PRODENTP_NAME', 'MKT_STAS', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1302': ['MED_LIST_CODG', 'TCMHERB_NAME', 'MED_PART', 'CNVL_USED', 'NATFLA', 'CAT', 'BEGNDATE', 'ENDDATE', 'VER', 'VALI_FLAG', 'VER_NAME', 'MLMS_NAME', 'EFCC_ATD', 'PSDG_MTD', 'ECY_TYPE', 'MLMS_CAT_SOUC'],
  // 1303 SELECT gốc thiếu dấu phẩy "EFCC_ATD PSDG_MTD" nên cột trả
  // về mang tên PSDG_MTD (giá trị EFCC_ATD) — giữ đúng tên trả về,
  // ghi residual, không sửa backend trong vòng này.
  '1303': ['MED_LIST_CODG', 'DRUG_PRODNAME', 'DOSFORM', 'EFCC_ATD', 'DRUG_SPEC', 'EACH_DOS', 'DRUG_TYPE', 'PACMATL', 'MIN_PAC_CNT', 'MIN_PACUNT', 'MIN_PREPUNT', 'PSDG_MTD', 'VER', 'BEGNTIME', 'ENDTIME', 'VALI_FLAG', 'VER_NAME'],
  '1305': ['MED_LIST_CODG', 'PRCUNT', 'PRCUNT_NAME', 'TRT_ITEM_DSCR', 'TRT_EXCT_CONT', 'VER', 'SERVITEM_TYPE', 'SERVITEM_NAME', 'BEGNDATE', 'ENDDATE', 'VALI_FLAG', 'VER_NAME'],
  '1306': ['MED_LIST_CODG', 'HI_GENNAME', 'SPEC', 'MCS_MATL', 'BEGNDATE', 'ENDDATE', 'PRODENTP_CODE', 'PRODENTP_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1307': ['DIAG_LIST_ID', 'CPR', 'CPR_CODE_SCP', 'CPR_NAME', 'SEC_CODE_SCP', 'SEC_NAME', 'CGY_CODE', 'CGY_NAME', 'SOR_CODE', 'SOR_NAME', 'DIAG_CODE', 'DIAG_NAME', 'USED_STD', 'NATSTD_DIAG_CODE', 'NATSTD_DIAG_NAME', 'CLNC_DIAG_CODE', 'CLNC_DIAG_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1308': ['OPRN_STD_LIST_ID', 'CPR', 'CPR_CODE_SCP', 'CPR_NAME', 'CGY_CODE', 'CGY_NAME', 'SOR_CODE', 'SOR_NAME', 'DTLS_CODE', 'DTLS_NAME', 'OPRN_OPRT_CODE', 'OPRN_OPRT_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1309': ['OPSP_DISE_CODE', 'OPSP_DISE_MAJCLS_NAME', 'OPSP_DISE_SUBD_CLSS_NAME', 'ADMDVS', 'VER', 'OPSP_DISE_NAME', 'OPSP_DISE_MAJCLS_CODE', 'VALI_FLAG', 'VER_NAME'],
  '1310': ['DISE_SETL_LIST_ID', 'BYDISE_SETL_LIST_CODE', 'BYDISE_SETL_DISE_NAME', 'QUA_OPRN_OPRT_CODE', 'QUA_OPRN_OPRT_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1311': ['DAYSRG_TRT_LIST_ID', 'DAYSRG_DISE_LIST_CODE', 'DAYSRG_DISE_NAME', 'VER', 'QUA_OPRN_OPRT_CODE', 'QUA_OPRN_OPRT_NAME', 'VALI_FLAG', 'VER_NAME'],
  '1313': ['TMOR_MPY_ID', 'TMOR_CELL_TYPE_CODE', 'TMOR_CELL_TYPE', 'MPY_TYPE_CODE', 'MPY_TYPE', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1314': ['TCM_DIAG_ID', 'CATY_CGY_CODE', 'CATY_CGY_NAME', 'SPCY_SYS_TAXA_CODE', 'SPCY_SYS_TAXA_NAME', 'DISE_TYPE_CODE', 'DISE_TYPE_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
  '1315': ['TCMSYMP_ID', 'SDS_CGY_CODE', 'SDS_CGY_NAME', 'SDS_ATTR_CODE', 'SDS_ATTR', 'SDS_TYPE_CODE', 'SDS_TYPE_NAME', 'VER', 'VALI_FLAG', 'VER_NAME'],
};

export interface GzybColumn {
  name: string;
  label: string;
}

export function catalogueColumns(code: string): GzybColumn[] {
  const cols = COLUMNS[code];
  if (!cols) throw new Error('Vui lòng chọn danh mục');
  return cols.map((name) => ({ name, label: LABELS[name] ?? name }));
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** GetVer gốc: {bbh: Header(tbname) ?? "0"} — chuỗi phiên bản. */
export function parseGzybVer(data: unknown): string {
  if (!isRecord(data)) throw new Error('máy chủ trả số phiên bản không hợp lệ.');
  const bbh = data.bbh;
  if (typeof bbh === 'string' && bbh.trim()) return bbh.trim();
  if (typeof bbh === 'number' && Number.isSafeInteger(bbh) && bbh >= 0) return String(bbh);
  throw new Error('máy chủ trả số phiên bản không hợp lệ.');
}

/**
 * GetGzybItemCode_MaxLsh gốc: Content(maxlsh) / rỗng khi lỗi;
 * HOSP.API bọc {maxlsh: int|null}. null = lấy thất bại (gốc báo
 * "Lấy số thứ tự lớn nhất của hạng mục dịch vụ thất bại"), không
 * được biến thành 0; 0 thật (bảng rỗng, ISNULL(MAX,0)) giữ nguyên.
 */
export function parseGzybMaxLsh(data: unknown): number | null {
  if (!isRecord(data) || !('maxlsh' in data))
    throw new Error('máy chủ trả số thứ tự lớn nhất không hợp lệ.');
  const v = data.maxlsh;
  if (v === null) return null;
  if (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) return v;
  throw new Error('máy chủ trả số thứ tự lớn nhất không hợp lệ.');
}

/** CatalogueData paged {rows,total,page,records} như BasePaged. */
export function parseCataloguePage(data: unknown): {
  rows: Record<string, unknown>[];
  records: number;
} {
  if (!isRecord(data) || !Array.isArray(data.rows))
    throw new Error('máy chủ trả dữ liệu danh mục không hợp lệ.');
  const rows = data.rows as unknown[];
  if (!rows.every((r) => isRecord(r)))
    throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.');
  // dot-2554 (review85 X-36): bất biến producer chung dot-2533 —
  // thiếu total/page hay total giả đều fail-closed, không hiện tổng bịa.
  if (!isConsistentPagedCounts(rows.length, data.total, data.page, data.records))
    throw new Error('máy chủ trả tổng số bản ghi không hợp lệ.');
  return { rows: rows as Record<string, unknown>[], records: data.records as number };
}
