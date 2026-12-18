import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-418 luồng MRQC/Base/SSO', () => {
  it('biểu đồ số lượng khám Base không hiện mã kỹ thuật trong chữ hiển thị', () => {
    for (const app of ['web-base-hosp', 'web-base-web']) {
      const s = read(`${app}/src/components/VisitNumChart.tsx`);
      // Chỉ kiểm tra phần JSX hiển thị, comment đầu file được giữ mã gốc.
      const jsx = s.slice(s.indexOf('export function VisitNumChart'));
      expect(jsx).not.toContain('Home/GetVisitNum');
      expect(jsx).not.toContain('Home_GetVisitNum');
      expect(jsx).not.toContain('HOSP.API');
      expect(jsx).not.toContain('HOSP_API_URL');
      expect(jsx).not.toContain('SVC_NEXTJS');
      expect(jsx).toContain('(phạm vi theo tài khoản đăng nhập)');
      expect(jsx).toContain('chưa kết nối được hệ thống gốc');
    }
  });
});
