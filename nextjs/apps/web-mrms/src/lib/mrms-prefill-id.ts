/**
 * dot-1437: prefill Id từ dòng lưới vào ParityWriteForm (residual
 * dot-1404: nhãn field đã rõ là Id bản ghi nhưng user vẫn phải gõ tay
 * keyValue/recordId/dataId, dễ sai namespace với code/ksbm/zyh).
 *
 * Cơ chế opt-in tối thiểu: ParityGrid + ParityWriteForm là component anh
 * em trong server page, không có state chung. Lưới được gắn
 * prefillIdChannel + prefillRowKeys mới phát CustomEvent khi chọn dòng;
 * form được gắn cùng channel + prefillIdField mới nghe và điền đúng một
 * field Id đó. Trang/form không gắn prop thì hành vi giữ nguyên tuyệt
 * đối (không phát, không nghe). Chỉ điền Id — không prefill field nào
 * khác (kể cả field nhạy cảm), không tự submit, user sửa tay tiếp được.
 *
 * Mapping key lưới đã đối chiếu backend MRMS.API tại dot-1404
 * (848bf66af):
 * - Khoa lưu trữ: GetPagintionDicDeptList trả MrdicdeptEntity.Id;
 *   SubmitDicDept/DeleteData đọc keyValue = Id đó.
 * - Loại phí: GetPagintionList trả bafeeVO id1/id2/id3 (3 cấp); gốc
 *   MrFee/Index.cshtml btn_edit/btn_delete lấy keyValue = id3 nếu có,
 *   không thì id2, không thì id1 — giữ đúng thứ tự ưu tiên đó.
 * - Ký nhận: Record/PatList trả PatListVO.Id (zy_brjbxx.Id);
 *   updateRecordStu cập nhật zy_brjbxx theo recordId (danh sách Id).
 * - Trang đầu: MainRecord/GetGridList trả BasyVO.Id (mr_basy.Id);
 *   guidang đọc dataId = Id đó.
 * Không gắn prefill khi lưới trên trang không mang đúng Id của form
 * (xóa quan hệ chi tiết phí: cây loại phí + khoản thu chưa phân loại
 * không có Id quan hệ mr_dic_sfxmrel — GetPagintionItem chỉ trả
 * sfxmCode/sfxmmc/sfdlCode/py; chỉnh sửa trang đầu: GetFormJson object
 * đơn mà Id có thể từ zy_brjbxx khi chưa có mr_basy, trong khi
 * SubmitPatBasic keyValue là mr_basy Id theo MainEdit.cshtml — namespace
 * không chắc) — giữ nguyên gõ tay, xem report dot-1437.
 * dot-1532: chi tiết phí gắn prefill code (không phải Id) cho form
 * SavebyHISsfdl: cây getFeeTree id=Code của loại phí, gốc
 * MrFeeItem/Index.cshtml btn_add lấy code=treeNodeSelected.id truyền
 * Form.cshtml rồi SavebyHISsfdl gửi code đó; value của cây là GUID
 * loại phí nên không hiển thị cột value nữa.
 */
export const PARITY_PREFILL_ID_EVENT = 'mrms:parity-prefill-id';

export interface ParityPrefillIdDetail {
  channel: string;
  id: string;
  /**
   * dot-1509 opt-in: giá trị các key dòng lưới mà trang khai tường minh
   * qua prefillContextKeys (vd id3/code2 của lưới loại phí để form biết
   * bản ghi cũ cấp 3). Trang không khai thì không có context; form chỉ
   * đọc, không điền các giá trị này vào field nào.
   */
  context?: Record<string, string>;
}

/**
 * Lấy Id từ một dòng lưới theo danh sách key ưu tiên (trước thắng).
 * So khớp key không phân biệt hoa/thường vì VO MRMS trộn PascalCase
 * (Id, BAH) và thường (id1, zyh) còn cột lưới khai cả hai dạng; key
 * khớp đúng nguyên văn thắng key chỉ khớp hoa/thường. Giá trị rỗng/
 * null/không phải chuỗi-số bị bỏ qua để key ưu tiên thấp hơn còn cơ
 * hội (vd id3 null thì lấy id2); không có Id dùng được trả null để
 * caller không phát event và không xóa giá trị user đã gõ tay.
 */
export function prefillIdFromRow(
  row: Record<string, unknown>,
  rowKeys: readonly string[],
): string | null {
  for (const wanted of rowKeys) {
    const keys = Object.keys(row);
    const exact = keys.find((k) => k === wanted);
    const ci = keys.find((k) => k.toLowerCase() === wanted.toLowerCase());
    for (const key of [exact, ci]) {
      if (key === undefined) continue;
      const v = row[key];
      if (typeof v === 'string' && v.trim() !== '') return v.trim();
      if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    }
  }
  return null;
}

/**
 * Kiểm tra detail của event trước khi form áp dụng: đúng channel của
 * form và Id là chuỗi không rỗng. Detail lạ/sai channel trả null —
 * form không đổi giá trị.
 */
export function prefillIdForChannel(
  detail: unknown,
  channel: string,
): string | null {
  if (!detail || typeof detail !== 'object') return null;
  const d = detail as Partial<ParityPrefillIdDetail>;
  if (d.channel !== channel) return null;
  if (typeof d.id !== 'string' || d.id.trim() === '') return null;
  return d.id.trim();
}

/**
 * dot-1509: lấy context opt-in từ dòng lưới theo đúng các key trang
 * khai (prefillContextKeys), dùng lại luật chọn giá trị của
 * prefillIdFromRow (chuỗi/số không trống, khớp hoa/thường). Key không
 * có giá trị dùng được bị bỏ; không khai key nào trả undefined để
 * detail giữ nguyên dạng cũ. Không tự thêm key nào ngoài danh sách.
 */
export function prefillContextFromRow(
  row: Record<string, unknown>,
  contextKeys: readonly string[] | undefined,
): Record<string, string> | undefined {
  if (!contextKeys?.length) return undefined;
  const context: Record<string, string> = {};
  for (const key of contextKeys) {
    const v = prefillIdFromRow(row, [key]);
    if (v) context[key] = v;
  }
  return Object.keys(context).length ? context : undefined;
}
