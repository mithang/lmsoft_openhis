import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  INVENTORY_COUNT,
  MATRIX_STATUS_SNAPSHOT_R78,
} from '@/lib/inventory-count';

/**
 * dot-2534 review79 slice1 (X-29/X-30): chốt định nghĩa đếm ma trận
 * verify386 = 538 mục = 502 dòng action (A001–A502) + 36 cross-cutting
 * (X-01–X-36); 502 = 358 signature public khai báo unique (class+action,
 * mọi return type, gồm hook OprBeforeSave) + 144 action kế thừa theo
 * định nghĩa ma trận. Test recount thật từ code .NET + Next.js (không
 * chép số): signature parse 72 file *Controller.cs HOSP.Web, page/route
 * đếm file, allowlist đếm khóa. ROUTE-INVENTORY/README/package.json
 * phải hiện hành cùng số — code/docs đổi lệch nhau thì FAIL có chủ
 * đích. Ảnh chụp trạng thái r78 (393/124/1/4/16) chỉ khóa chuỗi docs,
 * promote vẫn do parent ghi vào ma trận ngoài repo.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const webRoot = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const inventory = readFileSync(join(appRoot, 'ROUTE-INVENTORY.md'), 'utf8');
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8'));

function countFiles(dir: string, name: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name), name);
    else if (entry.name === name) total += 1;
  }
  return total;
}

function controllerFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...controllerFiles(full));
    else if (entry.name.endsWith('Controller.cs')) out.push(full);
  }
  return out;
}

describe('dot-2534 chốt định nghĩa đếm 538 = 502 + 36 (X-29/X-30)', () => {
  it('số học định nghĩa: 358 + 144 = 502; 502 + 36 = 538', () => {
    expect(
      INVENTORY_COUNT.declaredSignatures + INVENTORY_COUNT.inheritedActions,
    ).toBe(INVENTORY_COUNT.actionRows);
    expect(INVENTORY_COUNT.actionRows + INVENTORY_COUNT.crossCutting).toBe(
      INVENTORY_COUNT.matrixTotal,
    );
    expect(INVENTORY_COUNT.matrixTotal).toBe(538);
    expect(INVENTORY_COUNT.actionRows).toBe(502);
    expect(INVENTORY_COUNT.crossCutting).toBe(36);
  });

  it('recount signature .NET thật: 387 thô → 358 unique, 353 IAction/Json + 5 khác', () => {
    const files = controllerFiles(webRoot);
    expect(files).toHaveLength(INVENTORY_COUNT.controllerFiles);
    const raw: Array<[string, string, string]> = [];
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      const cls = /class\s+(\w+Controller)\b/.exec(src)?.[1] ?? '';
      const re =
        /public\s+(?:virtual\s+|override\s+|async\s+|static\s+|sealed\s+|new\s+)*([\w<>[\],]+(?:\s*,\s*[\w<>[\]]+)*)\s+(\w+)\s*\([^)]*\)\s*\{/g;
      for (const m of src.matchAll(re)) {
        if (m[2] === cls) continue;
        raw.push([cls, m[2], m[1].trim()]);
      }
    }
    expect(raw).toHaveLength(INVENTORY_COUNT.rawSignatures);
    const unique = new Set(raw.map(([c, a]) => `${c}/${a}`));
    expect(unique.size).toBe(INVENTORY_COUNT.declaredSignatures);
    const iaj = new Set(
      raw
        .filter(([, , r]) => r === 'IActionResult' || r === 'JsonResult')
        .map(([c, a]) => `${c}/${a}`),
    );
    expect(iaj.size).toBe(INVENTORY_COUNT.iactionJsonSignatures);
    const others = [...new Set(raw.filter(([, , r]) => r !== 'IActionResult' && r !== 'JsonResult').map(([c, a]) => `${c}/${a}`))].sort();
    expect(others).toEqual([...INVENTORY_COUNT.nonIactionJsonSignatures].sort());
    expect(iaj.size + others.length).toBe(unique.size);
  });

  it('recount Next.js thật: page/route/allowlist khớp hằng số + docs', () => {
    const pages = countFiles(join(appRoot, 'src', 'app'), 'page.tsx');
    const routes = countFiles(join(appRoot, 'src', 'app'), 'route.ts');
    const read = Object.keys(BASE_READ_ACTIONS).length;
    const write = Object.keys(BASE_WRITE_ACTIONS).length;
    expect(pages).toBe(INVENTORY_COUNT.pages);
    expect(routes).toBe(INVENTORY_COUNT.bffRoutes);
    expect(read).toBe(INVENTORY_COUNT.allowlistRead);
    expect(write).toBe(INVENTORY_COUNT.allowlistWrite);
    expect(read + write).toBe(INVENTORY_COUNT.allowlistTotal);
    expect(inventory).toContain(`**${pages}** \`page.tsx\``);
    expect(inventory).toContain(`**${routes}** \`route.ts\``);
    expect(readme).toContain(`**${pages} page**`);
    expect(readme).toContain(`Allowlist BFF ${read + write} action`);
  });

  it('ảnh chụp trạng thái r78 cộng đủ 538 và docs ghi đúng, không còn r74', () => {
    const s = MATRIX_STATUS_SNAPSHOT_R78;
    expect(s.pass + s.partial + s.stub + s.missing + s.blocked).toBe(538);
    const line = `${s.pass} PASS / ${s.partial} PARTIAL / ${s.stub} STUB / ${s.missing} MISSING / ${s.blocked} BLOCKED`;
    for (const doc of [inventory, readme]) {
      expect(doc.replace(/[\s>]+/g, ' ')).toContain(line);
      expect(doc).not.toContain('387 PASS / 130 PARTIAL');
    }
  });

  it('docs ghi định nghĩa chốt + script đếm, lịch sử 356/500 vẫn superseded', () => {
    expect(inventory).toContain('538 mục');
    expect(inventory).toContain('358 signature public khai báo');
    expect(inventory).toContain('144 action kế thừa');
    expect(inventory).toContain('scripts/count-inventory.mjs');
    expect(inventory).toContain('356 khai báo + 144 kế thừa = 500');
    expect(existsSync(join(appRoot, 'scripts', 'count-inventory.mjs'))).toBe(true);
    expect(pkg.scripts['count:inventory']).toBe(
      'node scripts/count-inventory.mjs',
    );
  });

  it('package.json description hiện hành, không còn đợt 4/BLOCKED stale', () => {
    expect(pkg.description).toContain('538');
    expect(pkg.description).toContain('502');
    expect(pkg.description).not.toContain('đợt 4');
    expect(pkg.description).not.toContain('BLOCKED-JWT');
    expect(pkg.description).not.toContain('BLOCKED-NO-API');
    expect(pkg.description).not.toContain('phạm vi hạn chế');
  });
});
