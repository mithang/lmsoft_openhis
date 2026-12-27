import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2949 (review166 slice3b, X-21 harness — scripts/test only,
 * không login/live, không sửa code sản phẩm): sửa harness
 * dot2938 sau bằng chứng live r165 — dialog check lỗi
 * `opener.first.focus is not a function` cả 2 viewport nên
 * dialogUnder44=0 khi đó là CHƯA ĐO, không phải đo thật.
 * Senior tự approve (quy trình 6 bước, report slice3b):
 * 1) Playwright JS locator là `.first()` (khác python `.first`);
 * 2) chờ cây dialog tải xong (hết loading + có checkbox người
 *    dùng) TRƯỚC khi đo in-dialog — đo lúc loading chỉ thấy
 *    chrome hộp, sót toàn bộ checkbox cây, under44=0 giả;
 * 3) dialogUnder44 tổng hợp từ summary đo thật trong dialog,
 *    không lấy dialog.under44 của lượt quét trang (hộp đang
 *    đóng nên luôn 0);
 * 4) fail-closed: dialog lỗi/rỗng/thiếu summary thì
 *    dialogUnder44=null (chưa đo) + verdict FAIL, không nuốt
 *    lỗi thành 0; scope không tìm thấy / 0 control đo được
 *    cũng là error, không phải PASS 0.
 */
const root = join(__dirname, '..', '..');
const libPath = join(root, 'scripts', 'x21-sweep-lib.mjs');
const cliPath = join(root, 'scripts', 'x21-sweep.mjs');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lib: any = await import(pathToFileURL(libPath).href);
const cli = readFileSync(cliPath, 'utf8');
const libSrc = readFileSync(libPath, 'utf8');

const row = (over: Record<string, unknown> = {}) => ({
  route: '/to-chuc/nguoi-dung',
  viewport: 'desktop',
  under44: 0,
  under44Effective: 0,
  checkbox: { total: 0, under44Raw: 0 },
  // Lượt quét trang: hộp đóng nên dialog.under44 luôn 0 — số
  // này KHÔNG được dùng làm dialogUnder44 tổng hợp nữa.
  dialog: { under44: 0 },
  overflowPx: 0,
  ...over,
});

describe('dot2949 opener.first() + chờ cây dialog trước khi đo', () => {
  it('locator JS dùng opener.first().focus(), không còn .first.focus', () => {
    expect(cli).toContain('opener.first().focus()');
    expect(cli).not.toContain('opener.first.focus');
  });

  it('chờ cây tải xong rồi mới collect in-dialog, lỗi/rỗng là throw', () => {
    const waitIdx = cli.indexOf('dialogTreeFactsInPage');
    const collectIdx = cli.indexOf("scopeSelector: '[role=\"dialog\"]'");
    expect(waitIdx).toBeGreaterThan(-1);
    expect(collectIdx).toBeGreaterThan(waitIdx);
    expect(cli).toContain('classifyDialogTreeState');
    expect(cli).toContain('treeState');
    // Không đo khi cây lỗi/rỗng/mất: throw -> status error.
    expect(cli).toContain("check.treeState === 'loaded'");
    expect(cli).toContain("check.treeState !== 'loading'");
    // Scope dialog không tìm thấy / 0 control: error, không 0 giả.
    expect(cli).toContain('collected.found');
    expect(cli).toContain('controlsMeasured === 0');
  });

  it('classifyDialogTreeState: loading/error/empty/loaded/missing', () => {
    const facts = (over: Record<string, unknown> = {}) => ({
      found: true,
      loading: false,
      error: false,
      emptyMessage: false,
      checkboxCount: 0,
      ...over,
    });
    expect(lib.classifyDialogTreeState(facts({ loading: true }))).toBe(
      'loading',
    );
    expect(lib.classifyDialogTreeState(facts({ error: true }))).toBe(
      'error',
    );
    expect(
      lib.classifyDialogTreeState(facts({ checkboxCount: 7 })),
    ).toBe('loaded');
    expect(
      lib.classifyDialogTreeState(facts({ emptyMessage: true })),
    ).toBe('empty');
    expect(lib.classifyDialogTreeState(facts({ found: false }))).toBe(
      'missing',
    );
    // Chưa loading xong mà chưa có checkbox/thông điệp rỗng:
    // vẫn coi đang tải để chờ tiếp, không đo vội thành 0.
    expect(lib.classifyDialogTreeState(facts())).toBe('loading');
    // Lỗi thắng loading (fetch hỏng không chờ vô hạn).
    expect(
      lib.classifyDialogTreeState(facts({ loading: true, error: true })),
    ).toBe('error');
  });

  it('facts trong trang: checkbox cây + loading/lỗi/rỗng trong vùng cây', () => {
    expect(lib.DIALOG_TREE_CHECKBOX_SELECTOR).toBe(
      'input[data-user-selector-check]',
    );
    expect(libSrc).toContain('dialogTreeFactsInPage');
    expect(libSrc).toContain('data-user-selector-check');
    expect(libSrc).toContain('Đang tải cây người dùng');
    expect(libSrc).toContain('Không có người dùng nào');
  });
});

