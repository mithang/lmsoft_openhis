import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/app/manifest';
import { metadata, viewport } from '../../src/app/layout';

/**
 * dot-3377 slice 2/6 vòng 6 web-base-web, base V2.2 e7c15756a.
 * Phạm vi: src/app/icon.svg + favicon.ico + apple-icon.png +
 * manifest.ts + layout metadata/viewport, public/icon-{192,512,
 * maskable-512}.png và test này; không đụng Shell/trang chủ/
 * bảng/biểu mẫu, HO71 không đụng.
 *
 * Planning: đếm thật trước sửa — web-base-web chưa có favicon,
 * icon, manifest, viewport/themeColor nào (layout chỉ có title/
 * description/robots); tiền lệ đã merge ở web-base-hosp
 * (dot-3039/3109/3115/3143/3335) là dấu thập y tế trắng trên nền
 * xanh biển đậm + manifest vi-VN.
 * Review (senior tự approve): giữ cùng hình học nhận diện Viet
 * HIS nhưng theo quy ước file Next.js trong src/app (icon.svg,
 * favicon.ico 16/32/48/64 cho trình duyệt cũ, apple-icon.png
 * 180 nền đầy cho iOS, manifest.ts) thay vì khai icons/manifest
 * thủ công trong layout để tránh trùng thẻ; manifest bổ sung PNG
 * 192/512 + maskable 512 ở public/ cho cài đặt PWA/OG không nhận
 * SVG. Chỉ hai màu: xanh biển #003087 + trắng #FFFFFF (góc bo
 * trong suốt ở icon thường, nền đầy ở apple/maskable). Tên/mô tả
 * tiếng Việt có dấu đầy đủ, không bịa logo/tên bệnh viện/tên miền.
 * Development: sinh PNG/ICO từ đúng hình học icon.svg (viewBox
 * 512, thập 216–296 × 136–376), layout thêm applicationName,
 * openGraph/twitter vi_VN, appleWebApp và viewport themeColor
 * #003087 không khóa zoom.
 * Testing: test này giải mã PNG thật (IHDR + IDAT/unfilter) để
 * khóa kích thước và điểm ảnh trắng/xanh biển, đọc header ICO,
 * và khóa nguyên văn manifest/metadata/viewport.
 * Review: quét teal cũ/CJK trên icon.svg/manifest.ts/layout.tsx,
 * bộ quét tự chứng minh bắt mẫu sai và không bắt mẫu ocean đúng.
 * Publishing: commit local cho parent; không merge/push/build.
 *
 * Cập nhật vòng 38 (worker S2, base V2.2 99c1cb015): đổi nhận diện
 * sang mẫu 3 — theme_color manifest và nền icon.svg từ xanh biển
 * cũ sang #003087 (đồng bộ themeColor layout đã đổi ở vòng 37),
 * sinh lại public/icon-{192,512,maskable-512}.png, apple-icon.png
 * và favicon.ico bằng script đọc màu/hình học từ icon.svg; test
 * này khóa điểm ảnh nền đúng (0, 48, 135), tâm trắng, và không
 * còn mã màu cũ trong manifest/icon/layout.
 */

const appRoot = join(__dirname, '..', '..');
const readText = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readBuf = (rel: string) => readFileSync(join(appRoot, rel));

const OCEAN: [number, number, number] = [0x00, 0x30, 0x87];
const WHITE: [number, number, number] = [0xff, 0xff, 0xff];

const BANNED_TEAL_HEX = [
  '#f0fdfa', '#ccfbf1', '#99f6e4', '#5eead4', '#2dd4bf', '#14b8a6',
  '#0d9488', '#0f766e', '#115e59', '#134e4a', '#042f2e',
];
const CJK_RE = /[㐀-鿿豈-﫿]/;

function colorViolationsIn(text: string): string[] {
  const lower = text.toLowerCase();
  return BANNED_TEAL_HEX.filter((hex) => lower.includes(hex));
}

