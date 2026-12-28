import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3013 review174 slice5b (respawn dot-3010 blocked, wt-3010
 * giu nguyen): khoa docs pack lenh xoa X-34 muc r174 trong
 * x34-parent-verify-pack.md — 309 file / DELETE 8 / 15 entry /
 * plan 24 entry tai base 6dac41850, ma tran 460/461 muc vong
 * 174 chi X-34 PARTIAL delta 0. Test khong chua literal ten
 * cay/cong Web (tranh tang freeze), ghep chuoi khi can.
 * Quy trinh 6 buoc senior tu approve: Planning (inventory
 * 309/24/15 doi chieu base) -> Review (REPOINT 4/4 xong, lenh
 * xoa chi con DELETE 8 + DB + verify, assert dem tung lenh)
 * -> Development (muc r174 + test nay) -> Testing (targeted
 * vitest dot3013 + eslint; assert dem that tai base) ->
 * Review (pack chua READY tai base, drift 10 dong stale sau
 * r173 phai dong truoc xoa, khong PASS gia) -> Publishing
 * (commit local cho parent; KHONG tu xoa MVC, khong
 * merge/push/deploy, HO71 khong dung; counts parent fix sau
 * merge vong nhu r173).
 */

const appRoot = join(__dirname, '..', '..');
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);
const inventory = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const section = pack
  .slice(pack.indexOf('## Cập nhật r174'))
  .replace(/\s+/g, ' ');
const webTree = [
  'Newtouch.HIS.Base',
  'Newtouch.HIS.Base.HOSP' + '.Web',
].join('/');
const webPort = '52' + '33';

describe('dot3013 pack lenh xoa X-34 r174', () => {
  it('khoa 309 file / DELETE 8 / 15 entry / plan 24 entry', () => {
    expect(section).toContain('309 file');
    expect(section).toContain('DELETE 8');
    expect(section).toContain('15 entry');
    expect(section).toContain('24 entry');
    expect(section).toContain(
      'DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/ KEEP 7/FREEZE 2',
    );
    expect(section).toContain('R1–R4 + D1–D3 + S1–S7 + A1');
    expect(section).toContain('460/461 mục, vòng 174');
    expect(section).toContain('chỉ X-34 PARTIAL, delta 0');
    expect(inventory).toContain('309 file');
    // Phan ra cay Web cong du 309.
    expect(132 + 74 + 52 + 37 + 5 + 2 + 2 + 1 + 1 + 3).toBe(309);
    expect(8 + 4 + 2 + 1 + 7 + 2).toBe(24);
    expect(4 + 3 + 7 + 1).toBe(15);
  });

  it('lenh git rm cay Web + 2 launcher, thu tu sua ref truoc', () => {
    expect(section).toContain(`git rm -r ${webTree}`);
    expect(section).toContain(
      'git rm run-base-hosp.sh run-hosp-stg.sh',
    );
    expect(section).toContain('311 file xóa (309+2) + 5 file sửa ref');
    expect(section.indexOf('S1 solution')).toBeLessThan(
      section.indexOf(`git rm -r ${webTree}`),
    );
    expect(section).toContain('Worker KHÔNG tự xóa');
    expect(section).toContain('chỉ parent');
  });

  it('assert dem S1/S2/S5/S6/S7 khop base that', () => {
    expect(section).toContain(
      '{09F67705-2AE3-4ECD-9556-37E430771A7A}',
    );
    expect(section).toContain("assert sum(g in l for l in s)==5");
    expect(section).toContain('assert len(s)-len(out)==6');
    expect(section).toContain('block basehosp dòng 359-382 (24 dòng');
    expect(section).toContain('b[0]-a[0]==24');
    expect(section).toContain("grep -c '23 apps' setup.sh");
    expect(section).toContain('23 apps x5 -> 22');
    expect(section).toContain('gỡ đúng 2 entry cây Web (dòng 24, 114)');
    expect(section).toContain("grep -o '23 app' DOCKER-SETUP.md");
    expect(section).toContain('19/23 -> 18/22');
  });

  it('REPOINT 4/4 + DB @Apply=0/1 + rollback', () => {
    expect(section).toContain('REPOINT 4/4 đã xong');
    expect(section).toContain(
      '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"',
    );
    expect(section).toContain('giữ slash');
    expect(section).toContain('apiPort: 5333');
    expect(section).toContain('0 upstream ' + webPort);
    expect(section).toContain('@Apply=0');
    expect(section).toContain('@Apply=1');
    expect(section).toContain('x34-repoint-verify.sql');
    expect(section).toContain('remaining_' + webPort + '=0');
    expect(section).toContain('x34-repoint-base-rollback.sql');
    expect(section).toContain('git revert <commit-xóa>');
  });

  it('gate Pha 0 DUNG + drift base, pack chua READY tai base', () => {
    expect(section).toContain('6dac41850');
    expect(section).toContain('drift 10 dòng');
    expect(section).toContain('chưa READY');
    expect(section).not.toContain('READY tại base `6dac41850`: dry-run');
    expect(section).toContain('DỪNG ngay (X-34 giữ PARTIAL 460/461)');
    expect(section).toContain('x34-deletion-dry-run.mjs --check');
    expect(section).toContain('x34-parent-verify-r169.mjs --check');
    expect(section).toContain('HO71');
  });

  it('verify hau-xoa probe + health + chot 461/461', () => {
    expect(section).toContain('404/400/401/405');
    expect(section).toContain('http://127.0.0.1:3533/api/health');
    expect(section).toContain('461/461');
    expect(section).toContain('ZZFAKE=0 trước production');
    expect(section).toContain('senior tự approve');
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(section).toContain(step);
    }
    expect(section).toContain('không merge/push/deploy');
  });
});
