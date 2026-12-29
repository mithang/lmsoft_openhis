import type { ReactNode } from 'react';
import styles from './thanh-toan-premium.module.css';

/**
 * dot-3320 (PREMIUM đợt 5): phạm vi trình bày riêng nhóm Thanh
 * toán — bọc nội dung dưới hero của đúng 14 màn thanh-toan để CSS
 * module khóa chặt trong nhóm này (bảng tài chính rõ cấp, pill đếm
 * gradient, panel kính, ô nhập số căn phải, mobile) mà không sửa
 * globals.css hay component dùng chung của nhóm khác. Chỉ là div
 * trình bày: không thêm landmark/aria/nút/API, giữ nguyên
 * id/testid/aria/nghiệp vụ/số liệu thật của cây bên trong.
 */
export function ThanhToanFinanceScope({ children }: { children: ReactNode }) {
  return (
    <div className={styles.scope} data-premium-scope="dot3320">
      {children}
    </div>
  );
}
