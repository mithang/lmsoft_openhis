import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('dot-227 CIS mobile overflow', () => {
  it('clips workspace horizontal overflow while table keeps its own scroll frame', () => {
    const src = readFileSync('src/components/CisWorkspace.tsx', 'utf8');
    expect(src).toContain('className="mt-4 min-w-0 max-w-full overflow-x-clip"');
    expect(src).toContain('className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-white"');
  });
});
