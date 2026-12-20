import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function read(rel: string): string {
  return readFileSync(join(process.cwd(), rel), 'utf8');
}

describe('dot-313 nhãn MRQC không còn mã kỹ thuật trong ngoặc', () => {
  it('HangMucClient nhãn hiển thị thuần tiếng Việt, khóa payload giữ nguyên', () => {
    const src = read('src/components/HangMucClient.tsx');
    expect(src).not.toContain('(BlmbId)');
    expect(src).not.toContain('(Bllmbmc)');
    expect(src).not.toContain('(Score)');
    expect(src).not.toContain('(Px)');
    expect(src).toContain('BlmbId: saveBlmbId'); // dot-1659 đích ghi loadedFor, dot-1993 cập nhật ghim
    expect(src).toContain('Bllmbmc: form.Bllmbmc');
  });

  it('trang mẫu/cây loại/bệnh nhân trung tâm không hiển thị (Mblj)/(brbz)', () => {
    expect(read('src/app/mau-benh-an/page.tsx')).not.toContain('(Mblj)');
    expect(read('src/app/cay-loai-mau-benh-an/page.tsx')).not.toContain('(Mblj)');
    expect(read('src/app/benh-nhan-trung-tam/page.tsx')).not.toContain('(brbz)');
  });
});