describe('dot2949 dialogUnder44 đo thật, không nuốt lỗi thành 0', () => {
  it('lấy từ summary in-dialog, không lấy 0 của lượt quét trang', () => {
    const check = {
      route: '/to-chuc/nguoi-dung',
      viewport: 'desktop',
      status: 'fail',
      summary: { under44: 2, dialog: { under44: 2 } },
    };
    const s = lib.summarizeSweep([row({ dialogCheck: check })], [check]);
    // Cùng một check gắn hàng + truyền riêng: chỉ đếm một lần.
    expect(s.byViewport.desktop.dialogUnder44).toBe(2);
    expect(s.byViewport.desktop.dialogMeasured).toBe(true);
    expect(s.verdict).toBe('FAIL');
  });

  it('dialog pass nhưng summary under44>0 vẫn FAIL (phòng thủ)', () => {
    const check = {
      route: '/to-chuc/nguoi-dung',
      viewport: 'desktop',
      status: 'pass',
      summary: { under44: 1, dialog: { under44: 1 } },
    };
    const s = lib.summarizeSweep([row({ dialogCheck: check })]);
    expect(s.byViewport.desktop.dialogUnder44).toBe(1);
    expect(s.verdict).toBe('FAIL');
  });

  it('dialog error/thiếu summary: dialogUnder44=null + FAIL', () => {
    const check = {
      route: '/to-chuc/nguoi-dung',
      viewport: 'desktop',
      status: 'error',
      error: 'opener.first.focus is not a function',
      dialogUnder44: null,
      // Summary dở dang còn sót khi lỗi sau lúc đo (vd Escape
      // hỏng) cũng không được tính thành dialogUnder44=0.
      summary: { under44: 0, dialog: { under44: 0 } },
    };
    const s = lib.summarizeSweep([row({ dialogCheck: check })], [check]);
    expect(s.byViewport.desktop.dialogUnder44).toBeNull();
    expect(s.byViewport.desktop.dialogMeasured).toBe(false);
    expect(s.byViewport.desktop.dialogChecksError).toBe(1);
    expect(s.verdict).toBe('FAIL');
  });

  it('không chạy dialog (--no-dialog): null chưa-đo, không bịa 0', () => {
    const s = lib.summarizeSweep([row()]);
    expect(s.byViewport.desktop.dialogUnder44).toBeNull();
    expect(s.byViewport.desktop.dialogMeasured).toBe(false);
    expect(s.byViewport.desktop.dialogChecks).toBe(0);
    // Verdict route vẫn PASS như dot2938 khi chủ động bỏ dialog.
    expect(s.verdict).toBe('PASS');
  });

  it('check không gắn được vào hàng route vẫn tính verdict', () => {
    // --routes subset không chứa route dialog: check truyền
    // riêng phải vào tổng hợp, không rơi mất thành PASS.
    const check = {
      route: '/to-chuc/nguoi-dung',
      viewport: 'mobile',
      status: 'fail',
      summary: { under44: 3, dialog: { under44: 3 } },
    };
    const s = lib.summarizeSweep(
      [row({ route: '/tu-dien', viewport: 'mobile' })],
      [check],
    );
    expect(s.byViewport.mobile.dialogUnder44).toBe(3);
    expect(s.verdict).toBe('FAIL');
  });

  it('CLI ghi dialogUnder44=null khi error và in chưa-đo', () => {
    expect(cli).toContain('dialogUnder44 = null');
    expect(cli).toContain('check.dialogUnder44 = check.summary.under44');
    expect(cli).toContain('summarizeSweep(routeResults, dialogChecks)');
    expect(cli).toContain('chưa-đo');
    // Vẫn không login/mật khẩu trong harness.
    for (const src of [cli, libSrc]) {
      expect(src.toLowerCase()).not.toContain('password');
    }
  });
});
