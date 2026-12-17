import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-230: trường ngày/giờ đúng type/default gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-230 trường ngày/giờ', () => {
  it('config ngày/giờ đã sửa', () => {
    expect(read("src/app/trang-dau-benh-an/chinh-sua/page.tsx")).toContain("{name:'CSRQ',label:'Ng\u00e0y sinh (CSRQ)',type:'date',required:true}");
    expect(read("src/app/trang-dau-benh-an/chinh-sua/page.tsx")).toContain("type:'datetime-local',required:true");
  });
});
