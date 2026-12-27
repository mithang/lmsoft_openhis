import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2932 (review164 slice6, X-21 registry — chỉ docs/test):
 * khóa docs/x21-live-coverage.md đồng bộ evidence r162/r163 mà
 * không nâng evidence: registry vẫn 138 ô (70 PASS r154 + 68 ô
 * chờ r157 trong bảng), sweep r162 155 / r163 158 control <44px
 * trên 15/35 route là FAIL, slice dot-2920..2926 merge sau build
 * r163 nên chưa có boundingBox live, screen-reader thật BLOCKED
 * (không NVDA/VoiceOver/Orca) và aria-tree không phải PASS
 * screen-reader. Worker không tự promote.
 */
const root = join(__dirname, '..', '..');
const live = readFileSync(join(root, 'docs/x21-live-coverage.md'), 'utf8');
const section =
  live.split('## Cập nhật dot-2932')[1]?.split('## Registry 69 route')[0] ??
  '';

describe('dot2932 X-21 registry 138 ô không đổi', () => {
  it('69 route duy nhất, 70 ô PASS r154 + 68 ô chờ r157 = 138', () => {
    const registry = live.split('## Registry 69 route')[1] ?? '';
    const rows = registry
      .split('\n')
      .filter((l) => l.startsWith('| /') || l.startsWith('| Trang'));
    expect(rows).toHaveLength(69);
    const routes = rows.map((l) => l.split('|')[1]?.trim());
    expect(new Set(routes).size).toBe(69);
    const cells = rows.join('\n');
    expect(cells.match(/PASS r154/g) ?? []).toHaveLength(70);
    expect(cells.match(/chờ web-checker r157/g) ?? []).toHaveLength(68);
    expect(70 + 68).toBe(138);
    expect(section).toContain('138 ô = 70/138');
    expect(section).toContain('68/138 evidence r157');
    expect(section).toContain('không thay thế 138 ô');
  });
});

describe('dot2932 X-21 evidence r162/r163 ghi đúng thứ tự build', () => {
  it('r162: BUILD_ID, sweep FAIL 155/15-35, dialog PASS + 7 control', () => {
    expect(section).toContain('_OpLMfNqMln57F-SsvF8r');
    expect(section).toContain('155 control <44px/viewport');
    expect(section).toContain('15/35 route');
    expect(section).toContain('7 control <44px trong dialog');
    expect(section).toContain('0 control name rỗng');
    expect(section).toContain('skip-link');
  });

  it('r163: BUILD_ID, sweep 158, slice sửa merge sau build chưa live', () => {
    expect(section).toContain('Ngr78tNp_bBv1zrPfXtgZ');
    expect(section).toContain('158 control');
    for (const dot of [
      'dot-2920',
      'dot-2922',
      'dot-2923',
      'dot-2924',
      'dot-2925',
      'dot-2926',
    ]) {
      expect(section).toContain(dot);
    }
    expect(section).toContain('chưa có evidence');
    expect(section).toContain('boundingBox live');
    expect(section).toContain('chờ');
    expect(section).toContain('web-checker r164');
    expect(section).toContain('không suy PASS từ test tĩnh');
  });
});

describe('dot2932 X-21 tiêu chí thay thế + BLOCKED screen-reader', () => {
  it('aria-tree/keyboard đủ 4 cổng, hiện chưa đủ', () => {
    for (const needle of [
      'ariaSnapshot',
      '3 landmark',
      '#base-hosp-main-content',
      'probe form invalid-only',
      'post_delta=0',
      '0 control <44px',
      'FAIL ở r162/r163',
    ]) {
      expect(section).toContain(needle);
    }
  });

  it('BLOCKED thật không NVDA/VoiceOver/Orca, không tự promote', () => {
    for (const needle of [
      'BLOCKED thật',
      'không có NVDA',
      'không có VoiceOver',
      'không có',
      'Orca/espeak',
      'không phải PASS screen-reader',
      'worker không',
      'tự quyết (b)',
      'X-21 giữ',
      'PARTIAL',
    ]) {
      expect(section).toContain(needle);
    }
    expect(section).not.toContain('X-21 PASS');
    expect(section).not.toContain('promote X-21 ngay');
  });
});
