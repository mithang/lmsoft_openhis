/**
 * dot-1455 khóa residual dot-1118: quét MỌI chuỗi `unlock` hiển thị mobile
 * (9 module + BLOCKED_INTEGRATIONS + literal unlock="..." trong app/, gồm
 * login M14) — không chuỗi nào được lộ mã nội bộ F-API-01 hay identifier kỹ
 * thuật tương tự, và mỗi chuỗi residual phải giữ cụm thay thế tiếng Việt.
 * Trước dot này test chỉ khóa MOBILE_TOKEN_UNLOCK (blocked.test.ts).
 * Comment/docs và prop `endpoint`/`kind` (không hiển thị) nằm ngoài phạm vi.
 */
import { BLOCKED_INTEGRATIONS, BLOCK_KIND_LABEL, BLOCK_KIND_SHORT_LABEL } from '../blocked';
import { FEATURE_MODULES } from '../modules';

declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { withFileTypes: true }) => Array<{
    name: string;
    isDirectory: () => boolean;
  }>;
};
declare const __dirname: string;

const fs = require('fs');

/** Mã nội bộ / identifier kỹ thuật không được xuất hiện trong chuỗi unlock UI. */
const FORBIDDEN =
  /F-API-01|BLOCKED-(MOBILE-TOKEN|NO-API)|HARD-BAN|\bJWT\b|\bBearer\b|AllowAnonymous|CheckPwd|GetAppToken|AuthCenter|svc-nextjs|His\.NextJS|Sys_Auth_AppFriend|localhost|127\.0\.0\.1|\btoken\b/i;

function expectCleanUnlock(label: string, unlock: string): void {
  expect({ label, unlock }).toEqual(
    expect.objectContaining({ unlock: expect.not.stringMatching(FORBIDDEN) }),
  );
  // Cụm thay thế chung của dot-1118: nói bằng "mã truy cập", không hứa mở khóa.
  expect(unlock).toContain('mã truy cập');
}

/** Cụm thay thế riêng từng module (9 chuỗi residual của dot-1118). */
const MODULE_UNLOCK_PHRASE: Record<string, string> = {
  base: 'ứng dụng di động cần mã truy cập riêng để có vai trò',
  cis: 'cần mã truy cập riêng và/hoặc kết nối hệ thống gốc cho dữ liệu khám',
  emr: 'cần mã truy cập riêng và kết nối hệ thống gốc cho dữ liệu bệnh án',
  herp: 'cần mã truy cập riêng mới gọi được dữ liệu nghiệp vụ',
  mrms: 'cần mã truy cập riêng mới gọi được dữ liệu nghiệp vụ',
  mrqc: 'cần mã truy cập riêng mới gọi được dữ liệu chấm điểm',
  or: 'cần mã truy cập riêng mới gọi được dữ liệu nghiệp vụ',
  pds: 'cần mã truy cập riêng mới gọi được dữ liệu nghiệp vụ',
  sett: 'Phần còn lại cần mã truy cập di động',
};

/** Cụm thay thế riêng từng màn có literal unlock="..." (3 tab + login M14). */
const APP_UNLOCK_PHRASE: Record<string, string> = {
  'app/(tabs)/index.tsx': 'cần bệnh viện cấp mã truy cập riêng cho ứng dụng di động',
  'app/(tabs)/tai-khoan.tsx': 'Chờ bệnh viện cấp mã truy cập cho ứng dụng di động',
  'app/(tabs)/trang-thai.tsx': 'chờ bệnh viện cấp mã truy cập cho ứng dụng di động',
  'app/(auth)/login.tsx':
    'mọi thao tác ghi vẫn bị chặn cho tới khi bệnh viện cấp mã truy cập cho ứng dụng di động',
};

const APP_ROOT = `${__dirname}/../../../app`;

function listTsx(dir: string, prefix: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') out.push(...listTsx(`${dir}/${entry.name}`, rel));
    } else if (entry.name.endsWith('.tsx')) {
      out.push(rel);
    }
  }
  return out;
}

function appUnlockLiterals(): Array<{ file: string; unlock: string }> {
  const found: Array<{ file: string; unlock: string }> = [];
  for (const rel of listTsx(APP_ROOT, '')) {
    const src = fs.readFileSync(`${APP_ROOT}/${rel}`, 'utf8');
    for (const match of src.matchAll(/unlock="([^"]+)"/g)) {
      found.push({ file: `app/${rel}`, unlock: match[1] as string });
    }
  }
  return found;
}

describe('dot-1455 quét mọi chuỗi unlock mobile (khóa 14 chuỗi residual dot-1118)', () => {
  it('9 module: unlock không lộ mã nội bộ + giữ cụm thay thế riêng', () => {
    expect(FEATURE_MODULES.map((m) => m.id).sort()).toEqual(
      Object.keys(MODULE_UNLOCK_PHRASE).sort(),
    );
    for (const mod of FEATURE_MODULES) {
      expectCleanUnlock(`module:${mod.id}`, mod.unlock);
      expect(mod.unlock).toContain(MODULE_UNLOCK_PHRASE[mod.id]);
    }
  });

  it('BLOCKED_INTEGRATIONS: mọi unlock sạch, user-info giữ cụm thay thế', () => {
    expect(BLOCKED_INTEGRATIONS).toHaveLength(7);
    for (const item of BLOCKED_INTEGRATIONS) {
      expectCleanUnlock(`blocked:${item.id}`, item.unlock);
    }
    const userInfo = BLOCKED_INTEGRATIONS.find((item) => item.id === 'user-info');
    expect(userInfo?.unlock).toContain('Cần mã truy cập di động mang vai trò/khoa');
    expect(userInfo?.unlock).toContain('không cấp mã truy cập');
  });

  it('nhãn loại chặn hiển thị không lộ mã nội bộ', () => {
    for (const label of [...Object.values(BLOCK_KIND_LABEL), ...Object.values(BLOCK_KIND_SHORT_LABEL)]) {
      expect(label).not.toMatch(FORBIDDEN);
    }
    expect(BLOCK_KIND_LABEL['BLOCKED-MOBILE-TOKEN']).toContain('mã truy cập cho ứng dụng di động');
  });

  it('app/: đúng 4 literal unlock (3 tab + login), sạch + giữ cụm thay thế', () => {
    const literals = appUnlockLiterals();
    expect(literals.map((l) => l.file).sort()).toEqual(Object.keys(APP_UNLOCK_PHRASE).sort());
    for (const { file, unlock } of literals) {
      expectCleanUnlock(file, unlock);
      expect(unlock).toContain(APP_UNLOCK_PHRASE[file]);
    }
  });

  it('login M14: liệt kê mục chỉ-đọc dùng được, bỏ câu cũ sai', () => {
    const login = appUnlockLiterals().find((l) => l.file === 'app/(auth)/login.tsx');
    expect(login).toBeDefined();
    for (const item of [
      'bệnh nhân',
      'hàng đợi',
      'tra cứu phí',
      'nội trú',
      'lịch trực',
      'sao kê',
      'tra cứu thuốc',
    ]) {
      expect(login?.unlock).toContain(item);
    }
    expect(login?.unlock).toContain('Dữ liệu có phân quyền');
    expect(login?.unlock).not.toContain('mọi mô-đun nghiệp vụ vẫn hiển thị trạng thái chặn');
  });
});
