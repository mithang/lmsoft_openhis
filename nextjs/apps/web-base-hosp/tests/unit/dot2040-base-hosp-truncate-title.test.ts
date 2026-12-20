import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2040: tên BN trong ô giường truncate cắt im lặng — title hiện đủ tên.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2040 web-base-hosp truncate title', () => {
  it('span tên BN truncate có title đầy đủ', () => {
    const s = read('src/components/WardBedClient.tsx');
    expect(s).toContain(
      '<span className="mt-1 block truncate text-sm text-slate-700" title={displayText(cell.xm)}>',
    );
  });
});
