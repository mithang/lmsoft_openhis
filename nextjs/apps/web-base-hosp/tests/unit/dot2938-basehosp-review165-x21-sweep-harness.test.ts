import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2938 (review165 slice5, X-21 sweep harness — scripts/test
 * only, không login/live): khóa harness chuẩn re-sweep 35 route
 * boundingBox under44 cho web-checker. Senior tự approve: mẫu số
 * đúng 35 route sweep r162–r164, đo cả w/h (bản ad-hoc chỉ h),
 * loại sr-only theo computed style thật (không loại phần tử
 * sr-only đang hiện), checkbox đếm riêng + target hiệu dụng
 * label, dialog UserSelector đếm tách + Escape/focus-return,
 * JSON đầy đủ phân route/control (không cắt sample), harness
 * không login/không mật khẩu — nhận storageState của checker.
 */
const root = join(__dirname, '..', '..');
const libPath = join(root, 'scripts', 'x21-sweep-lib.mjs');
const cliPath = join(root, 'scripts', 'x21-sweep.mjs');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lib: any = await import(pathToFileURL(libPath).href);
const cli = readFileSync(cliPath, 'utf8');
const libSrc = readFileSync(libPath, 'utf8');

const fact = (over: Record<string, unknown> = {}) => ({
  tag: 'button',
  type: null,
  role: null,
  id: null,
  name: null,
  text: 'Nút',
  x: 0,
  y: 0,
  w: 44,
  h: 44,
  display: 'block',
  visibility: 'visible',
  position: 'static',
  clip: 'auto',
  clipPath: 'none',
  srOnlyClass: false,
  inDialog: false,
  disabled: false,
  checked: false,
  labelW: 0,
  labelH: 0,
  ...over,
});

describe('dot2938 mẫu số 35 route + viewport chuẩn', () => {
  it('đúng 35 route duy nhất, khớp sweep r162–r164, page tồn tại', () => {
    expect(lib.ROUTES_35).toHaveLength(35);
    expect(new Set(lib.ROUTES_35).size).toBe(35);
    // Hai route residual r164 + dialog route + vai-tro/tu-dien
    // (mốc 82/129 control under44=0) phải nằm trong mẫu số.
    for (const r of [
      '/to-chuc/to-hop',
      '/he-thong/thu-vien-chung',
      '/to-chuc/nguoi-dung',
      '/to-chuc/vai-tro',
      '/tu-dien',
      '/',
    ]) {
      expect(lib.ROUTES_35).toContain(r);
    }
    for (const route of lib.ROUTES_35 as string[]) {
      const page =
        route === '/'
          ? join(root, 'src', 'app', 'page.tsx')
          : join(root, 'src', 'app', route.slice(1), 'page.tsx');
      expect(existsSync(page), route).toBe(true);
    }
  });

  it('desktop 1440x900 + mobile 390x844 như đợt r164', () => {
    expect(lib.VIEWPORTS).toEqual({
      desktop: { width: 1440, height: 900 },
      mobile: { width: 390, height: 844 },
    });
    expect(lib.DIALOG_ROUTE).toBe('/to-chuc/nguoi-dung');
  });
});

