/**
 * dot-1320 (dot B của dot-1314) — dựng payload SaveInventory đúng contract
 * gốc InventoryAction.cshtml `newtouch_event_f8` (F8 Lưu):
 *
 * - So deptSjsl/minSjsl đã sửa với bản nạp (ObjArr_Load / ObjArr_LoadNoPc),
 *   chỉ gửi dòng thay đổi.
 * - Theo lô (noPc='0'): `{ pdmxId, sjsl }` với sjsl TUYỆT ĐỐI quy đổi đơn vị
 *   nhỏ nhất `CalculationMinUnitNum(dept, min, zhyz) = dept*zhyz + min`.
 * - Không theo lô (noPc='1', mặc định gốc): `{ productId, sjsl }` với sjsl là
 *   DELTA so với bản nạp `CalculationMinUnitNum(dept-deptNạp, min-minNạp, zhyz)`
 *   (backend SaveInventoryDetailNoPc cộng delta vào từng lô).
 * - Gửi `{ resultObjArr: JSON.stringify(...), pdId, noPc }` — resultObjArr là
 *   chuỗi JSON như form gốc (SaveInventoryRequest.resultObjArr JToken nhận cả
 *   chuỗi lẫn mảng; giữ chuỗi cho đúng gốc).
 *
 * Khác gốc có chủ đích (chặt hơn, không đổi payload hợp lệ): gốc chỉ chặn khi
 * CẢ HAI ô rỗng/âm/NaN nên một ô âm/rỗng lọt qua thành sjsl NaN; ở đây mỗi ô
 * của dòng đã sửa phải là số nguyên >= 0, zhyz phải > 0 và khóa dòng
 * (pdmxId/productId) phải có — thiếu thì báo lỗi rõ thay vì gửi dữ liệu hỏng.
 * Diff so theo GIÁ TRỊ SỐ (gốc so chuỗi jqGrid nên "05" vs "5" cũng tính là
 * sửa và gửi delta 0 — vô hại nhưng nhiễu).
 */

import { identityText } from './identity-text';

export interface KiemKeLoadedRow {
  pdmxId?: unknown;
  productId?: unknown;
  wzmc?: unknown;
  zhyz?: unknown;
  deptSjsl?: unknown;
  minSjsl?: unknown;
}

export interface KiemKeEdit {
  deptSjsl: string;
  minSjsl: string;
}

export type SaveInventoryPayloadResult =
  | {
      ok: true;
      /** Số dòng thay đổi được gửi. */
      changed: number;
      payload: { resultObjArr: string; pdId: number; noPc: '0' | '1' };
    }
  | { ok: false; error: string };

/** CalculationMinUnitNum gốc: parseInt(dept)*parseInt(zhyz) + parseInt(min). */
export function calculationMinUnitNum(deptNum: number, minNum: number, zhyz: number): number {
  return Math.trunc(deptNum) * Math.trunc(zhyz) + Math.trunc(minNum);
}

function parseNonNegativeInt(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) ? value : null;
}

function loadedInt(value: unknown): number {
  // dot-2060: qua identityText trước Number — bool true/mảng [5]
  // không thành baseline/zhyz 1/5 giả; rác/trắng/Infinity -> 0
  // (zhyz 0 bị chặn thiếu hệ số, dept/min rác baseline 0).
  // dot-2091: Number() trần còn nhận "0x10"->16/"1e2"->100/"+5"/"5.9"
  // (trunc) thành baseline/zhyz giả rồi sjsl ghi sai — chỉ nguyên
  // thập phân thuần (âm giữ để caller chặn zhyz<=0 như cũ), còn
  // lại 0. Số JSON nguyên 5 -> identityText "5" giữ nguyên.
  const text = identityText(value);
  if (!/^-?\d+$/.test(text)) return 0;
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : 0;
}

/**
 * Khóa dòng ổn định cho state sửa: theo lô dùng pdmxId, không lô dùng
 * productId (đúng khóa Save gốc); thiếu khóa thì theo vị trí để vẫn sửa được
 * trên UI, nhưng build payload sẽ báo lỗi nếu dòng đó thay đổi.
 */
export function kiemKeRowKey(row: KiemKeLoadedRow, index: number, theoLo: boolean): string {
  // dot-2060: khóa qua identityText — object/bool/mảng/Infinity/
  // trắng lùi row-<index> thay vì '[object Object]'/'true' trùng
  // khóa mọi dòng rác (sửa dòng này đè edit dòng kia).
  const id = identityText(theoLo ? row.pdmxId : row.productId);
  return id === '' ? `row-${index}` : id;
}

