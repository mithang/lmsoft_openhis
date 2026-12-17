import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-238: cấp kho không bị độ sâu cây ghi đè; SELECT đủ py/parentId. */
const root = join(process.cwd(), '..', '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('dot-238 Herp warehouse level', () => {
  it('TreeGridJson giữ level nghiệp vụ, độ sâu vào treeLevel', () => {
    const s = read('Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Core/TreeModels.cs');
    expect(s).toContain('row["treeLevel"] = level;');
    expect(s).toContain('if (row["level"] == null) row["level"] = level;');
  });
  it('QueryWarehouseInfo SELECT py + parentId', () => {
    const s = read('Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Warehouse/WarehouseDmnService.cs');
    expect(s).toContain('kfw.py, kfw.parentId');
  });
});
