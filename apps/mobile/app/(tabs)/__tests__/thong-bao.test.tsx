/**
 * RNTL test cho tab Thông báo #57 — danh sách 2 tin mẫu, bấm 1 tin xem đầy
 * đủ (state nội bộ), đóng chi tiết, badge mẫu + field chờ + giới hạn hiển
 * thị đủ. Không mock dữ liệu: tab đọc file tĩnh thật.
 */
import { config } from '@gluestack-ui/config';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ThongBaoScreen from '../thong-bao';

async function renderScreen() {
  await render(
    <GluestackUIProvider config={config}>
      <ThongBaoScreen />
    </GluestackUIProvider>,
  );
  // useEffect nạp tin tĩnh → đợi danh sách hiện (không đợi loading).
  await screen.findByTestId('thong-bao-list');
}

describe('tab Thông báo #57', () => {
  it('hiển thị tiêu đề + badge mẫu + đúng 2 thẻ tin', async () => {
    await renderScreen();
    expect(screen.getByTestId('thong-bao-screen')).toBeTruthy();
    expect(screen.getByText('Thông báo')).toBeTruthy();
    // Badge xuất hiện 3 lần: hộp badge trên cùng + 1 lần trong mỗi thẻ tin.
    expect(screen.getAllByText('NỘI DUNG MẪU — chờ bệnh viện duyệt')).toHaveLength(3);
    expect(screen.getByTestId('notice-card-lich-nghi-le')).toBeTruthy();
    expect(screen.getByTestId('notice-card-cong-tra-cuu-moi')).toBeTruthy();
    expect(screen.getByText('Lịch nghỉ lễ — thông báo mẫu')).toBeTruthy();
    expect(screen.getByText('Ra mắt cổng tra cứu mới — thông báo mẫu')).toBeTruthy();
    expect(screen.getByText(/Tổng số thông báo: 2 tin mẫu/)).toBeTruthy();
  });

  it('bấm 1 tin → xem đầy đủ (ngày, phân loại, phạm vi, nguồn, summary đầy đủ, guideLabel dạng text); đóng chi tiết được', async () => {
    await renderScreen();
    expect(screen.queryByTestId('notice-detail-lich-nghi-le')).toBeNull();
    await fireEvent.press(screen.getByTestId('notice-open-lich-nghi-le'));
    const detail = await screen.findByTestId('notice-detail-lich-nghi-le');
    expect(detail).toBeTruthy();
    expect(screen.getByText(/Phân loại: Giờ làm việc/)).toBeTruthy();
    expect(screen.getByText(/Phạm vi áp dụng \(mẫu\): toàn bệnh viện/)).toBeTruthy();
    expect(screen.getByText(/Nguồn: Nội dung mẫu — chờ bệnh viện duyệt/)).toBeTruthy();
    // Summary đầy đủ (không rút gọn): chứa câu cuối của tin mẫu.
    expect(
      screen.getByText(/bệnh nhân không nên căn cứ vào tin mẫu để sắp xếp lịch đến khám/),
    ).toBeTruthy();
    // guideLabel chỉ là text thường — có testID riêng, không phải link/nút bấm.
    expect(screen.getByTestId('notice-guide-lich-nghi-le')).toBeTruthy();
    expect(screen.getByText(/Hướng dẫn bệnh nhân — giấy tờ mang theo và quy trình khám/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('notice-close-detail'));
    expect(screen.queryByTestId('notice-detail-lich-nghi-le')).toBeNull();
  });

  it('hiển thị đủ field chờ bệnh viện cung cấp + giới hạn thật', async () => {
    await renderScreen();
    expect(screen.getByTestId('thong-bao-pending-gio-lam-viec')).toBeTruthy();
    expect(screen.getByTestId('thong-bao-pending-sdt-lien-he')).toBeTruthy();
    expect(screen.getByTestId('thong-bao-pending-dia-chi')).toBeTruthy();
    expect(screen.getByTestId('thong-bao-pending-nguoi-lien-he')).toBeTruthy();
    expect(screen.getAllByText('Chưa có thông tin — chờ bệnh viện cung cấp.')).toHaveLength(4);
    expect(screen.getByTestId('thong-bao-limits')).toBeTruthy();
    expect(screen.getByText(/Không gửi email hay SMS khi có tin mới/)).toBeTruthy();
    expect(screen.getByText(/Cập nhật ngày 12\/12\/2026 — phiên bản 1\.0/)).toBeTruthy();
  });
});
