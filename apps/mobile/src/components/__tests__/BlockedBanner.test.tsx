/**
 * RNTL test cho BlockedBanner — banner chặn phải hiển thị đủ:
 * nhãn loại chặn + tên tính năng + cách mở khóa (không toast dismiss được).
 */
import { render, screen } from '@testing-library/react-native';
import { BlockedBanner } from '../BlockedBanner.js';

describe('BlockedBanner', () => {
  it('hiển thị nhãn chặn + tiêu đề + endpoint + cách mở khóa', () => {
    render(
      <BlockedBanner
        kind="BLOCKED-JWT"
        title="Danh sách hồ sơ chờ QC"
        endpoint="POST api/system/GetMenuList"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ."
      />,
    );
    expect(screen.getByTestId('blocked-banner')).toBeTruthy();
    expect(screen.getByText('Chưa có JWT — cần quyền truy cập API')).toBeTruthy();
    expect(screen.getByText('Danh sách hồ sơ chờ QC')).toBeTruthy();
    expect(screen.getByText('POST api/system/GetMenuList')).toBeTruthy();
    expect(screen.getByText(/Mở khóa: Cần JWT BaseAPI/)).toBeTruthy();
  });
});
