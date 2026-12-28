import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3000 review173 slice1 X-34 REPOINT atomic mobile/nginx,
 * base V2.2 56b6f4ed8, ma tran 460/461 muc chi con X-34
 * PARTIAL, vong 173. Quy trinh 6 buoc: Planning (ra r172
 * dot-2993 da phan loai REPOINT mobile dotNetPort + nginx
 * comment, consumer runtime 0, parent thuc thi atomic) ->
 * Review (senior tu approve: type dotNetPort optional, go
 * gia tri base + comment, bo comment nginx, giu apiPort
 * 5333 + 8 module khac; KHONG xoa MVC, khong dung dry-run
 * script/evaluator/freeze/launcher/Shell/HO71 - parent cap
 * nhat needle dry-run cung merge) -> Development (mobile +
 * nginx + test modules + muc docs r173 + lock nay) ->
 * Testing (FAIL-on-base truoc, targeted vitest lock, jest
 * modules mobile, eslint/tsc mobile, khong build RAM thap)
 * -> Review (grep 0 ref cong Web MVC cu trong mobile src +
 * nginx; 8 module + api giu nguyen) -> Publishing (commit
 * local cho parent; khong merge/push/xoa MVC/deploy/login).
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const read = (...parts: string[]) => readFileSync(join(repoRoot, ...parts), 'utf8');
const oldPort = '52' + '33';

describe('dot3000 X-34 REPOINT r173: mobile + nginx khong con cong Web MVC cu', () => {
  it('type dotNetPort optional, base go gia tri giu apiPort 5333', () => {
    const modules = read('nextjs/apps/mobile/src/lib/modules.ts');
    expect(modules).toContain('dotNetPort?: number');
    expect(modules).not.toContain('dotNetPort: number');
    const base = read('nextjs/apps/mobile/src/features/base/module.ts');
    expect(base).not.toContain(oldPort);
    expect(base).not.toContain('dotNetPort');
    expect(base).toContain('apiPort: 5333');
  });

  it('8 module khac giu nguyen dotNetPort, test modules khoa base undefined', () => {
    const keep: Record<string, number> = {
      cis: 5234, pds: 5237, herp: 5236, emr: 5235,
      mrms: 5232, or: 5231, mrqc: 5220, sett: 5221,
    };
    for (const [id, port] of Object.entries(keep)) {
      const src = read(`nextjs/apps/mobile/src/features/${id}/module.ts`);
      expect(src).toContain(`dotNetPort: ${port}`);
    }
    const test = read('nextjs/apps/mobile/src/lib/__tests__/modules.test.ts');
    expect(test).not.toContain(oldPort);
    expect(test).toContain("byId['base']?.dotNetPort).toBeUndefined()");
    expect(test).toContain("byId['base']?.apiPort).toBe(5333)");
    for (const [id, port] of Object.entries(keep)) {
      expect(test).toContain(`byId['${id}']?.dotNetPort).toBe(${port})`);
    }
  });

  it('nginx bo comment cong cu, upstream that giu nguyen', () => {
    const nginx = read('proxy/nginx.conf');
    expect(nginx).not.toContain(oldPort);
    expect(nginx).toContain('upstream dotnet_sso { server 127.0.0.1:5208; }');
    expect(nginx).toContain('upstream dotnet_mrqc { server 127.0.0.1:5220; }');
    expect(nginx).toContain('upstream next_sample { server 127.0.0.1:3000; }');
  });

  it('docs x34 co muc r173 dot-3000 ghi REPOINT da thuc thi', () => {
    const docs = readFileSync(join(appRoot, 'docs/x34-deletion-inventory.md'), 'utf8');
    expect(docs).toContain('r173 (dot-3000)');
    expect(docs).toContain('REPOINT mobile/nginx da thuc thi');
  });
});
