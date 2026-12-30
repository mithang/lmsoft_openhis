import type { ReactNode } from 'react';
import styles from './thanh-toan-premium.module.css';

/**
 * Mẫu 3 (S5): phạm vi trình bày trắng nghiêm túc, một màu xanh
 * biển đậm #073B5C, trải hết chiều ngang cho các màn thanh toán,
 * sản phẩm và phục hồi chức năng. CSS module khóa chặt trong phạm
 * vi này (khung CRUD/bảng dùng chung phẳng trắng, đầu bảng một màu
 * đặc, không màu chuyển, không thẻ nhiều màu) mà không sửa
 * globals.css hay component dùng chung của nhóm khác. Chỉ là div
 * trình bày: không thêm landmark/aria/nút/API, giữ nguyên
 * id/testid/aria/nghiệp vụ/số liệu thật của cây bên trong.
 */
export function ThanhToanFinanceScope({ children }: { children: ReactNode }) {
  return (
    <div className={styles.scope} data-mau3-scope="s5">
      {children}
    </div>
  );
}

/** Tên gọi mẫu 3 cho các màn sản phẩm/phục hồi dùng chung phạm vi. */
export const Mau3Scope = ThanhToanFinanceScope;
