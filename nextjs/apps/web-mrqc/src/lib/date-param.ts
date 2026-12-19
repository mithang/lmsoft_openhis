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
 */
export const queryDateParam = z
  .string()
  .refine((v) => {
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
  })
  .optional();
