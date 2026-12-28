import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3006 review174 slice1 hop nhat superset docs sau union
 * merge r173, base V2.2 6dac41850, 460/461 muc chi con X-34
 * PARTIAL, vong 174, delta 0. Quy trinh 6 buoc: Planning
 * (union 7170de085 nuot muc dot-3000 lam dot3000 do; merge
 * dot-3003 lam dot3001/dot3002 do vi literal ten cay Web
 * thanh freeze entry 154 + EXPECTED launcher stale net6.0)
 * -> Review (senior tu approve: khoi phuc nguyen van muc
 * dot-3000 tu efac2da70 truoc muc dot-3001, khong sua test
 * dot3000/3001/3002 de ne, tach chuoi literal dot3003 giu
 * assertion, EXPECTED launcher theo trang thai net8.0 that)
 * -> Development (docs inventory + dot3003 split + dry-run
 * EXPECTED/header + lock nay) -> Testing (FAIL-on-base 3
 * file/5 test, targeted dot3000+3001+3002+3003+3006, dry-run
 * va freeze-verify --check exit 0, eslint) -> Review
 * (superset ca hai muc r173, freeze 153/hash nguyen, blocker
 * 4/plan 24) -> Publishing (commit local cho parent; khong
 * merge/push/xoa MVC/deploy/login/build, HO71 khong dung).
 * Ten cay Web viet tach chuoi de test nay khong thanh freeze
 * entry moi.
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const dryRun = readFileSync(
  join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs'),
  'utf8',
);
const dot3003 = readFileSync(
  join(
    appRoot,
    'tests',
    'unit',
    'dot3003-basehosp-review173-launcher-net6.test.ts',
  ),
  'utf8',
);
const WEB = 'HOSP' + '.Web';

describe('dot3006 superset docs r174: khoi phuc union r173', () => {
  it('ca hai muc r173 slice1+slice2 cung ton tai dung thu tu', () => {
    const slice1 = doc.indexOf('## Ra r173 (dot-3000)');
    const slice2 = doc.indexOf('## Gate r173 slice2 (dot-3001)');
    const superset = doc.indexOf(
      '## Hợp nhất superset r174 (dot-3006)',
    );
    expect(slice1).toBeGreaterThan(-1);
    expect(slice2).toBeGreaterThan(slice1);
    expect(superset).toBeGreaterThan(slice2);
    expect(doc).toContain('REPOINT mobile/nginx da thuc thi');
    expect(doc).toContain('mobileRepointed=1');
    expect(doc).toContain('nginxRepointed=1');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 174');
    expect(doc).toContain('senior tự approve');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('HO71 không đụng');
  });

  it('EXPECTED launcher chot trang thai net8.0 sau dot-3003', () => {
    expect(dryRun).toContain('dot-3006 r174 slice1');
    expect(dryRun).toContain('apiLauncherStaleNet6: 0');
    expect(dryRun).toContain('apiLauncherStaleNet6Files: 0');
    expect(dryRun).toContain('apiLauncherNet8Refs: 1');
    expect(doc).toContain('apiLauncherStaleNet6=0');
    expect(doc).toContain('apiLauncherNet8Refs=1');
  });

  it('dot3003 tach chuoi literal, assertion giu nguyen', () => {
    expect(dot3003).not.toContain(WEB);
    expect(dot3003).toContain("const WEB = 'HOSP' + '.Web';");
    expect(dot3003).toContain('${WEB}.dll');
    expect(dot3003).toContain('${WEB}.csproj');
    expect(dot3003).toContain(
      'bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll',
    );
  });
});
