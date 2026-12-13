/**
 * Fixture dot-77 — 3 dòng NCC thật từ probe-gate
 * (apps/web-base-hosp/tmp-dot77-probe/probe-rows.json, probe B2:
 * HOSP.API 5333 `MedicineSupplier/Query`, không keyword, code 10000).
 * Đối chiếu DB read-only: xt_ypgys 3 dòng, đều zt=1, OrganizeId demo
 * 6d5752a7-234a-403e-aa1c-df8b45d3469f. Tên NCC là giá trị gốc (chưa dịch).
 */
export const SUPPLIER_ROWS_RAW = [
  { gysId: 3526, gysCode: '00000030', gysmc: '测试供应商', py: 'XX' },
  { gysId: 3527, gysCode: '00000032', gysmc: '新致开源医药有限责任公司', py: 'skyy' },
  { gysId: 3528, gysCode: '00000033', gysmc: '新致开源医药有限公司', py: 'txyy' },
] as const;

export const SUPPLIER_ROWS = SUPPLIER_ROWS_RAW.map((r) => ({ ...r }));
