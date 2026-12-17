import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-239: TreeGridJson PDS khong ghi de level nghiep vu cua entity. */
const root = join(process.cwd(), '..', '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('dot-239 PDS tree level', () => {
  it('do sau cay vao treeLevel, level chi gan khi entity khong co', () => {
    const s = read('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Common/TreeModels.cs');
    expect(s).toContain('row["treeLevel"] = level;');
    expect(s).toContain('if (row["level"] == null) row["level"] = level;');
    expect(s).not.toContain('\n                row["level"] = level;');
  });
});
