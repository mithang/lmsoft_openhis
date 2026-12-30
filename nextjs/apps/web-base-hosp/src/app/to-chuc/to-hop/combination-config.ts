/**
 * dot-2391 (verify387-combination): cấu hình 4 tab đối mã BHYT đúng 4 view
 * gốc CombinationController (Index/materialIndex/projectIndex/
 * CatalogComparison) — chỉ đọc. Action/param đối chiếu controller +
 * SysMedicineDmnService gốc:
 * - Lưới hệ thống nhận {keyword, type, page, rows}; type thuốc/vật tư/
 *   hạng mục là qb/yd/wd (tất cả/đã đối mã/chưa đối mã), riêng đối chiếu
 *   danh mục là 101/102/201/301 — thiếu/sai type thì service dựng SQL
 *   rỗng nên builder luôn ép về mặc định gốc thay vì gửi type lạ.
 * - Lưới BHYT nhận {gjybdm, pzwh, ypmc, py, dataSource}; dataSource
 *   1=chế độ xem hệ thống, 2=thư mục tải BHYT (thiếu -> SQL rỗng như
 *   trên). Param ypmc thực chất lọc doanh nghiệp sản xuất (scqy/hcqy)
 *   như view gốc truyền txt_scqy; py service gốc bỏ qua (code comment)
 *   nhưng vẫn gửi py:'' đúng payload gốc. Hạng mục BHYT service chỉ
 *   lọc gjybdm — không hiện ô pzwh/ypmc giả cho tab hạng mục.
 * - CatalogComparison gốc: nút tìm BHYT/đối mã bị comment, chỉ lưới
 *   đối chiếu danh mục còn sống; Tải lên/Thu hồi gọi dịch vụ BHYT
 *   ngoài và lưu đối chiếu BHYT đều giữ chặn (không dựng nút giả).
 */

export interface CombinationColumn {
  name: string;
  label: string;
}

export type CombinationTabId = 'thuoc' | 'vat-tu' | 'hang-muc' | 'danh-muc';
export type CombinationYbFilter = 'gjybdm' | 'pzwh' | 'ypmc';

export interface CombinationTab {
  id: CombinationTabId;
  label: string;
  systemTitle: string;
  systemAction: string;
  systemColumns: CombinationColumn[];
  keywordHint: string;
  typeOptions: { value: string; label: string }[];
  defaultType: string;
  /** Trường tên của dòng hệ thống, dùng khi dòng chưa có mã BHYT quốc gia. */
  rowNameField: string;
  /** Index gốc coi gjybdm '0' là chưa đối mã; vật tư/hạng mục chỉ xét rỗng. */
  zeroIsEmpty: boolean;
  /** rowNum gốc: Index 10, CatalogComparison 16; material/project
   * không khai rowNum nên mặc định jqGrid 20 (dot-2477). */
  pageSize: number;
  /** btn_search gốc xóa lọc/lưới BHYT: Index/material xóa cả
   * gjybdm/pzwh/scqy ('all'), project chỉ gjybdm; CatalogComparison
   * phần xóa bị comment nên không khai (dot-2477). */
  clearYbOnSystemSearch?: 'all' | 'gjybdm';
  ybTitle?: string;
  ybAction?: string;
  ybColumns?: CombinationColumn[];
  ybFilters?: CombinationYbFilter[];
  gjybdmHint?: string;
  pzwhLabel?: string;
  ypmcLabel?: string;
  note?: string;
}

const MATCH_TYPE_OPTIONS = [
  { value: 'qb', label: 'Tất cả' },
  { value: 'yd', label: 'Đã đối mã' },
  { value: 'wd', label: 'Chưa đối mã' },
];

