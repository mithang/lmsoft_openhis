import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2963 review168 slice4 X-34: repoint SSO/menu DB plan tai
 * cc463fc53, ma tran 460/461 chi con X-34 PARTIAL. Quy trinh 6
 * buoc: Planning (inventory SELECT read-only Sys_Module/
 * Sys_Auth_App/Sys_Application/Sys_App_Modules/Sys_ModuleButton/
 * Sys_ShortcutMenu + host config SSO) -> Review (senior tu
 * approve: script tach theo DB, mac dinh @Apply=0 chi SELECT,
 * chi dong :5233 moi doi, backup truoc update, menu giu path
 * tuong doi, khong insert/go dang ky app, host vendor Id=1 co
 * rieng mac dinh tat) -> Development (5 script x34-repoint*.sql
 * + docs/x34-sso-menu-repoint.md + test nay) -> Testing (dry-run
 * 5 script exit 0 moi target 0 dong, backup table khong bi tao;
 * targeted vitest + eslint) -> Review (dinh chinh gia dinh plan
 * cu: khong co app HOSP/shortcut HOSP tren DB demo) ->
 * Publishing (commit local cho parent; TUYET DOI khong ghi DB,
 * khong xoa MVC, khong merge/push/login). X-34 giu PARTIAL.
 * File nay co y khong chua literal ten cay goc de khong tang
 * freeze count 152.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const base = read('scripts/x34-repoint-base.sql');
const union = read('scripts/x34-repoint-union.sql');
const baseRollback = read('scripts/x34-repoint-base-rollback.sql');
const unionRollback = read('scripts/x34-repoint-union-rollback.sql');
const verify = read('scripts/x34-repoint-verify.sql');
const doc = read('docs/x34-sso-menu-repoint.md');
const allSql = [base, union, baseRollback, unionRollback, verify];

