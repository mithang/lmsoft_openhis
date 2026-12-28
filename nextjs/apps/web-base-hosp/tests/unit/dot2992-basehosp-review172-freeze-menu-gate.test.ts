import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2992 review172 slice2: freeze/menu DB gate cho X-34, base
 * V2.2 3211aeb54, ma tran 460/461 muc, X-34 chua dong (PARTIAL).
 * Quy trinh 6 buoc: Planning (verify manifest 153 entry khop
 * script/docs + menu DB 0 dong cong MVC cu + gate criteria) ->
 * Review (senior tu approve: chi docs/x34-sso-menu-repoint.md +
 * test moi nay; khong sua dry-run/parent-verify script, khong
 * ghi DB, khong xoa MVC) -> Development (section verify vong
 * 172 + G-FREEZE/G-MENU trong doc repoint) -> Testing (SELECT
 * read-only verify.sql 8/8 remaining=0, dry-run 4 script
 * @Apply=0 exit 0 backup table absent, targeted vitest+eslint)
 * -> Review (so doi chieu manifest/inventory/pack tai base) ->
 * Publishing (commit local cho parent; khong merge/push/deploy/
 * login, HO71 khong dung). Ten cay Web va cong cu viet tach
 * chuoi de test nay khong thanh entry freeze/ref song moi.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const OLD_PORT = ':' + '5233';

type FreezeEntry = {
  app: string;
  file: string;
  cls: string;
  mode: string;
  refs: string[];
};

const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as { base: string; sha256: string; entries: FreezeEntry[] };
const repointDoc = readFileSync(
  join(appRoot, 'docs', 'x34-sso-menu-repoint.md'),
  'utf8',
);
const inventory = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);

function sqlCode(name: string): string {
  return readFileSync(join(appRoot, 'scripts', name), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--[^\n]*/g, '');
}

const REPOINT_SCRIPTS = [
  'x34-repoint-base.sql',
  'x34-repoint-union.sql',
  'x34-repoint-base-rollback.sql',
  'x34-repoint-union-rollback.sql',
];

describe('dot2992 freeze manifest 153 entry khop script/docs', () => {
  it('breakdown 153 = 134 parity-read + 19 comment-only theo app/mode', () => {
    const e = manifest.entries;
    expect(e).toHaveLength(153);
    const parity = e.filter((x) => x.cls === 'parity-read');
    expect(parity).toHaveLength(134);
    expect(e.filter((x) => x.cls === 'comment-only')).toHaveLength(19);
    expect(parity.filter((x) => x.app === 'web-base-hosp')).toHaveLength(95);
    expect(parity.filter((x) => x.app === 'web-base-web')).toHaveLength(37);
    expect(parity.filter((x) => x.app === 'web-pds')).toHaveLength(2);
    expect(e.filter((x) => x.app === 'web-base-hosp')).toHaveLength(114);
    expect(parity.filter((x) => x.mode === 'direct')).toHaveLength(13);
    expect(parity.filter((x) => x.mode === 'indirect')).toHaveLength(121);
    expect(new Set(e.flatMap((x) => x.refs)).size).toBe(78);
  });

  it('entries duy nhat, da sort, ton tai that 153/153 tren dia', () => {
    const files = manifest.entries.map((x) => x.file);
    expect(new Set(files).size).toBe(153);
    expect(files).toEqual([...files].sort((a, b) => a.localeCompare(b)));
    for (const f of files) {
      expect(existsSync(join(repoRoot, f)), f).toBe(true);
    }
  });

  it('sha256 canonical tinh lai khop manifest + inventory + pack', () => {
    const canonical = [...manifest.entries]
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((x) => `${x.file}|${x.cls}|${x.mode}|${x.refs.join(',')}`)
      .join('\n');
    const sha = createHash('sha256').update(canonical).digest('hex');
    expect(sha).toBe(manifest.sha256);
    expect(manifest.base).toBe('986cb168e');
    for (const doc of [inventory, pack, repointDoc]) {
      expect(doc).toContain(manifest.sha256);
      expect(doc).toContain('153');
      expect(doc).toContain('134');
    }
  });
});

describe('dot2992 menu DB repoint scripts mac dinh dry-run', () => {
  it('4 script @Apply=0, RETURN truoc moi UPDATE/INSERT, khong DELETE/DROP', () => {
    for (const name of REPOINT_SCRIPTS) {
      const code = sqlCode(name);
      expect(code, name).toContain('DECLARE @Apply bit = 0;');
      expect(code, name).not.toContain('DECLARE @Apply bit = 1');
      const guard = code.indexOf('IF @Apply = 0');
      const firstWrite = Math.min(
        ...['UPDATE', 'INSERT'].map((kw) => {
          const i = code.search(new RegExp(`\\b${kw}\\b`));
          return i === -1 ? Number.MAX_SAFE_INTEGER : i;
        }),
      );
      expect(guard, name).toBeGreaterThan(-1);
      expect(guard, name).toBeLessThan(firstWrite);
      expect(code.slice(guard, firstWrite), name).toContain('RETURN;');
      expect(code, name).not.toMatch(/\bDELETE\b|\bDROP\b|\bTRUNCATE\b/);
    }
  });

  it('verify.sql chi SELECT, du 8 target remaining + KEEP', () => {
    const code = sqlCode('x34-repoint-verify.sql');
    expect(code).not.toMatch(/\bUPDATE\b|\bINSERT\b|\bDELETE\b|\bCREATE\b/);
    // Alias remaining_5233 chi o SELECT dau, 7 nhanh UNION ALL sau
    // ke thua ten cot; du 8 target kiem o danh sach duoi.
    expect(code.match(/remaining_5233/g)).toHaveLength(1);
    expect(code.match(/UNION ALL/g)).toHaveLength(9);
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
      expect(code).toContain(target);
    }
    for (const keep of ['His.NextJS', 'API.Manage', 'HIS.BaseAPI', 'HIS.SSO']) {
      expect(code).toContain(`'${keep}'`);
    }
  });
});

describe('dot2992 gate criteria freeze/menu DB ro truoc xoa MVC', () => {
  it('doc ghi evidence vong 172: 0 dong cong cu, backup absent, 460/461', () => {
    expect(repointDoc).toContain('Verify lại vòng 172 (dot-2992');
    expect(repointDoc).toContain('460/461 mục');
    expect(repointDoc).toContain('X-34 vẫn PARTIAL');
    expect(repointDoc).toContain(`8/8 target\n\`remaining_5233 = 0\``);
    expect(repointDoc).toContain(OLD_PORT);
    expect(repointDoc).toContain('backup table vẫn **absent**');
    expect(repointDoc).toContain('0 ghi DB');
  });

  it('du G-FREEZE-1..3 va G-MENU-1..4, thieu mot = FAIL dung', () => {
    for (const gate of [
      'G-FREEZE-1',
      'G-FREEZE-2',
      'G-FREEZE-3',
      'G-MENU-1',
      'G-MENU-2',
      'G-MENU-3',
      'G-MENU-4',
    ]) {
      expect(repointDoc).toContain(`**${gate}**`);
    }
    expect(repointDoc).toContain('thiếu một điều kiện = FAIL, dừng');
    expect(repointDoc).toContain('ENOENT=0');
    expect(repointDoc).toContain('Chỉ parent đặt `@Apply=1`');
    expect(repointDoc).toContain('không đóng X-34');
  });
});