const YP_YB_COLUMNS: CombinationColumn[] = [
  { name: 'ypdm', label: 'Mã BHYT quốc gia' },
  { name: 'zcmc', label: 'Tên BHYT' },
  { name: 'ybypmc', label: 'Tên thuốc BHYT' },
  { name: 'sjgg', label: 'Quy cách' },
  { name: 'pzwh', label: 'Số đăng ký' },
  { name: 'sjjx', label: 'Dạng bào chế' },
  { name: 'scqy', label: 'Doanh nghiệp sản xuất' },
  { name: 'jyl', label: 'Loại A/B' },
  { name: 'spmc', label: 'Tên thương mại' },
  { name: 'ypqy', label: 'Doanh nghiệp dược' },
  { name: 'ybjx', label: 'Dạng bào chế BHYT' },
  { name: 'bz', label: 'Ghi chú' },
  { name: 'sjly', label: 'Nguồn dữ liệu' },
  { name: 'bzcz', label: 'Chất liệu bao bì' },
  { name: 'zxbzsl', label: 'Số lượng đóng gói nhỏ nhất' },
  { name: 'zxzjdw', label: 'Đơn vị bào chế nhỏ nhất' },
  { name: 'zxbzdw', label: 'Đơn vị đóng gói nhỏ nhất' },
  { name: 'bh', label: 'Số hiệu' },
];

