import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-220: trường bắt buộc form gốc .NET phải có trong config Next.js
 * (thiếu -> submit insert null, kiểu lỗi yplx dot-219). */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-220 trường bắt buộc form Base', () => {
  it('khoa/phòng có mzzybz select bắt buộc; nhân viên có Gender', () => {
    expect(read('src/app/to-chuc/khoa-phong/page.tsx')).toContain("name: 'mzzybz'");
    expect(read('src/app/to-chuc/nhan-vien/page.tsx')).toContain("name: 'Gender'");
  });

  it('thuốc có đủ trường bắt buộc gốc (dlCode/ypgg/jxmc/jldw/jl/ybbz/zfxz/zycldw/mzcldw)', () => {
    const t = read('src/app/du-lieu-co-ban/thuoc/page.tsx');
    for (const f of ['dlCode', 'ypgg', 'jxmc', 'jldw', 'jl', 'ybbz', 'zfxz', 'zycldw', 'mzcldw']) {
      expect(t).toContain(`name: '${f}'`);
    }
  });

  it('hạng mục phí có mzzybz/ssdj/ybbz; giường bệnh có cwlx/cwdj', () => {
    const fee = read('src/app/thanh-toan/hang-muc-phi/page.tsx');
    for (const f of ['mzzybz', 'ssdj', 'ybbz']) expect(fee).toContain(`name: '${f}'`);
    const bed = read('src/app/thanh-toan/giuong-benh/page.tsx');
    for (const f of ['cwlx', 'cwdj']) expect(bed).toContain(`name: '${f}'`);
  });

  it('Project/Consult gửi tham số phẳng đúng action gốc', () => {
    expect(read('src/app/to-chuc/du-an/page.tsx')).toContain('flatSubmit: true');
    expect(read('src/app/to-chuc/du-an/page.tsx')).toContain("name: 'kmmc'");
    // dot-2399: tu-van ConsultClient rieng, payload phang {ksCode, zssl}
    // trong consult.ts thay config flatSubmit generic.
    expect(read('src/app/he-thong/tu-van/page.tsx')).toContain('ConsultClient');
    expect(read('src/app/he-thong/tu-van/consult.ts')).toContain(
      "action: 'Consult_CreateNormalConsult'",
    );
    expect(read('src/components/BaseCrudClient.tsx')).toContain('config.flatSubmit ? entity : {}');
  });
});