describe('dot2938 classifyControl: under44 hai chiều + sr-only đúng', () => {
  it('44x44 đạt; hẹp chiều ngang hoặc thấp đều under44', () => {
    expect(lib.classifyControl(fact()).under44).toBe(false);
    const narrow = lib.classifyControl(fact({ w: 24, h: 44 }));
    expect(narrow.under44).toBe(true);
    expect(narrow.under44W).toBe(true);
    expect(narrow.under44H).toBe(false);
    const short = lib.classifyControl(fact({ w: 120, h: 20 }));
    expect(short.under44).toBe(true);
    expect(short.under44H).toBe(true);
    // Dung sai sub-pixel: 43.6 không báo oan, 43.4 vẫn under44.
    expect(lib.classifyControl(fact({ h: 43.6 })).under44).toBe(false);
    expect(lib.classifyControl(fact({ h: 43.4 })).under44).toBe(true);
  });

  it('sr-only ẩn thật (1x1 + clip) được loại; hiện thật thì đo', () => {
    const skip = lib.classifyControl(
      fact({
        tag: 'a',
        w: 1,
        h: 1,
        position: 'absolute',
        clip: 'rect(0px, 0px, 0px, 0px)',
        srOnlyClass: true,
      }),
    );
    expect(skip.srOnlyExcluded).toBe(true);
    expect(skip.measured).toBe(false);
    expect(skip.under44).toBe(false);
    // Mang class sr-only nhưng đang hiện 20px (không clip):
    // không được loại oan — vẫn under44.
    const shown = lib.classifyControl(
      fact({ tag: 'a', w: 80, h: 20, srOnlyClass: true }),
    );
    expect(shown.srOnlyExcluded).toBe(false);
    expect(shown.under44).toBe(true);
    // 1x1 không có class sr-only: control thật bị bóp, vẫn đếm.
    const squeezed = lib.classifyControl(fact({ w: 1, h: 1 }));
    expect(squeezed.srOnlyExcluded).toBe(false);
    expect(squeezed.under44).toBe(true);
  });

  it('display none / visibility hidden / 0px không đo', () => {
    for (const over of [
      { display: 'none' },
      { visibility: 'hidden' },
      { w: 0, h: 0 },
    ]) {
      const c = lib.classifyControl(fact(over));
      expect(c.rendered).toBe(false);
      expect(c.measured).toBe(false);
    }
  });

  it('checkbox: thô 24 under44, label 44 cho hiệu dụng đạt', () => {
    const cb = lib.classifyControl(
      fact({
        tag: 'input',
        type: 'checkbox',
        w: 24,
        h: 24,
        labelW: 120,
        labelH: 44,
        checked: true,
      }),
    );
    expect(cb.isCheckbox).toBe(true);
    expect(cb.under44).toBe(true);
    expect(cb.under44Effective).toBe(false);
    expect(cb.effectiveH).toBe(44);
  });
});

describe('dot2938 summarize: phân route/control, checkbox, dialog', () => {
  it('đếm đầy đủ, danh sách under44 không cắt sample', () => {
    const facts = [
      fact({ text: 'OK' }),
      fact({ tag: 'a', w: 60, h: 18, text: 'link thấp' }),
      fact({
        tag: 'input',
        type: 'checkbox',
        w: 24,
        h: 24,
        name: 'qb',
        labelW: 90,
        labelH: 44,
      }),
      fact({
        tag: 'input',
        type: 'checkbox',
        w: 44,
        h: 44,
        name: 'yd',
        checked: true,
        inDialog: true,
      }),
      fact({ w: 30, h: 30, text: 'trong dialog', inDialog: true }),
      fact({
        tag: 'a',
        w: 1,
        h: 1,
        position: 'absolute',
        clip: 'rect(0px, 0px, 0px, 0px)',
        srOnlyClass: true,
        text: 'Bỏ qua điều hướng',
      }),
    ];
    const s = lib.summarizeControls(facts);
    expect(s.controlsTotal).toBe(6);
    expect(s.controlsMeasured).toBe(5);
    expect(s.srOnlyExcluded).toBe(1);
    expect(s.under44).toBe(3);
    expect(s.under44H).toBe(3);
    expect(s.under44W).toBe(2);
    expect(s.under44Effective).toBe(2);
    expect(s.checkbox).toEqual({
      total: 2,
      checked: 1,
      under44Raw: 1,
      under44Effective: 0,
    });
    expect(s.dialog).toEqual({
      controlsMeasured: 2,
      under44: 1,
      checkboxTotal: 1,
    });
    expect(s.under44Controls).toHaveLength(3);
    expect(s.under44Controls.map((c: { text: string }) => c.text)).toEqual(
      ['link thấp', 'Nút', 'trong dialog'],
    );
    expect(s.byTag).toEqual({ button: 2, a: 1, input: 2 });
  });

  it('verdict PASS chỉ khi mọi route/viewport 0 under44 + dialog pass', () => {
    const row = (over: Record<string, unknown> = {}) => ({
      route: '/',
      viewport: 'desktop',
      under44: 0,
      under44Effective: 0,
      checkbox: { total: 0, under44Raw: 0 },
      dialog: { under44: 0 },
      overflowPx: 0,
      ...over,
    });
    expect(lib.summarizeSweep([row()]).verdict).toBe('PASS');
    expect(
      lib.summarizeSweep([row({ under44: 1 })]).verdict,
    ).toBe('FAIL');
    expect(
      lib.summarizeSweep([row({ error: 'redirect /login' })]).verdict,
    ).toBe('FAIL');
    expect(
      lib.summarizeSweep([
        row({ dialogCheck: { status: 'fail' } }),
      ]).verdict,
    ).toBe('FAIL');
    const s = lib.summarizeSweep([
      row(),
      row({ route: '/tu-dien', viewport: 'mobile', under44: 2 }),
    ]);
    expect(s.byViewport.desktop.routesClean).toBe(1);
    expect(s.byViewport.mobile.routesUnder44).toEqual(['/tu-dien']);
    expect(s.byViewport.mobile.totalUnder44).toBe(2);
  });
});

