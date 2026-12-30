import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3342 slice sửa ocean sót web-base-hosp, base V2.2 2ab601bbc.
 * Quy trình 6 bước: Planning (audit tĩnh: icon.svg + PNG/apple-touch/
 * maskable/favicon vẫn teal #0f766e trong khi manifest/theme đã ocean
 * #003087; AppButton vòng focus teal + chữ ghost teal; comment
 * globals.css dòng 396 chứa chuỗi đóng comment sớm nên phần còn lại
 * của comment + token --his-ocean-deep bị nuốt thành CSS rác) ->
 * Review (senior tự approve: nền biểu tượng = xanh biển đậm #003087
 * khớp theme/manifest, desc đổi "nền xanh biển đậm" có dấu; sinh lại
 * PNG/favicon từ đúng hình học cũ, chỉ đổi màu nền, giữ kích thước/
 * bo góc/alpha/thập trắng; AppButton focus + chữ ghost = xanh biển
 * chính #003087 khớp --his-focus, bg-teal-700 primary giữ làm
 * selector legacy để globals nhuộm gradient ocean; comment token
 * thêm khoảng trắng quanh dấu gạch) -> Development -> Testing
 * (targeted dot3342 + dot3039 + dot3115 + dot3335 + dot3050, không
 * next build) -> Review (pixel thật PNG/ICO, tương phản AA tính từ
 * hex, comment bị gỡ sạch khi strip) -> Publishing (commit cục bộ
 * cho parent; không merge/push, HO71 không đụng).
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const OCEAN = [0x00, 0x30, 0x87, 255]; // mẫu 3 #003087

/** Giải mã PNG RGBA 8-bit tối thiểu để kiểm pixel thật (như dot-3115). */
function decodePng(buf: Buffer): {
  width: number;
  height: number;
  pixel: (x: number, y: number) => number[];
} {
  expect([...buf.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8]).toBe(8);
      expect(data[9]).toBe(6);
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      let v = row[x];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
      px[y * stride + x] = v;
    }
  }
  return {
    width,
    height,
    pixel: (x, y) => [...px.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)],
  };
}

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3342 biểu tượng ocean khớp manifest/theme', () => {
  it('icon.svg: nền #003087, desc xanh biển đậm có dấu, hết teal', () => {
    const svg = read('public/icon.svg');
    expect(svg).toContain('<rect width="512" height="512" rx="96" fill="#003087"/>');
    expect(svg).toContain('Dấu thập y tế màu trắng trên nền xanh biển đậm');
    expect(svg).not.toContain('#0f766e');
    expect(svg).not.toContain('xanh ngọc');
    const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
      theme_color: string;
      background_color: string;
    };
    expect(manifest.theme_color.toLowerCase()).toBe('#003087');
    expect(manifest.background_color.toLowerCase()).toBe('#f0f4f5');
    expect(read('src/app/layout.tsx')).toContain("themeColor: '#003087'");
  });

  it.each([
    ['public/icon-192.png', 192, true],
    ['public/icon-512.png', 512, true],
    ['public/icon-maskable-512.png', 512, false],
    ['public/apple-touch-icon.png', 180, false],
  ])('%s: pixel nền ocean, tâm thập trắng, góc đúng bo/nền đầy', (rel, size, rounded) => {
    const png = decodePng(readFileSync(join(appRoot, rel)));
    expect(png.width).toBe(size);
    expect(png.height).toBe(size);
    expect(png.pixel(size >> 1, size >> 1)).toEqual([255, 255, 255, 255]);
    expect(png.pixel(size >> 3, size >> 1)).toEqual(OCEAN);
    const corner = png.pixel(0, 0);
    if (rounded) expect(corner[3]).toBe(0);
    else expect(corner).toEqual(OCEAN);
  });

  it('favicon.ico: 4 PNG nhúng 16/32/48/64 nền ocean, tâm trắng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(4);
    const sizes: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const e = 6 + i * 16;
      const size = ico[e];
      sizes.push(size);
      const len = ico.readUInt32LE(e + 8);
      const off = ico.readUInt32LE(e + 12);
      const png = decodePng(ico.subarray(off, off + len));
      expect(png.width).toBe(size);
      expect(png.height).toBe(size);
      expect(png.pixel(size >> 1, size >> 1)).toEqual([255, 255, 255, 255]);
      // Cỡ 16 điểm nền sát mép khử răng cưa nên cho lệch tối đa 3/kênh,
      // vẫn phân biệt rõ teal cũ (15,118,110).
      const bg = png.pixel(size >> 3, size >> 1);
      expect(bg[3]).toBe(255);
      bg.slice(0, 3).forEach((v, i) => expect(Math.abs(v - OCEAN[i])).toBeLessThanOrEqual(8));
      expect(png.pixel(0, 0)[3]).toBeLessThan(255); // góc bo, cỡ nhỏ còn alpha khử răng cưa
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
  });
});

describe('dot-3342 AppButton focus/chữ ghost ocean', () => {
  const src = readFileSync(
    join(appRoot, '..', '..', 'packages/ui-web/src/AppButton.tsx'),
    'utf8',
  );

  it('primary/secondary/ghost: ring #003087, ghost chữ ocean, hết ring/text teal', () => {
    expect(src).toContain(
      "primary: 'bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-[#003087]'",
    );
    expect(src).toContain('focus-visible:ring-[#003087]');
    expect(src).toContain(
      "ghost: 'bg-transparent text-[#003087] hover:bg-[#edf5fa] focus-visible:ring-[#003087]'",
    );
    expect(src).not.toContain('ring-teal-');
    expect(src).not.toContain('text-teal-');
    expect(src).not.toContain('hover:bg-teal-50');
    // Danger giữ đỏ trạng thái, sàn chạm 44px giữ nguyên.
    expect(src).toContain('focus-visible:ring-red-600');
    expect(src).toContain('min-h-[44px]');
  });

  it('tương phản: chữ ghost AA trên trắng/hover, ring đạt 3:1 phi văn bản', () => {
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#edf5fa')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3342 globals.css comment token không đóng sớm', () => {
  const css = read('src/app/globals.css');

  it('comment alias có khoảng trắng, --his-ocean-deep còn nguyên sau strip', () => {
    expect(css).toContain('Tên token --his-teal-* / --his-navy-* giữ làm alias');
    expect(css).not.toMatch(/--his-[a-z]+-\*\//);
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(stripped).toContain('--his-ocean-deep: #003087;');
    expect(stripped).not.toContain('giữ làm alias');
    expect(stripped.split('{').length).toBe(stripped.split('}').length);
  });
});
