import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// dot-2109 (partial-fix64): error/message/detail ??/|| trần còn lại ở
// view EMR — error trắng chặn fallback, error object thành
// '[object Object]' (mẫu dot-2107 firstNonEmptyText, dot-2108
// UserDetail). Chỉ chuỗi không trắng mới là lỗi thật.
const FILES = [
  'DoctorAdviceView.tsx', 'DrugUsageDictionary.tsx', 'EmrAdminViews145.tsx',
  'EmrNursingViews145.tsx', 'EmrRecordViews.tsx', 'EmrRecordViews145.tsx',
  'EmrUi.tsx', 'LoginForm.tsx', 'RealMenu.tsx', 'SsoAdminGrids.tsx',
  'SysConfigClient.tsx',
];
const BARE = /\.(error|message|detail)\s*(\?\?|\|\|)/;

describe('dot-2109 emr error guard (partial-fix64)', () => {
  it('không còn error/message/detail ??/|| trần, có guard typeof+trim', () => {
    for (const f of FILES) {
      const s = readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
      expect(s, f).not.toMatch(BARE);
      expect(s, f).toMatch(/typeof [\w?.]+\.(error|message|detail) === 'string' && [\w.]+\.trim\(\)/);
    }
  });
  it('fallback gốc giữ nguyên (không đổi semantics hợp lệ)', () => {
    const read = (f: string) => readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
    expect(read('LoginForm.tsx')).toContain("'Đăng nhập thất bại'");
    expect(read('SsoAdminGrids.tsx')).toContain('Không tải được dữ liệu (HTTP ${r.status})');
    expect(read('RealMenu.tsx')).toContain('`HTTP ${res.status}`');
    expect(read('SysConfigClient.tsx')).toContain("'Đã cập nhật cấu hình hệ thống'");
  });
});