/** Giải mã PNG 8-bit RGB/RGBA không interlace, đủ để lấy điểm ảnh. */
function decodePng(buf: Buffer): {
  width: number;
  height: number;
  pixel: (x: number, y: number) => [number, number, number, number];
} {
  expect([...buf.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  for (let off = 8; off < buf.length; ) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      expect(data[12]).toBe(0); // không interlace
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    } else if (type === 'IEND') {
      break;
    }
    off += 12 + len;
  }
  expect(bitDepth).toBe(8);
  expect([2, 6]).toContain(colorType);
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const left = i >= bpp ? cur[i - bpp] : 0;
      const up = prev ? prev[i] : 0;
      const upLeft = prev && i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += Math.floor((left + up) / 2);
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        v += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      } else expect(filter).toBe(0);
      cur[i] = v & 0xff;
    }
  }
  return {
    width,
    height,
    pixel: (x, y) => {
      const i = y * stride + x * bpp;
      return [out[i], out[i + 1], out[i + 2], bpp === 4 ? out[i + 3] : 255];
    },
  };
}

describe('dot-3377 favicon/icon ocean #003087 + trắng', () => {
  it('icon.svg: chỉ xanh biển + trắng, chữ có dấu, không CJK/teal', () => {
    const svg = readText('src/app/icon.svg');
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('fill="#003087"');
    expect(svg).toContain('fill="#FFFFFF"');
    expect(svg).toContain('rx="96"');
    expect(svg).toContain(
      '<title id="title">Biểu tượng Viet HIS — Base Web</title>',
    );
    expect(svg).toContain('Dấu thập y tế màu trắng trên nền xanh biển đậm');
    expect(svg).toContain('quản trị dữ liệu cơ sở');
    expect(colorViolationsIn(svg)).toEqual([]);
    expect(CJK_RE.test(svg)).toBe(false);
    // Mọi mã màu trong SVG đều thuộc cặp ocean/trắng đã duyệt.
    const hexes = [...svg.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) =>
      m[0].toUpperCase(),
    );
    expect([...new Set(hexes)].sort()).toEqual(['#003087', '#FFFFFF']);
  });

  it.each([
    ['src/app/apple-icon.png', 180, 'full'],
    ['public/icon-192.png', 192, 'rounded'],
    ['public/icon-512.png', 512, 'rounded'],
    ['public/icon-maskable-512.png', 512, 'full'],
  ] as const)('%s: %ix%i, tâm trắng, nền xanh biển', (rel, size, kind) => {
    const png = decodePng(readBuf(rel));
    expect(png.width).toBe(size);
    expect(png.height).toBe(size);
    // Tâm dấu thập: trắng đặc.
    expect(png.pixel(size >> 1, size >> 1)).toEqual([...WHITE, 255]);
    // Ngoài dấu thập nhưng trong nền: xanh biển đặc.
    expect(png.pixel(size >> 3, size >> 3)).toEqual([...OCEAN, 255]);
    // Góc: bo tròn trong suốt (icon thường) hoặc nền đầy (apple/
    // maskable, hệ điều hành tự bo góc nên không để trong suốt).
    if (kind === 'rounded') expect(png.pixel(0, 0)[3]).toBe(0);
    else expect(png.pixel(0, 0)).toEqual([...OCEAN, 255]);
  });

  it('favicon.ico: header ICO hợp lệ, đủ 16/32/48/64, điểm ảnh mẫu 3', () => {
    const ico = readBuf('src/app/favicon.ico');
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type: icon
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const sizes: number[] = [];
    for (let i = 0; i < count; i++) {
      const off = 6 + i * 16;
      sizes.push(ico[off] === 0 ? 256 : ico[off]);
      expect(ico[off + 1]).toBe(ico[off]); // vuông
      const bytes = ico.readUInt32LE(off + 8);
      const imageOff = ico.readUInt32LE(off + 12);
      expect(bytes).toBeGreaterThan(0);
      expect(imageOff + bytes).toBeLessThanOrEqual(ico.length);
      // PNG nhúng trong ICO cũng phải nền mẫu 3, tâm thập trắng.
      const png = decodePng(ico.subarray(imageOff, imageOff + bytes));
      const size = ico[off] === 0 ? 256 : ico[off];
      expect(png.width).toBe(size);
      expect(png.height).toBe(size);
      expect(png.pixel(size >> 1, size >> 1)).toEqual([...WHITE, 255]);
      // Điểm (1/4, 1/8): trong nền, xa cạnh bo và góc dấu thập
      // (ở 16px điểm chéo bị khử răng cưa nên không khóa tại đó).
      expect(png.pixel(size >> 2, size >> 3)).toEqual([...OCEAN, 255]);
    }
    expect(sizes.sort((a, b) => a - b)).toEqual([16, 32, 48, 64]);
  });
});

