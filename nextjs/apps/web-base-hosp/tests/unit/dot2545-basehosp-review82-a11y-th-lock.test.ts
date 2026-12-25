import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2545 (review82 X-21 residual): khóa th scope + tên bảng toàn
 * web-base-hosp sau dot-2542 (component dùng chung).
 *
 * Audit tại base 403579658: 122 thẻ <th> trong src/, 58 đã có scope,
 * 64 th cục bộ theo trang chưa scope (ma trận dot-2542 ghi 65 vì tính
 * cả th của CombinationClient vốn đã scope="col" từ trước). Mọi th
 * đều nằm trong <thead> làm tiêu đề cột, không th nào trong <tbody>
 * làm tiêu đề dòng, nên scope đúng là "col" cho cả 64 th residual.
 * 15 bảng cục bộ trong src/app/ đều thiếu caption/aria-label.
 *
 * Senior UI/UX tự approve (ghi trong report r82 slice3): caption
 * sr-only lấy nguyên văn heading/nhãn section đang hiển thị, không
 * đổi nhãn/thứ tự cột/nghiệp vụ, không thêm chữ nhìn thấy; cột thao
 * tác trống của MedicineBhytClient nhận nhãn sr-only "Thao tác"
 * theo tiền lệ ChargeItemSearch (sr-only "Chi tiết").
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory()
      ? tsxFiles(p)
      : name.endsWith('.tsx')
        ? [p]
        : [];
  });
}

// Shell.tsx ngoài phạm vi slice này (controller/parent giữ).
const files = tsxFiles(join(appRoot, 'src')).filter(
  (f) => !f.endsWith('/Shell.tsx'),
);
const sources = files.map((f) => ({
  rel: relative(appRoot, f),
  src: readFileSync(f, 'utf8'),
}));

describe('dot2545 X-21 th scope toàn portal', () => {
  it('mọi th có scope="col", không th trống, tổng th không tụt dưới base', () => {
    const lacking: string[] = [];
    const empty: string[] = [];
    let total = 0;
    for (const { rel, src } of sources) {
      for (const m of src.matchAll(/<th\b[^>]*?(?:\/>|>)/gs)) {
        total += 1;
        if (!m[0].includes('scope="col"')) {
          lacking.push(`${rel}: ${m[0].replace(/\s+/g, ' ')}`);
        }
        if (m[0].endsWith('/>')) empty.push(`${rel}: ${m[0]}`);
      }
      for (const m of src.matchAll(/<th\b[^>]*>\s*<\/th>/gs)) {
        empty.push(`${rel}: ${m[0].replace(/\s+/g, ' ')}`);
      }
    }
    expect(total).toBeGreaterThanOrEqual(122);
    expect(lacking).toEqual([]);
    expect(empty).toEqual([]);
  });
});

describe('dot2545 X-21 tên bảng toàn portal', () => {
  it('mọi table có caption không trống hoặc aria-label không trống', () => {
    const unlabelled: string[] = [];
    let total = 0;
    for (const { rel, src } of sources) {
      for (const m of src.matchAll(/<table\b[^>]*>/gs)) {
        total += 1;
        const tag = m[0];
        const aria = tag.match(/aria-(?:label|labelledby)=(?:"([^"]+)"|\{([^}]+)\})/);
        const after = src.slice(m.index + tag.length, m.index + tag.length + 600);
        const beforeThead = after.split('<thead')[0];
        const caption = beforeThead.match(
          /<caption\b[^>]*>([\s\S]*?)<\/caption>/,
        );
        const captionText = caption
          ? caption[1].replace(/<[^>]+>/g, '').trim()
          : '';
        const hasName =
          (aria !== null && (aria[1] ?? aria[2] ?? '').trim().length > 0) ||
          captionText.length > 0;
        if (!hasName) {
          unlabelled.push(`${rel}: ${tag.replace(/\s+/g, ' ')}`);
        }
      }
    }
    expect(total).toBeGreaterThanOrEqual(26);
    expect(unlabelled).toEqual([]);
  });
});