/** Bo comment block de assert chi tren SQL thuc thi. */
const code = (sql: string) => sql.replace(/\/\*[\s\S]*?\*\//g, '');

describe('dot2963 X-34 repoint SSO/menu: an toan mac dinh', () => {
  it('4 script ghi deu mac dinh @Apply=0 va RETURN truoc khi ghi', () => {
    for (const sql of [base, union, baseRollback, unionRollback]) {
      const c = code(sql);
      expect(c).toContain('DECLARE @Apply bit = 0;');
      expect(c).not.toContain('DECLARE @Apply bit = 1');
      const guard = c.indexOf('IF @Apply = 0');
      const firstWrite = Math.min(
        ...['INSERT INTO', 'UPDATE ', 'CREATE TABLE']
          .map((k) => c.indexOf(k))
          .filter((i) => i >= 0),
      );
      expect(guard).toBeGreaterThan(-1);
      expect(guard).toBeLessThan(firstWrite);
      expect(c.slice(guard, firstWrite)).toContain('RETURN;');
    }
  });

  it('khong DELETE/DROP/TRUNCATE/secret trong moi script', () => {
    for (const sql of allSql) {
      const c = code(sql).toUpperCase();
      expect(c).not.toMatch(/\bDELETE\b/);
      expect(c).not.toMatch(/\bDROP\b/);
      expect(c).not.toMatch(/\bTRUNCATE\b/);
      expect(c).not.toMatch(/PASSWORD|APPSECRET|CONNECTIONSTRING/);
    }
  });

  it('verify chi SELECT (khong UPDATE/INSERT/CREATE)', () => {
    const c = code(verify).toUpperCase();
    expect(c).not.toMatch(/\bUPDATE\b/);
    expect(c).not.toMatch(/\bINSERT\b/);
    expect(c).not.toMatch(/\bCREATE\b/);
    expect(c).toContain('REMAINING_5233');
  });

  it('@NextBaseUrl bi chan neu chua :5233 hoac thieu / cuoi', () => {
    for (const sql of [base, union]) {
      const c = code(sql);
      expect(c).toContain("DECLARE @NextBaseUrl varchar(256) = 'http://127.0.0.1:3533/';");
      expect(c).toContain("DECLARE @OldPortPattern varchar(20) = '%' + CHAR(58) + '5233%';");
      expect(c).toContain("IF @NextBaseUrl LIKE @OldPortPattern OR RIGHT(@NextBaseUrl, 1) <> '/'");
      expect(c).toContain('THROW 52963');
    }
  });
});

describe('dot2963 X-34 repoint: idempotent + backup truoc update', () => {
  it('moi UPDATE repoint deu co predicate :5233 (chay lai 0 dong)', () => {
    for (const sql of [base, union]) {
      const c = code(sql);
      const updates = c.split(/UPDATE dbo\./).slice(1);
      expect(updates.length).toBeGreaterThan(0);
      for (const u of updates) {
        const stmt = u.slice(0, u.indexOf(';'));
        expect(stmt).toContain('LIKE @OldPortPattern');
      }
    }
  });

  it('backup INSERT truoc UPDATE dau tien, NOT EXISTS chong ghi de', () => {
    for (const sql of [base, union]) {
      const c = code(sql);
      expect(c).toContain('dbo.X34_Repoint_Backup');
      expect(c.indexOf('INSERT INTO dbo.X34_Repoint_Backup')).toBeLessThan(
        c.indexOf('UPDATE dbo.'),
      );
      const inserts = c.split('INSERT INTO dbo.X34_Repoint_Backup').length - 1;
      const notExists = c.split('NOT EXISTS (SELECT 1 FROM dbo.X34_Repoint_Backup').length - 1;
      expect(inserts).toBeGreaterThan(0);
      expect(notExists).toBe(inserts);
    }
  });

  it('1 transaction + XACT_ABORT + CATCH rollback', () => {
    for (const sql of [base, union, baseRollback, unionRollback]) {
      const c = code(sql);
      expect(c).toContain('SET XACT_ABORT ON;');
      expect(c).toContain('BEGIN TRANSACTION;');
      expect(c).toContain('COMMIT TRANSACTION;');
      expect(c).toContain('IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;');
    }
  });

  it('rollback idempotent theo OldValue, khong backup thi no-op', () => {
    for (const sql of [baseRollback, unionRollback]) {
      const c = code(sql);
      expect(c).toContain("IF OBJECT_ID('dbo.X34_Repoint_Backup', 'U') IS NULL");
      const updates = c.split(/UPDATE s SET/).slice(1);
      expect(updates.length).toBeGreaterThan(0);
      for (const u of updates) {
        expect(u.slice(0, u.indexOf(';'))).toContain(
          "ISNULL(b.OldValue, '')",
        );
      }
    }
  });
});

describe('dot2963 X-34 repoint: dung bang/cot inventory', () => {
  it('base phu 5 bang, union phu module+shortcut, dung DB', () => {
    expect(code(base)).toContain('USE [NewtouchHIS_Base];');
    for (const t of [
      'Sys_Application',
      'Sys_Auth_App',
      'Sys_Module',
      'Sys_App_Modules',
      'Sys_ModuleButton',
    ]) {
      expect(base).toContain(t);
    }
    expect(code(union)).toContain('USE [Newtouch_Union];');
    expect(union).toContain('Sys_Module');
    expect(union).toContain('Sys_ShortcutMenu');
    // Bang backup cu portal khac: chi nhac trong comment, khong UPDATE.
    expect(code(union)).not.toContain('Sys_ShortcutMenubak');
  });

  it('host -> URL Next, menu/module bo origin giu path tuong doi', () => {
    expect(code(base)).toContain('SET Host = @NextBaseUrl');
    expect(code(base)).toContain('SET Domain = @NextBaseUrl');
    for (const sql of [base, union]) {
      expect(code(sql)).toContain(
        'SUBSTRING(UrlAddress, PATINDEX(@OldPortPattern, UrlAddress) + 5, 500)', 
      );
    }
    expect(code(union)).toContain(
      'SUBSTRING(MenuUrl, PATINDEX(@OldPortPattern, MenuUrl) + 5, 500)', 
    );
  });

  it('khong doi AppId, khong insert dang ky app, co Id=1 mac dinh tat', () => {
    for (const sql of allSql) {
      const c = code(sql);
      expect(c).not.toMatch(/SET AppId/);
      expect(c).not.toMatch(/INSERT INTO dbo\.Sys_Auth_App\b/);
      expect(c).not.toMatch(/INSERT INTO dbo\.Sys_Application\b/);
    }
    expect(code(base)).toContain('DECLARE @RepointApp1Host bit = 0;');
  });

  it('verify KEEP dang ky Next/BFF + menu portal', () => {
    for (const keep of ['His.NextJS', 'API.Manage', 'HIS.BaseAPI', 'HIS.SSO']) {
      expect(verify).toContain(`'${keep}'`);
    }
    expect(verify).toContain("AppId = 'newtouch.base.web'");
    expect(verify).toContain("AppId = 'BASE'");
  });
});

describe('dot2963 X-34 repoint: docs inventory + thu tu parent', () => {
  it('docs ghi so inventory that va dinh chinh gia dinh cu', () => {
    for (const needle of [
      '460/461',
      'không có Id `HOSP`',
      'không có AppId `HOSP`/`newtouch.base.web`',
      'BASE 13',
      'Sys_ShortcutMenubak',
      '61.172.179.30:18001',
      '/Login/UALogin',
      'SiteBaseHospWebHost',
      'AppAPIHostName',
      'no-op có chứng minh',
    ]) {
      expect(doc).toContain(needle);
    }
  });

  it('docs co thu tu parent 9 buoc va rollback', () => {
    for (const needle of [
      'Thứ tự parent chạy khi xóa MVC',
      'Dry-run',
      '@Apply=1',
      'remaining_5233=0',
      '461/461',
      'x34-repoint-*-rollback.sql',
    ]) {
      expect(doc).toContain(needle);
    }
  });
});
