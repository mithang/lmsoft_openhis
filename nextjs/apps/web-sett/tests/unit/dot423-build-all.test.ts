import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-423: lint toàn bộ 11 cổng đỏ ở test Sett/CIS (no-control-regex,
// no-unused-vars, no-useless-escape). Khóa không tái phạm ở các file đã sửa.
const sett = (f: string) =>
  readFileSync(join(process.cwd(), 'tests/unit', f), 'utf8');
const cis = (f: string) =>
  readFileSync(join(process.cwd(), '..', 'web-cis/tests/unit', f), 'utf8');

describe('dot-423 lint/build toàn bộ', () => {
  it('test Sett không dùng regex ký tự điều khiển hay tham số thừa', () => {
    for (const f of [
      'dot260-headings.test.ts',
      'dot261-body-identifiers.test.ts',
      'dot269-home-subtitle.test.ts',
    ]) {
      expect(sett(f), f).not.toContain('\\x00');
      expect(sett(f), f).toContain('hasNonAscii');
    }
    expect(sett('sso-adopt.test.ts')).not.toContain('(_name');
  });

  it('eslint miễn no-console cho setup e2e (log chẩn đoán đăng nhập)', () => {
    const cfg = readFileSync(
      join(process.cwd(), '..', '..', 'eslint.config.mjs'),
      'utf8',
    );
    expect(cfg).toContain("'**/tests/e2e/**/*.setup.ts'");
  });

  it('test CIS không escape thừa dấu ngoặc kép', () => {
    expect(cis('dot223-required-fields.test.ts')).not.toContain('\\"rq\\"');
    expect(cis('dot223-required-fields.test.ts')).toContain('\'"rq"\'');
  });
});