/**
 * dot-2103: dòng đã sửa thật theo ĐÚNG luật buildSaveInventoryPayload
 * (parseNonNegativeInt + loadedInt) cho changedCount/confirm bỏ sửa
 * ở KiemKeClient. Client cũ so Number() trần: gõ '0x10' khi bản nạp
 * 16 bị coi chưa sửa (bỏ trang không cảnh báo, bấm lưu lại báo lỗi
 * định dạng), bản nạp '0x10' (loadedInt=0 khi lưu) so với gõ '16'
 * cũng coi chưa sửa trong khi lưu gửi delta thật. Ô sai định dạng
 * luôn tính đã sửa để không bị bỏ lặng lẽ.
 */
export function isKiemKeEditChanged(row: KiemKeLoadedRow, edit: KiemKeEdit): boolean {
  const dept = parseNonNegativeInt(edit.deptSjsl);
  const min = parseNonNegativeInt(edit.minSjsl);
  if (dept === null || min === null) return true;
  return dept !== loadedInt(row.deptSjsl) || min !== loadedInt(row.minSjsl);
}

export function buildSaveInventoryPayload(args: {
  rows: KiemKeLoadedRow[];
  edits: Record<string, KiemKeEdit>;
  theoLo: boolean;
  pdId: string;
}): SaveInventoryPayloadResult {
  // dot-2091: pdId backend long (SaveInventoryRequest.pdId) —
  // Number() trần nhận "0x10"->16/"1e2"->100/"5.5"/"+5" ghi nhầm
  // đợt kiểm kê; qua parseNonNegativeInt sẵn có (nguyên thập phân
  // thuần + safe-integer), dạng hỏng chặn như chưa chọn đợt.
  const pdId = parseNonNegativeInt(args.pdId);
  if (pdId === null || pdId <= 0) {
    return { ok: false, error: 'Chưa chọn đợt kiểm kê để lưu.' };
  }

  const resultObjArr: Record<string, unknown>[] = [];

  for (let i = 0; i < args.rows.length; i += 1) {
    const row = args.rows[i];
    const edit = args.edits[kiemKeRowKey(row, i, args.theoLo)];
    if (!edit) continue;

    const loadedDept = loadedInt(row.deptSjsl);
    const loadedMin = loadedInt(row.minSjsl);
    const dept = parseNonNegativeInt(edit.deptSjsl);
    const min = parseNonNegativeInt(edit.minSjsl);
    const name = typeof row.wzmc === 'string' && row.wzmc ? row.wzmc : `dòng ${i + 1}`;

    // Ô không đổi giá trị số (kể cả gõ lại "05") thì không phải dòng sửa —
    // nhưng ô rỗng/sai định dạng luôn phải báo, không được lặng lẽ bỏ qua.
    if (dept !== null && min !== null && dept === loadedDept && min === loadedMin) continue;
    if (dept === null || min === null) {
      return {
        ok: false,
        error: `Hạng mục (${name}) số lượng thực tế phải là số tự nhiên, vui lòng xác nhận.`,
      };
    }

    const zhyz = loadedInt(row.zhyz);
    if (zhyz <= 0) {
      return { ok: false, error: `Hạng mục (${name}) thiếu hệ số quy đổi nên không lưu được.` };
    }

    if (args.theoLo) {
      // dot-2060 bool/mảng + dot-2091 hex/scientific/thập phân:
      // pdmxId backend long? — chỉ nguyên thập phân thuần mới ghi lô.
      const pdmxId = parseNonNegativeInt(identityText(row.pdmxId));
      if (pdmxId === null || pdmxId <= 0) {
        return { ok: false, error: `Hạng mục (${name}) thiếu pdmxId nên không lưu theo lô được.` };
      }
      resultObjArr.push({
        pdmxId,
        sjsl: calculationMinUnitNum(dept, min, zhyz),
      });
    } else {
      const productId = identityText(row.productId); // dot-2060: productId rác -> '' bị chặn dưới, không gửi '[object Object]'/'true'
      if (!productId) {
        return { ok: false, error: `Hạng mục (${name}) thiếu mã vật tư nên không lưu được.` };
      }
      resultObjArr.push({
        productId,
        sjsl: calculationMinUnitNum(dept - loadedDept, min - loadedMin, zhyz),
      });
    }
  }

  if (resultObjArr.length === 0) {
    return { ok: false, error: 'Không có dữ liệu cần lưu' };
  }

  return {
    ok: true,
    changed: resultObjArr.length,
    payload: {
      resultObjArr: JSON.stringify(resultObjArr),
      pdId: Math.trunc(pdId),
      noPc: args.theoLo ? '0' : '1',
    },
  };
}
