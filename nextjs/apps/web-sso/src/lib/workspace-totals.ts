/**
 * Cột thống kê bàn làm việc theo vai trò (dot-1333, Dot A sso-headers-scan).
 *
 * Nguồn nhãn/thứ tự: HIS.SSO/Views/Home/WorkSpace.cshtml DutyTabInit()
 * (tollman/Doctor/Nurse). VO HomeDataTotalVo : ystjVo : hstjVo có 14 field
 * và BaseAPI trả cả field null của vai trò khác, nên KHÔNG dựng cột từ
 * Object.keys(row) — chỉ hiện đúng tập cột của vai trò đã tải như bản gốc.
 * `cflx` không có cột gốc, không summary VO, SQL 3 vai trò không select
 * (luôn null ở endpoint này) nên ẩn, không bịa nhãn.
 * Không dùng fieldLabel() dùng chung: ở đây `brxz` chứa tên loại bệnh nhân
 * (brxzmc) + dòng Tổng cộng, nhãn gốc "loại bệnh nhân", không phải
 * "Mã tính chất" của map chung.
 */
export interface TotalColumn {
  key: string;
  header: string;
}

const BRXZ: TotalColumn = { key: 'brxz', header: 'Loại bệnh nhân' };

export const TOTAL_COLUMNS: Record<string, TotalColumn[]> = {
  tollman: [
    BRXZ,
    { key: 'ghrc', header: 'Số lượng đăng ký khám' },
    { key: 'thrc', header: 'Số lượng hủy đăng ký khám' },
    { key: 'jsje', header: 'Số tiền thanh toán' },
    { key: 'tfje', header: 'Số tiền hoàn trả' },
  ],
  Doctor: [
    BRXZ,
    { key: 'jzrc', header: 'Số lượng người khám' },
    { key: 'kfje', header: 'Số tiền kê đơn' },
    { key: 'jsje', header: 'Số tiền thanh toán' },
  ],
  Nurse: [
    BRXZ,
    { key: 'yrqrc', header: 'Vào khu hôm nay' },
    { key: 'wrqrc', header: 'Chờ vào khu hôm nay' },
    { key: 'jrcqrc', header: 'Ra khỏi khu hôm nay' },
    { key: 'jrwcqrc', header: 'Lượt người đang nằm viện' },
    { key: 'zcw', header: 'Tổng số giường' },
    { key: 'sycw', header: 'Số giường trống còn lại' },
  ],
};

/** Cột cho vai trò tại thời điểm tải; vai trò lạ -> không cột (không lộ field thô). */
export function totalColumnsForDuty(duty: string | null | undefined): TotalColumn[] {
  if (!duty) return [];
  return TOTAL_COLUMNS[duty] ?? [];
}
