import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc PDS', () => {
  it('placeholder chứng từ dùng mx không mxList; SysMedicine đủ trường gốc', () => {
    expect(read('src/app/nhap-kho/page.tsx')).not.toContain('mxList');
    const t = read('src/app/danh-muc-he-thong/page.tsx');
    for (const f of ['jxmc','jldw','jl','lsj','zycldw','mzcldw','jzlx','jybz']) expect(t).toContain(`name: '${f}'`);
    expect(t).toContain("name: 'zt', label: 'Hiệu lực', type: 'select', required: true, defaultValue: '1'");
  });

  it('ParityField hỗ trợ defaultValue và áp dụng khi tạo mới', () => {
    const panel = read('src/components/ParityPanel.tsx');
    expect(panel).toContain('defaultValue?: string;');
    // dot-1990: openCreate còn fallback defaultFirstOption sau
    // defaultValue (select bắt buộc chọn sẵn phần tử đầu).
    expect(panel).toContain("[f.name, f.defaultValue ?? (f.defaultFirstOption ? (options[f.name]?.[0]?.value ?? '') : '')]");
  });
});
