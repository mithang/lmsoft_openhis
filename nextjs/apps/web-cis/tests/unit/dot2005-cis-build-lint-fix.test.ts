import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasControlChar, resolveSafeNextPath } from '@/lib/text-normalize';
import { baseApiUrl } from '@/lib/env';
import { formatRoundingDate } from '@/lib/rounding-list';

/**
 * dot-2005 CIS build lint fix (base V2.2 a718059fa, verify27):
 * next build lint đỏ 8 lỗi/7 file — 2 disable exhaustive-deps
 * (repo không có plugin react-hooks, rule không tồn tại),
 * 3 regex ký tự điều khiển (no-control-regex), 1 import type
 * OutpReg thừa, 2 escape \/ thừa trong character class.
 * Sửa giữ nguyên hành vi: hasControlChar (charCode) tương đương
 * hệt khoảng U+0000–U+001F/U+007F cũ, hợp với [\s\\] ở
 * LoginForm/env vẫn chặn khoảng trắng/backslash/control như cũ;
 * chống open-redirect không nới. Không chạm file dot-2001.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2005 hasControlChar tương đương regex control cũ', () => {
  it('bắt đúng U+0000–U+001F và U+007F, không bắt ký tự thường', () => {
    for (const bad of ['\x00', '\x01', '\t', '\n', '\r', '\x1f', '\x7f', 'a\x0bb']) {
      expect(hasControlChar(bad)).toBe(true);
    }
    for (const ok of ['', 'abc', ' ', '/dang-ky-kham', '\x80', '\u00a0', 'ệ']) {
      expect(hasControlChar(ok)).toBe(false);
    }
  });

  it('resolveSafeNextPath vẫn chặn control/open-redirect, path thật giữ', () => {
    for (const bad of [
      '/\x00/evil.example',
      '/\x1f/evil.example',
      '/\x7f/evil.example',
      '/\t/evil.example',
      '//evil.example',
      '/%2fevil.example',
      '/\\evil',
      'https://evil.example/',
    ]) {
      expect(resolveSafeNextPath(bad)).toBe('/');
    }
    expect(resolveSafeNextPath('/dang-ky-kham')).toBe('/dang-ky-kham');
    expect(resolveSafeNextPath(' /dang-ky-kham ')).toBe('/dang-ky-kham');
  });

  it('envUrl vẫn chặn control/khoảng trắng/backslash trong URL thô', () => {
    const prev = process.env.BASE_API_URL;
    try {
      for (const bad of [
        'http://127.0.0.1:7001/a\x01b',
        'http://127.0.0.1:7001/a\x7fb',
        'http://127.0.0.1:7001/a b',
        'http://127.0.0.1:7001/a\\b',
      ]) {
        process.env.BASE_API_URL = bad;
        expect(() => baseApiUrl()).toThrow();
      }
      process.env.BASE_API_URL = 'http://127.0.0.1:7001/cis/';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001/cis');
    } finally {
      if (prev === undefined) delete process.env.BASE_API_URL;
      else process.env.BASE_API_URL = prev;
    }
  });
});

describe('dot-2005 rounding-list bỏ escape thừa không đổi hành vi', () => {
  it('dấu - và / (kể cả trộn) vẫn parse, ngày hỏng giữ nguyên văn', () => {
    expect(formatRoundingDate('2024-10-16 08:30:00')).toBe('16/10/2024');
    expect(formatRoundingDate('2024/10/16 08:30:00')).toBe('16/10/2024');
    expect(formatRoundingDate('2024-10/16')).toBe('16/10/2024');
    expect(formatRoundingDate('2024-02-30')).toBe('2024-02-30');
    expect(formatRoundingDate(null)).toBe('—');
  });
});

describe('dot-2005 source-lock 7 file lint', () => {
  it('không còn disable rule không tồn tại / regex control / import thừa', () => {
    for (const rel of [
      'components/CisWorkspace.tsx',
      'components/WardBedClient.tsx',
    ]) {
      expect(src(rel)).not.toContain('eslint-disable-next-line react-hooks');
    }
    for (const rel of [
      'components/LoginForm.tsx',
      'lib/env.ts',
      'lib/text-normalize.ts',
    ]) {
      expect(src(rel)).not.toContain('\\u0000');
      expect(src(rel)).toContain('hasControlChar');
    }
    expect(src('lib/outp-reg.ts')).not.toContain(
      "import type { OutpReg } from './manage-api';",
    );
    expect(src('lib/rounding-list.ts')).toContain('[-/]');
    expect(src('lib/rounding-list.ts')).not.toContain('[-\\/]');
  });
});
