import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3012 review174 slice3b X-34 db-menu: base 6dac41850,
 * 460/461 muc vong 174, chi X-34 PARTIAL. Quy trinh 6 buoc:
 * Planning (PENDING G3-db-menu con URL production + G-MENU
 * tren DB dich) -> Review senior tu approve (gate xoa MVC
 * xet DB hien hanh: 8/8 remaining = 0, dry-run 0 dong,
 * backup absent, 0 ghi nen repoint no-op co chung minh;
 * DB production that van G-MENU-1..4 + @Apply=1 khi
 * go-live, khong PASS gia) -> Development (evaluator
 * dbRepointReady true + docs + test nay) -> Testing (SQL
 * read-only slice3 + targeted + eslint + evaluator chi-doc)
 * -> Review (van NOT_READY: freeze/api/drift con) ->
 * Publishing (commit local cho parent; khong merge/push/
 * xoa MVC/ghi DB, khong tu promote, HO71 khong dung).
 * File nay + script khong chua literal ten cay/cuong Web.
 */

const appRoot = join(__dirname, '..', '..');
const read = (...parts: string[]) =>
  readFileSync(join(appRoot, ...parts), 'utf8');
const doc = read('docs', 'x34-parent-verify-r169.md');
const pack = read('docs', 'x34-parent-verify-pack.md');
const menu = read('docs', 'x34-sso-menu-repoint.md');
const scriptSrc = read('scripts', 'x34-parent-verify-r169.mjs');
const testSrc = read(
  'tests',
  'unit',
  'dot3012-basehosp-review174-db-menu.test.ts',
);
const needle = ['HOSP', 'Web'].join('.');
const webPort = String(5200 + 33);

const repointScripts = [
  'x34-repoint-base.sql',
  'x34-repoint-union.sql',
  'x34-repoint-base-rollback.sql',
  'x34-repoint-union-rollback.sql',
];

interface Gate {
  id: string;
  status: string;
  detail: string;
}
interface Result {
  verdict: string;
  gates: Gate[];
  blockers: string[];
}

async function loadModule(): Promise<{
  evaluateReadiness: (input: Record<string, unknown>) => Result;
}> {
  const scriptPath = join(
    appRoot,
    'scripts',
    'x34-parent-verify-r169.mjs',
  );
  return (await import(pathToFileURL(scriptPath).href)) as never;
}

const readyInput = {
  matrixPass: 460,
  matrixTotal: 461,
  onlyX34Partial: true,
  dryRunExit: 0,
  drift: [],
  planEntries: 24,
  planGuardViolations: 0,
  freezeParityRead: 134,
  freezeManifestMatches: true,
  freezeDone: true,
  uaLoginNextReady: true,
  slashTokenStripped: true,
  ssoHostValue: 'http://127.0.0.1:3533/',
  tileRepointed: true,
  liveTilePass: true,
  dbRepointReady: true,
  apiBaselinePass: true,
};

describe('dot3012 X-34 db-menu r174', () => {
  it('script/test khong chua literal ten cay/cuong Web', () => {
    expect(scriptSrc).not.toContain(needle);
    expect(testSrc).not.toContain(needle);
    expect(scriptSrc).not.toContain(webPort);
    expect(testSrc).not.toContain(webPort);
  });

  it('SQL repoint/rollback mac dinh @Apply=0, RETURN truoc ghi', () => {
    for (const name of repointScripts) {
      const sql = read('scripts', name);
      expect(sql).toContain('DECLARE @Apply bit = 0');
      const dryRun = sql.indexOf('IF @Apply = 0');
      const ret = sql.indexOf('RETURN;', dryRun);
      expect(dryRun).toBeGreaterThan(-1);
      expect(ret).toBeGreaterThan(dryRun);
      const firstWrite = sql.search(/^\s*(UPDATE|INSERT INTO|DELETE)\b/m);
      if (firstWrite > -1) expect(ret).toBeLessThan(firstWrite);
    }
  });

  it('verify SQL chi SELECT, du 8 target remaining', () => {
    const sql = read('scripts', 'x34-repoint-verify.sql');
    expect(sql).not.toMatch(/\b(UPDATE|INSERT|DELETE)\b/i);
    for (const target of [
      'Base.Sys_Application.Host',
      'Base.Sys_Auth_App.Host',
      'Base.Sys_Auth_App.Domain',
      'Base.Sys_Module.UrlAddress',
      'Base.Sys_App_Modules.ModuPath',
      'Base.Sys_ModuleButton.UrlAddress',
      'Union.Sys_Module.UrlAddress',
      'Union.Sys_ShortcutMenu.MenuUrl',
    ]) {
      expect(sql).toContain(target);
    }
  });

  it('evaluator CLI dbRepointReady true theo bang chung r174', () => {
    expect(scriptSrc).toContain('dbRepointReady: true');
    expect(scriptSrc).toContain('dot-3012 r174');
    expect(scriptSrc).not.toContain('dbRepointReady: false');
  });

  it('gate G3-db-menu PASS ghi ro pham vi + production re-run', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness(readyInput);
    const gate = result.gates.find((g) => g.id === 'G3-db-menu');
    expect(gate?.status).toBe('PASS');
    expect(gate?.detail).toContain('8/8');
    expect(gate?.detail).toContain('0 ghi');
    expect(gate?.detail).toContain('G-MENU-1..4');
    expect(gate?.detail).toContain('go-live');
  });

  it('dbRepointReady false van PENDING, khong PASS gia', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      dbRepointReady: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual(['G3-db-menu:PENDING']);
  });

  it('docs r174: 8/8, 0 ghi, pham vi production, NOT_READY', () => {
    expect(doc).toContain('Cập nhật r174 (dot-3012, base `6dac41850`)');
    expect(doc).toContain('460/461 mục, vòng 174');
    expect(doc).toContain(`8/8 target \`remaining_${webPort} = 0\``);
    expect(doc).toContain('G-MENU-1..4');
    expect(doc).toContain('NOT_READY');
    expect(pack).toContain('Đính chính r174 (dot-3012, base `6dac41850`');
    expect(pack).toContain('PASS theo phạm vi DB hiện hành');
    expect(menu).toContain('Verify lại vòng 174 (dot-3012');
    expect(menu).toContain(`8/8 target \`remaining_${webPort} = 0\``);
    expect(menu).toContain('backup');
    expect(menu).toContain('go-live');
  });
});