describe('dot2938 parseArgs + CLI không login', () => {
  it('mặc định 35 route, 2 viewport, base 127.0.0.1:3533', () => {
    const opts = lib.parseArgs([]);
    expect(opts.routes).toHaveLength(35);
    expect(opts.viewports).toEqual(['desktop', 'mobile']);
    expect(opts.baseUrl).toBe('http://127.0.0.1:3533');
    expect(opts.dialog).toBe(true);
    const sub = lib.parseArgs([
      '--routes',
      '/,/tu-dien',
      '--viewports',
      'mobile',
      '--no-dialog',
      '--storage-state',
      '/tmp/state.json',
    ]);
    expect(sub.routes).toEqual(['/', '/tu-dien']);
    expect(sub.viewports).toEqual(['mobile']);
    expect(sub.dialog).toBe(false);
  });

  it('chặn localhost, viewport lạ, route trùng/thiếu gạch', () => {
    expect(() =>
      lib.parseArgs(['--base-url', 'http://localhost:3533']),
    ).toThrow(/127\.0\.0\.1/);
    expect(() => lib.parseArgs(['--viewports', 'tablet'])).toThrow();
    expect(() => lib.parseArgs(['--routes', '/,/'])).toThrow(/trùng/);
    expect(() => lib.parseArgs(['--routes', 'tu-dien'])).toThrow();
    expect(() => lib.parseArgs(['--khong-co'])).toThrow();
  });

  it('CLI: storageState, redirect login là error, exit 0/1/2', () => {
    expect(cli).toContain('storageState');
    expect(cli).toContain("pathname === '/login'");
    expect(cli).toContain("summary.verdict === 'PASS' ? 0 : 1");
    expect(cli).toContain('process.exit(2)');
    expect(cli).toContain('closedAfterEscape');
    expect(cli).toContain('focusReturned');
    expect(cli).toContain("schema: 'x21-sweep/v1'");
    // Không mật khẩu / không tự login trong harness.
    for (const src of [cli, libSrc]) {
      expect(src.toLowerCase()).not.toContain('password');
      expect(src).not.toContain('BASEHOSP_E2E');
    }
  });

  it('collector: selector đủ họ, sr-only tổ tiên, label, dialog', () => {
    expect(lib.CONTROL_SELECTOR).toContain('input:not([type="hidden"])');
    expect(lib.CONTROL_SELECTOR).toContain('[role="checkbox"]');
    expect(libSrc).toContain("cls.split(/\\s+/).includes('sr-only')");
    expect(libSrc).toContain("el.closest('label')");
    expect(libSrc).toContain('label[for=');
    expect(libSrc).toContain("el.closest('[role=\"dialog\"], dialog')");
    expect(libSrc).toContain('getBoundingClientRect');
  });
});