describe('dot-3377 manifest + layout metadata', () => {
  it('manifest: ocean/trắng, tiếng Việt có dấu, đủ icon PWA', () => {
    const m = manifest();
    expect(m.name).toBe('Base Web — Quản trị dữ liệu cơ sở | Viet HIS');
    expect(m.short_name).toBe('Base Web');
    expect(m.description).toBe(
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
    );
    expect(m.lang).toBe('vi-VN');
    expect(m.dir).toBe('ltr');
    expect(m.id).toBe('/');
    expect(m.start_url).toBe('/');
    expect(m.scope).toBe('/');
    expect(m.display).toBe('standalone');
    expect(m.categories).toEqual(['medical', 'productivity']);
    expect(m.theme_color).toBe('#003087');
    expect(m.background_color).toBe('#FFFFFF');
    expect(m.icons).toEqual([
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ]);
  });

  it('layout: metadata có dấu, OG/Twitter/apple, viewport ocean', () => {
    expect(metadata.title).toBe(
      'Base Web — Quản trị dữ liệu cơ sở | Viet HIS',
    );
    expect(metadata.description).toBe(
      'Cổng quản trị dữ liệu cơ sở: từ điển, cơ sở, dữ liệu cơ bản. Dữ liệu thật từ hệ thống gốc.',
    );
    expect(metadata.applicationName).toBe('Viet HIS — Base Web');
    expect(metadata.robots).toEqual({ index: false, follow: false });
    const og = metadata.openGraph as Record<string, unknown>;
    expect(og.locale).toBe('vi_VN');
    expect(og.siteName).toBe('Viet HIS — Base Web');
    expect(og.images).toEqual([
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Biểu tượng Viet HIS — Base Web',
      },
    ]);
    expect(metadata.appleWebApp).toEqual({
      capable: true,
      title: 'Base Web',
      statusBarStyle: 'default',
    });
    const tw = metadata.twitter as Record<string, unknown>;
    expect(tw.card).toBe('summary');
    expect(tw.images).toEqual([
      { url: '/icon-512.png', alt: 'Biểu tượng Viet HIS — Base Web' },
    ]);
    // Quy ước file tự chèn thẻ icon/manifest: layout không khai lại
    // để tránh trùng thẻ <link rel="icon">/<link rel="manifest">.
    expect(metadata.icons).toBeUndefined();
    expect(metadata.manifest).toBeUndefined();
    expect(viewport.themeColor).toBe('#003087');
    expect(viewport.colorScheme).toBe('light');
    expect(viewport.width).toBe('device-width');
    expect(viewport.initialScale).toBe(1);
    expect(viewport.maximumScale).toBeUndefined();
    expect(viewport.userScalable).toBeUndefined();
  });

  it('manifest.ts/icon.svg/layout.tsx: mẫu 3, không màu cũ/teal/CJK', () => {
    for (const rel of [
      'src/app/manifest.ts',
      'src/app/icon.svg',
      'src/app/layout.tsx',
    ]) {
      const src = readText(rel);
      expect(colorViolationsIn(src), rel).toEqual([]);
      expect(CJK_RE.test(src), rel).toBe(false);
      expect(src, rel).toContain('#003087');
      // Màu xanh biển trước vòng 38 không được sót lại.
      expect(src.toUpperCase(), rel).not.toContain('#073B5C');
    }
  });

  it('bộ quét tự chứng minh: bắt teal/CJK, không bắt ocean đúng', () => {
    expect(colorViolationsIn('fill="#0f766e"')).toEqual(['#0f766e']);
    expect(colorViolationsIn('fill="#003087" fill="#FFFFFF"')).toEqual([]);
    expect(CJK_RE.test('医院')).toBe(true);
    expect(CJK_RE.test('Quản trị dữ liệu cơ sở')).toBe(false);
  });
});
