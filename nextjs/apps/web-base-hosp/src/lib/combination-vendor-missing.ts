/**
 * dot-3075 (pilot vòng 37/38, slice 2): bảng/view vendor của lưới
 * đối chiếu BHYT vắng trên demo DB — GetMldzxxList join xt_mldz,
 * 3 lưới BHYT đọc vw_gb_ypxx/G_yb_wm_tcmpat_info_b,
 * vw_gb_clxx/G_yb_mcs_info_b, vw_gb_sfxm/G_yb_ylfuxm_new_list_b
 * (SysMedicineDmnService, dataSource 1/2). SqlException 208 bị
 * ApiControllerBase sanitize thành lỗi kết nối DB chung + BFF 502
 * đỏ như hạ tầng hỏng.
 *
 * Quyết định senior tự approve: không bịa DDL/seed ZZFAKE vào
 * bảng vendor tự dựng (schema thật chưa có; dữ liệu giả trong
 * bảng thật sẽ trình như danh mục BHYT thật). HOSP.API bắt đúng
 * 208 (tiền lệ dot-2413) thành Fail sub_code VENDOR_TABLE_MISSING
 * nêu tên bảng; helper này chỉ map đúng 4 action đọc + đúng
 * sub_code/code 40004 + đúng bảng của action thành trạng thái
 * rỗng kèm ghi chú tiếng Việt có dấu. Lỗi DB khác, action khác,
 * bảng lạ giữ nguyên đường 502 — không nuốt lỗi, không giả dữ
 * liệu thật. Catalog vẫn mở mẫu ZZFAKE gắn nhãn giả (dot-2780)
 * qua notice; production nạp DDL/danh mục vendor thật thì lưới
 * thật tự có dữ liệu, nhánh này không còn kích hoạt.
 *
 * dot-3091 (pilot vòng 91): audit lại 7 action đọc Combination —
 * vòng 91 FAIL đúng 4 action trên (số cũ trước retest; retest
 * live vòng 37/38 cùng payload đã PASS rỗng + ghi chú), 3 lưới
 * hệ thống GetYpxxList/GetClxxList/GetXmxxList chỉ đọc
 * xt_yp/xt_ypsx/xt_sfxm nên không degrade, lỗi ở đó giữ 502.
 * Khóa hồi quy ma trận vòng 91: tests/unit/dot3091-*.test.ts;
 * còn chờ web-checker retest live vòng 91 sau merge/deploy.
 */

export const COMBINATION_VENDOR_MISSING_SUB_CODE = 'VENDOR_TABLE_MISSING';

interface VendorMissingSpec {
  tables: string[];
  emptyData: () => unknown;
  notice: (table: string) => string;
}

const SPECS: Record<string, VendorMissingSpec> = {
  Combination_GetMldzxxList: {
    tables: ['xt_mldz'],
    emptyData: () => ({ rows: [], total: 0, records: 0, page: 1 }),
    notice: (table) =>
      `Bảng đối chiếu danh mục BHYT (${table}) chưa có trong cơ sở dữ liệu của môi trường này nên lưới thật đang rỗng. Cần cài đặt/nạp bảng vendor rồi thử lại; đây không phải dữ liệu BHYT thật.`,
  },
  Combination_GetYpypxxList: {
    tables: ['vw_gb_ypxx', 'G_yb_wm_tcmpat_info_b'],
    emptyData: () => [],
    notice: (table) =>
      `Danh mục thuốc BHYT (${table}) chưa có trong cơ sở dữ liệu của môi trường này nên lưới BHYT đang rỗng. Cần cài đặt/nạp bảng vendor rồi thử lại; đây không phải dữ liệu BHYT thật.`,
  },
  Combination_GetYbclxxList: {
    tables: ['vw_gb_clxx', 'G_yb_mcs_info_b'],
    emptyData: () => [],
    notice: (table) =>
      `Danh mục vật tư BHYT (${table}) chưa có trong cơ sở dữ liệu của môi trường này nên lưới BHYT đang rỗng. Cần cài đặt/nạp bảng vendor rồi thử lại; đây không phải dữ liệu BHYT thật.`,
  },
  Combination_GetYbxmxxList: {
    tables: ['vw_gb_sfxm', 'G_yb_ylfuxm_new_list_b'],
    emptyData: () => [],
    notice: (table) =>
      `Danh mục hạng mục BHYT (${table}) chưa có trong cơ sở dữ liệu của môi trường này nên lưới BHYT đang rỗng. Cần cài đặt/nạp bảng vendor rồi thử lại; đây không phải dữ liệu BHYT thật.`,
  },
};

export interface CombinationVendorMissingEmpty {
  kind: typeof COMBINATION_VENDOR_MISSING_SUB_CODE;
  notice: string;
  data: unknown;
}

/**
 * Nhận diện cấu trúc (không import BaseApiError để tránh vòng
 * phụ thuộc): chỉ Error có code 40004 + subCode đúng + message
 * nêu đúng bảng của action mới thành rỗng + ghi chú.
 */
export function combinationVendorMissingEmpty(
  action: string,
  error: unknown,
): CombinationVendorMissingEmpty | null {
  if (!Object.hasOwn(SPECS, action)) return null;
  if (!(error instanceof Error)) return null;
  const shaped = error as Error & { code?: unknown; subCode?: unknown };
  if (shaped.code !== 40004) return null;
  if (shaped.subCode !== COMBINATION_VENDOR_MISSING_SUB_CODE) return null;
  const spec = SPECS[action];
  const message = error.message ?? '';
  const table = spec.tables.find((t) =>
    message.toLowerCase().includes(t.toLowerCase()),
  );
  if (!table) return null;
  return {
    kind: COMBINATION_VENDOR_MISSING_SUB_CODE,
    notice: spec.notice(table),
    data: spec.emptyData(),
  };
}
