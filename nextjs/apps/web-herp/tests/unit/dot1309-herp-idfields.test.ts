import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1309 (W136 §3.2–3.4): khóa dòng FE phải trỏ đúng property VO backend.
 * VO danh sách không có `Id`/`sldId`/`proId` nên key cũ gửi param rỗng.
 * Tên param request (detailParam) giữ nguyên vì backend nhận đúng tên đó,
 * chỉ nguồn giá trị (idField / params.ids) đổi sang khóa thật của VO.
 */
const appRoot = process.cwd();
const repoRoot = join(appRoot, '..', '..', '..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const voDir = 'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity';

describe('dot-1309 Herp idField đúng khóa VO', () => {
  it('dieu-chinh-gia: ids lấy từ wztjId ×2, không còn ids Id', () => {
    const s = readApp('src/app/dieu-chinh-gia/page.tsx');
    expect(s.match(/ids: 'wztjId'/g)).toHaveLength(2);
    expect(s).not.toContain("ids: 'Id'");
    const vo = readRepo(`${voDir}/V_PriceAdjustmentInfoEntity.cs`);
    expect(vo).toContain('public string wztjId { get; set; }');
    expect(vo).not.toMatch(/public \w+\?? Id \{ get; set; \}/);
  });

  it('kho/cap-phat: idField sldh, detailParam giữ sldId (tên param backend)', () => {
    const s = readApp('src/app/kho/cap-phat/page.tsx');
    expect(s).toContain("idField: 'sldh'");
    expect(s).toContain("detailParam: 'sldId'");
    expect(s).not.toContain("idField: 'sldId'");
    expect(s).not.toContain("idField: 'Id'");
    const vo = readRepo(`${voDir}/V_ApplyBillInfoEntity.cs`);
    expect(vo).toContain('public string sldh { get; set; }');
    expect(vo).not.toContain('public string sldId');
    expect(vo).not.toMatch(/public \w+\?? Id \{ get; set; \}/);
  });

  it('kho/ton-kho: idField productId, detailParam giữ proId (backend nhận proId/productId)', () => {
    const s = readApp('src/app/kho/ton-kho/page.tsx');
    expect(s).toContain("idField: 'productId'");
    expect(s).toContain("detailParam: 'proId'");
    expect(s).not.toContain("idField: 'proId'");
    expect(s).not.toContain("idField: 'Id'");
    const vo = readRepo(`${voDir}/V_ProductStorageEntity.cs`);
    expect(vo).toContain('public string productId { get; set; }');
    expect(vo).not.toContain('public string proId');
    expect(vo).not.toMatch(/public \w+\?? Id \{ get; set; \}/);
  });
});
