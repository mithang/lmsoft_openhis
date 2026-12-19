import { z } from 'zod';

/**
 * dot-1659: param ngày ksrq/jsrq của BFF GET (benh-nhan-trung-tam,
 * patients, can-lam-sang, don-xin, thong-bao/da-gui) trước đây là
 * z.string() tự do — chuỗi lạ ('abc', '2024-13-40', '2024-02-30') đi
 * thẳng lên gốc thành lỗi binding 502 khó hiểu, còn '' lặng lẽ rơi về
 * khoảng ngày mặc định như đã lọc theo ngày người gọi chọn. Client thật
 * chỉ gửi 'yyyy-MM-dd' (ô type=date, ManageBrowse/PatientSearch bỏ param
 * rỗng) hoặc không gửi; dạng 'yyyy-MM-dd HH:mm:ss' giữ như toDateTime
 * các route vẫn passthrough. Nay chỉ nhận ngày/giờ có thật trên lịch,
 * giá trị hợp lệ/mặc định khi vắng param giữ nguyên.
 * dot-1668: tách predicate dùng chung cho body POST bắt buộc ngày
 * (qxclsj/zkrq tin QC — DateTime gốc MsgSendVo); queryDateParam giữ
 * nguyên hành vi optional của dot-1659.
 */
export function isRealDateParam(v: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const dateOk =
    d.getUTCFullYear() === Number(m[1]) &&
    d.getUTCMonth() === Number(m[2]) - 1 &&
    d.getUTCDate() === Number(m[3]);
  const timeOk =
    m[4] === undefined || (Number(m[4]) < 24 && Number(m[5]) < 60 && Number(m[6]) < 60);
  return dateOk && timeOk;
}

/** Ngày/giờ bắt buộc trong body POST (dot-1668: qxclsj/zkrq tin QC). */
export const bodyDateParam = z.string().refine(isRealDateParam);

export const queryDateParam = bodyDateParam.optional();

/**
 * dot-1676: khoảng ngày hiệu lực (sau toDateTime/mặc định từng route,
 * dạng cố định 'yyyy-MM-dd HH:mm:ss' nên so sánh chuỗi = so sánh thời
 * gian) mà Từ ngày > Đến ngày trước đây đi thẳng lên gốc trả rỗng khó
 * hiểu như không có dữ liệu; client ô type=date không chặn chéo.
 * Nay các route ksrq/jsrq chặn 400, khoảng hợp lệ giữ nguyên.
 */
export function isInvertedDateRange(ksrq: string, jsrq: string): boolean {
  return ksrq > jsrq;
}
