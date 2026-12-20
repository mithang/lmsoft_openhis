import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/app/vien-truong/page.tsx")).toContain("{ name: 'ngay', label: 'Ng\u00e0y', type: 'date' }");
    // dot-2044: năm/tháng mặc định theo lịch bệnh viện ICT.
    expect(read("src/app/bieu-do/page.tsx")).toContain("defaultValue: nowParts.year");
    expect(read("src/app/bieu-do/page.tsx")).toContain("defaultValue: nowParts.month");
  });
});
