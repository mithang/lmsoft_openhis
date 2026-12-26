import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FAKE_ROOT_SEED_USER_ID,
  fakeRootPanelState,
  hasFakeRootSeedMarker,
  isSeededFakeRootOperator,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2831 review150 slice1 (IsRoot panel ZZFAKE_ROOT không mở r149):
 * chẩn đoán bằng chứng thật — operator trong Redis SSO (PascalCase)
 * và BFF session (camelCase) đều khớp marker seed đầy đủ
 * (userId Id seed + userCode ZZFAKE_ROOT + userName chứa ZZFAKE),
 * DB Sys_User/Sys_Staff khớp, bundle page đọc process.env runtime.
 * Hai mắt xích không quan sát được ở r149: (1) env
 * HIS_DEMO_FAKE_ISROOT trong process page server (driver parse
 * /api/auth/session sai shape, banner không được lưu khi assert
 * ném), (2) lưới nút chỉ nạp khi chọn menu tay trong khi gốc
 * ModuleButton/Index.cshtml tự nạp GetGridJson theo ?moduleId=.
 * Sửa gốc fail-closed: env trim như sessionSecret dot-2801
 * ('1' đệm trắng/CRLF từ .env vẫn là bật tường minh; 'true'/thiếu
 * vẫn tắt), trạng thái panel 3 mức để page hiện banner khóa rõ
 * khi marker có mà env tắt (không cấp quyền), session API trả cờ
 * marker/demoEnabled cho chính phiên đó, page nhận ?moduleId=
 * hợp lệ và client tự nạp lưới như gốc. Không nới marker, không
 * root toàn cục, Submit/Delete vẫn root thật.
 */
const FAKE = {
  userId: FAKE_ROOT_SEED_USER_ID,
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quan tri goc demo (IsRoot=1)',
};
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot2831 IsRoot operator panel r150', () => {
  it('marker seed khớp operator thật r149 (Redis/BFF/DB)', () => {
    expect(hasFakeRootSeedMarker(FAKE)).toBe(true);
    expect(isSeededFakeRootOperator(FAKE, { HIS_DEMO_FAKE_ISROOT: '1' })).toBe(true);
    expect(fakeRootPanelState(FAKE, { HIS_DEMO_FAKE_ISROOT: '1' })).toBe('demo_enabled');
  });

  it('env đệm trắng/CRLF vẫn bật tường minh; true/thiếu/rỗng vẫn tắt fail-closed', () => {
    for (const v of [' 1', '1 ', '1\r', '\t1\n']) {
      expect(isSeededFakeRootOperator(FAKE, { HIS_DEMO_FAKE_ISROOT: v })).toBe(true);
    }
    for (const env of [{}, { HIS_DEMO_FAKE_ISROOT: '' }, { HIS_DEMO_FAKE_ISROOT: 'true' }, { HIS_DEMO_FAKE_ISROOT: '0' }, { HIS_DEMO_FAKE_ISROOT: '11' }]) {
      expect(isSeededFakeRootOperator(FAKE, env)).toBe(false);
      expect(fakeRootPanelState(FAKE, env)).toBe('marker_env_off');
    }
  });

  it('không marker thì none kể cả env bật (user thường mượn dấu ZZFAKE vẫn khóa)', () => {
    for (const op of [
      { ...FAKE, userId: '00000000-0000-4000-8000-000000000099' },
      { ...FAKE, userCode: 'ZZFAKE_ROOT_150' },
      { ...FAKE, userName: 'Quan tri goc' },
      null,
      undefined,
    ]) {
      expect(fakeRootPanelState(op, { HIS_DEMO_FAKE_ISROOT: '1' })).toBe('none');
      expect(isSeededFakeRootOperator(op, { HIS_DEMO_FAKE_ISROOT: '1' })).toBe(false);
    }
  });

  it('page: moduleId query hợp lệ + banner env-off, client tự nạp lưới như gốc', () => {
    const page = read('src/app/to-chuc/nut-chuc-nang/page.tsx');
    expect(page).toContain('searchParams');
    expect(page).toContain('initialModuleId');
    expect(page).toContain('fakeRootPanelState');
    expect(page).toContain('fakeRootEnvOff');
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(client).toContain('initialModuleId');
    expect(client).toContain('fakeRootEnvOff');
    expect(client).toContain('HIS_DEMO_FAKE_ISROOT chưa bật');
    // Tự nạp lưới khi có moduleId đầu vào (gốc GetGridJson?moduleId=),
    // không phụ thuộc thao tác chọn menu tay của driver/người dùng.
    expect(client).toMatch(/useEffect\(\(\) => \{\s*if \(initialModuleId\) void loadButtons\(initialModuleId\);/);
  });

  it('session API trả cờ marker/demoEnabled của chính phiên (driver parse user.* + cờ)', () => {
    const route = read('src/app/api/auth/session/route.ts');
    expect(route).toContain('fakeRootMarker');
    expect(route).toContain('fakeRootDemoEnabled');
    expect(route).toContain('hasFakeRootSeedMarker(operator)');
    expect(route).toContain('isSeededFakeRootOperator(operator, process.env)');
    // Shape user.* giữ nguyên cho driver r150.
    expect(route).toContain('userCode: operator.userCode');
    expect(route).toContain('userName: operator.userName');
    expect(route).toContain('userId: operator.userId');
  });
});