export const COMBINATION_TABS: CombinationTab[] = [
  {
    id: 'thuoc',
    label: 'Đối mã thuốc',
    systemTitle: 'Thuốc hệ thống',
    systemAction: 'Combination_GetYpxxList',
    systemColumns: [
      { name: 'ypmc', label: 'Tên thuốc' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia' },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia' },
      { name: 'ypgg', label: 'Quy cách thuốc' },
      { name: 'pzwh', label: 'Số đăng ký' },
      { name: 'jxmc', label: 'Dạng bào chế' },
      { name: 'ycmc', label: 'Nhà sản xuất' },
      { name: 'zfxz', label: 'Tính chất tự trả' },
      { name: 'ybdm', label: 'Mã BHYT' },
      { name: 'py', label: 'Mã đầu chữ của thuốc' },
      { name: 'ypCode', label: 'Mã thuốc' },
    ],
    keywordHint: 'Tên thuốc',
    typeOptions: MATCH_TYPE_OPTIONS,
    defaultType: 'qb',
    rowNameField: 'ypmc',
    zeroIsEmpty: true,
    pageSize: 10,
    clearYbOnSystemSearch: 'all',
    ybTitle: 'Thuốc BHYT',
    ybAction: 'Combination_GetYpypxxList',
    ybColumns: YP_YB_COLUMNS,
    ybFilters: ['gjybdm', 'pzwh', 'ypmc'],
    gjybdmHint: 'Tên thuốc BHYT',
    pzwhLabel: 'Số phê duyệt BHYT',
    ypmcLabel: 'Doanh nghiệp sản xuất BHYT',
  },
  {
    id: 'vat-tu',
    label: 'Đối mã vật tư',
    systemTitle: 'Vật tư hệ thống',
    systemAction: 'Combination_GetClxxList',
    // materialIndex.cshtml colModel ghi sfxmId/sfxmcode/gg (copy từ hạng
    // mục) nhưng service trả SysMedicineVO: cột theo VO thật ypCode/ypgg/
    // ypzsm, không hiện cột rỗng giả.
    systemColumns: [
      { name: 'ypmc', label: 'Tên vật tư' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia' },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia' },
      { name: 'ypgg', label: 'Quy cách' },
      { name: 'ypzsm', label: 'Số đăng ký' },
      // dot-2585 review96 A368: jxmc có trong SysMedicineVO, vi tri
      // colModel materialIndex gốc (sau ypzsm, trước ycmc).
      { name: 'jxmc', label: 'Dạng bào chế' },
      { name: 'ycmc', label: 'Nhà sản xuất' },
      { name: 'zfxz', label: 'Tính chất tự trả' },
      { name: 'ybdm', label: 'Mã BHYT' },
      { name: 'py', label: 'Mã đầu chữ' },
      { name: 'ypCode', label: 'Mã vật tư' },
    ],
    keywordHint: 'Tên vật tư',
    typeOptions: MATCH_TYPE_OPTIONS,
    defaultType: 'qb',
    rowNameField: 'ypmc',
    zeroIsEmpty: false,
    pageSize: 20,
    clearYbOnSystemSearch: 'all',
    ybTitle: 'Vật tư BHYT',
    ybAction: 'Combination_GetYbclxxList',
    ybColumns: [
      { name: 'hcdm', label: 'Mã vật tư quốc gia' },
      { name: 'djcpmc', label: 'Tên vật tư BHYT' },
      { name: 'ggxhs', label: 'Số quy cách mẫu' },
      { name: 'hcqy', label: 'Doanh nghiệp vật tư' },
      { name: 'zcbah', label: 'Số đăng ký lưu hành' },
      { name: 'zcbar', label: 'Người đăng ký' },
      { name: 'ybxz', label: 'Tính chất BHYT' },
      { name: 'ybtym', label: 'Tên chung BHYT' },
      { name: 'cz', label: 'Chất liệu' },
      { name: 'tz', label: 'Đặc điểm' },
      { name: 'pym', label: 'Mã đầu chữ' },
      { name: 'yjfl', label: 'Phân loại cấp 1' },
      { name: 'ejfl', label: 'Phân loại cấp 2' },
      { name: 'sjfl', label: 'Phân loại cấp 3' },
    ],
    ybFilters: ['gjybdm', 'pzwh', 'ypmc'],
    gjybdmHint: 'Tên vật tư BHYT',
    pzwhLabel: 'Số đăng ký BHYT',
    ypmcLabel: 'Doanh nghiệp vật tư BHYT',
  },
  {
    id: 'hang-muc',
    label: 'Đối mã hạng mục',
    systemTitle: 'Hạng mục hệ thống',
    systemAction: 'Combination_GetXmxxList',
    systemColumns: [
      { name: 'sfxmmc', label: 'Tên hạng mục' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia' },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia' },
      { name: 'gg', label: 'Quy cách' },
      // dot-2585 review96 A368: pzwh+sccj có trong
      // SysChargeItemEntity, vi tri colModel projectIndex gốc
      // (sau gg, trước zfxz; jxmc VO không có nên không thêm).
      { name: 'pzwh', label: 'Số đăng ký' },
      { name: 'sccj', label: 'Nhà sản xuất' },
      { name: 'zfxz', label: 'Tính chất tự trả' },
      { name: 'ybdm', label: 'Mã BHYT' },
      { name: 'py', label: 'Mã đầu chữ' },
      { name: 'sfxmCode', label: 'Mã hạng mục' },
    ],
    keywordHint: 'Tên hạng mục',
    typeOptions: MATCH_TYPE_OPTIONS,
    defaultType: 'qb',
    rowNameField: 'sfxmmc',
    zeroIsEmpty: false,
    pageSize: 20,
    clearYbOnSystemSearch: 'gjybdm',
    ybTitle: 'Hạng mục BHYT',
    ybAction: 'Combination_GetYbxmxxList',
    ybColumns: [
      { name: 'jscsbm', label: 'Mã truyền quyết toán' },
      { name: 'gjxmdm', label: 'Mã hạng mục quốc gia' },
      { name: 'gjxmmc', label: 'Tên hạng mục quốc gia' },
      { name: 'bm', label: 'Mã' },
      { name: 'xmmc', label: 'Tên hạng mục' },
      { name: 'ybxz', label: 'Tính chất BHYT' },
      { name: 'xmnh', label: 'Nội hàm hạng mục' },
      { name: 'cwnr', label: 'Nội dung loại trừ' },
      { name: 'jjdw', label: 'Đơn vị tính giá' },
      { name: 'sm', label: 'Mô tả' },
      { name: 'pym', label: 'Mã đầu chữ' },
    ],
    // Service hạng mục BHYT chỉ lọc gjybdm; ô số đăng ký/doanh nghiệp
    // của projectIndex gốc gửi đi nhưng bị bỏ qua nên không dựng lại.
    ybFilters: ['gjybdm'],
    gjybdmHint: 'Tên hạng mục BHYT',
  },
  {
    id: 'danh-muc',
    label: 'Đối chiếu danh mục',
    systemTitle: 'Danh mục đối chiếu',
    systemAction: 'Combination_GetMldzxxList',
    systemColumns: [
      { name: 'name', label: 'Tên' },
      { name: 'code', label: 'Mã' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia' },
      { name: 'gg', label: 'Quy cách thuốc' },
      { name: 'isdz', label: 'Đã đối chiếu chưa' },
    ],
    keywordHint: 'Tên',
    typeOptions: [
      { value: '101', label: 'Thuốc Tây y và thuốc thành phẩm Đông y' },
      { value: '102', label: 'Thuốc thang Đông y' },
      { value: '201', label: 'Hạng mục dịch vụ' },
      { value: '301', label: 'Vật tư y tế' },
    ],
    defaultType: '101',
    rowNameField: 'name',
    zeroIsEmpty: true,
    pageSize: 16,
    note: 'Chỉ đọc trạng thái đối chiếu. Tải lên/Thu hồi đối chiếu gọi dịch vụ YiBao ngoài hệ thống và lưu đối chiếu BHYT đều chưa mở ở cổng mới (production thay cổng giám định BHYT BHXH). Khi lưới thật lỗi tải, catalog mẫu ZZFAKE hiện rõ nhãn giả để kiểm chứng flow — không phải danh mục BHYT thật, chờ vendor/production.',
  },
];

export function combinationSystemParams(
  tab: CombinationTab,
  input: { keyword: string; type: string; page: number; rows: number },
): Record<string, string> {
  const type = tab.typeOptions.some((o) => o.value === input.type)
    ? input.type
    : tab.defaultType;
  const params: Record<string, string> = {
    type,
    page: String(Math.max(1, Math.trunc(input.page) || 1)),
    rows: String(Math.max(1, Math.trunc(input.rows) || 20)),
  };
  const keyword = input.keyword.trim();
  if (keyword) params.keyword = keyword;
  // Thứ tự khóa ổn định cho test/đọc log: type, keyword, page, rows.
  return {
    type: params.type,
    ...(params.keyword ? { keyword: params.keyword } : {}),
    page: params.page,
    rows: params.rows,
  };
}

export function combinationYbParams(
  tab: CombinationTab,
  input: { gjybdm: string; pzwh: string; ypmc: string; dataSource: string },
): Record<string, string> {
  const filters = tab.ybFilters ?? [];
  const params: Record<string, string> = {};
  for (const f of filters) {
    const v = input[f].trim();
    if (v) params[f] = v;
  }
  params.py = '';
  params.dataSource = input.dataSource === '2' ? '2' : '1';
  return params;
}

function scalarText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** btn_selectrow gốc: dòng đã có mã BHYT quốc gia thì tra theo mã,
 * chưa có (rỗng, riêng thuốc cả '0') thì tra theo tên hệ thống. */
export function combinationYbKeywordFromRow(
  tab: CombinationTab,
  row: Record<string, unknown>,
): string {
  const gjybdm = scalarText(row.gjybdm);
  if (gjybdm && !(tab.zeroIsEmpty && gjybdm === '0')) return gjybdm;
  return scalarText(row[tab.rowNameField]);
}

/** Formatter zfxz gốc (Index/materialIndex/projectIndex): switch
 * EnumZiFuXingZhi ZF=1/Jia=4/Yi=5/Bing=6, default "" — KB=0,
 * FLZF=2, JueDuiZiLi=3 không có nhãn ở view gốc nên hiện '—'
 * theo quy ước ô rỗng Next, không hiện số thô (dot-2477). */
export function combinationZfxzLabel(v: unknown): string {
  switch (scalarText(v)) {
    case '1':
      return 'Tự trả';
    case '4':
      return 'Loại A';
    case '5':
      return 'Loại B';
    case '6':
      return 'Loại C';
    default:
      return '—';
  }
}
