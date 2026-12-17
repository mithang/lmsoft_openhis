import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? tsxFiles(path)
      : path.endsWith('.tsx')
        ? [path]
        : [];
  });
}

describe('dot-252 RSC prefetch link nội dung Sett/CIS/PDS', () => {
  it('mọi <Link> ngoài Shell đều prefetch={false} (như nav dot-179)', () => {
    const offenders: string[] = [];
    let checked = 0;
    for (const app of ['web-sett', 'web-cis', 'web-pds']) {
      const srcDir = join(process.cwd(), '..', app, 'src');
      for (const file of tsxFiles(srcDir)) {
        if (file.endsWith('Shell.tsx')) continue;
        const src = readFileSync(file, 'utf8');
        for (const tag of src.match(/<Link\b[^>]*>/gs) ?? []) {
          checked += 1;
          if (!tag.includes('prefetch={false}')) {
            offenders.push(`${app}: ${tag.slice(0, 80)}`);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
