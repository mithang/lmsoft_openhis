/**
 * RNTL test cho BlockedBanner — banner chặn phải hiển thị đủ:
 * nhãn loại chặn + tên tính năng + cách mở khóa (không toast dismiss được).
 */
import { config } from '@gluestack-ui/config';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { render, screen } from '@testing-library/react-native';
import { BlockedBanner } from '../BlockedBanner';

describe('BlockedBanner', () => {
  // RNTL 14: `render` là async — phải `await` thì `screen` mới được gắn
  // (gọi không await thì `screen.getBy*` throw "`render` function has not
  // been called").
  it('hiển thị nhãn chặn + tiêu đề + endpoint + cách mở khóa', async () => {
    // Gluestack styled component bắt buộc phải nằm trong
    // GluestackUIProvider (StyledProvider + theme config), nếu không sẽ
    // throw "You cannot use tokens without wrapping the component with
    // StyledProvider".
    await render(
      <GluestackUIProvider config={config}>
        <BlockedBanner
          kind="BLOCKED-JWT"
          title="Danh sách hồ sơ chờ QC"
          endpoint="POST api/system/GetMenuList"
          unlock="Cần JWT BaseAPI: user quyết credential app nội bộ."
        />
      </GluestackUIProvider>,
    );
    expect(screen.getByTestId('blocked-banner')).toBeTruthy();
    expect(screen.getByText('Chưa có JWT — cần quyền truy cập API')).toBeTruthy();
    expect(screen.getByText('Danh sách hồ sơ chờ QC')).toBeTruthy();
    expect(screen.getByText('POST api/system/GetMenuList')).toBeTruthy();
    expect(screen.getByText(/Mở khóa: Cần JWT BaseAPI/)).toBeTruthy();
  });
});
