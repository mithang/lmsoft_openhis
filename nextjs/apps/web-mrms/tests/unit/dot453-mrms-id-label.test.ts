import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-453: cột MRMS không còn hiện nhãn kỹ thuật "Id"; chỉ đổi nhãn hiển thị,
// giữ nguyên key/payload. Cột tự động qua fieldLabel, cột scaffold qua columnLabel.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const khoa = read('src/app/danh-muc/khoa/page.tsx');
const chiTietPhi = read('src/app/danh-muc/chi-tiet-phi/page.tsx');
const lichSu = read('src/app/bao-cao/lich-su-benh-nhan/page.tsx');
const parity = read('src/components/MrmsParity.tsx');

describe('dot-453 nhãn cột Id MRMS', () => {
  it('ba trang scaffold dùng nhãn tiếng Việt, giữ nguyên key', () => {
    expect(khoa).toContain('{"key": "Id", "label": "Mã bản ghi"}');
    // dot-1532: cot value cua getFeeTree la GUID loai phi (CatalogControllers
    // value=list.Id) — bo cot, khong hien GUID tho; id=Code giu nguyen.
    expect(chiTietPhi).not.toContain('"key": "value"');
    expect(chiTietPhi).toContain('{"key": "id", "label": "Mã"}');
    expect(lichSu).toContain('{"key": "Id", "label": "Mã hồ sơ"}');
    for (const page of [khoa, chiTietPhi, lichSu]) {
      expect(page).not.toContain('"label": "Id"');
    }
  });

  it('ParityGrid chặn nhãn Id/id/ID còn sót ở cột tự động/scaffold', () => {
    expect(parity).toContain('export function columnLabel');
    expect(parity).toContain('/^id$/i.test(c.label.trim())');
    expect(parity).toContain('.map((c) => ({ ...c, label: columnLabel(c) }))');
    // Cột tự động vẫn lấy nhãn từ từ điển tiếng Việt theo key gốc.
    expect(parity).toContain('autoKeys.slice(0, 8).map((k) => ({ key: k, label: fieldLabel(k) }))');
  });
});
