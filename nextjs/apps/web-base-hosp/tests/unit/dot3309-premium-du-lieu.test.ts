import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3309 — PREMIUM dữ liệu cơ bản web-base-hosp, cơ sở V2.2
 * 09a3bff84. 18 màn dữ liệu cơ bản (thuốc, chẩn đoán, vật tư, thu
 * phí, danh mục dùng chung…) trước đây chỉ h1 + mô tả xám; nay hero
 * gradient his-hero + badge nhóm + thẻ tóm tắt trình bày không bịa
 * số, tra cứu/quản trị bọc thẻ his-surface bo góc đổ bóng, cảnh báo
 * thẻ trắng vạch xanh biển (mẫu 3, identifier DuLieuAmberNote
 * giữ nguyên), tiếng Việt có dấu, theo mẫu trang chủ đã merge. Chỉ
 * trình bày: không đổi nghiệp vụ/API/route/quyền/form-binding hay
 * config BaseCrudClient/CatalogClient (dòng config nguyên văn).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const premium = read('src/app/du-lieu-co-ban/DuLieuPremium.tsx');

const PAGES: Record<string, string> = {
  'cach-dung-thuoc': 'Cách dùng thuốc',
  'chan-doan': 'Danh mục chẩn đoán',
  'chung-hau-dong-y': 'Chứng hậu Đông y',
  'cua-so-phat-thuoc': 'Cửa sổ phát thuốc',
  'dan-toc': 'Dân tộc',
  'dang-bao-che': 'Dạng bào chế thuốc',
  'danh-muc-thu-phi': 'Danh mục hạng mục thu phí',
  'danh-muc-thuoc': 'Danh mục thuốc',
  'don-thuoc-dien-tu': 'Quản lý thuốc đơn điện tử',
  'don-vi-thuoc': 'Đơn vị thuốc',
  'khoa-duoc': 'Khoa dược',
  'loai-khang-sinh': 'Tra cứu loại kháng sinh',
  'nha-cung-cap-thuoc': 'Nhà cung cấp thuốc',
  'phan-loai-thuoc': 'Phân loại thuốc',
  'phuong-thuc-nhap-xuat': 'Phương thức nhập/xuất thuốc',
  'quoc-tich': 'Quốc tịch',
  thuoc: 'Thuốc (danh mục)',
  'vat-tu': 'Danh mục vật tư',
};
const pages = Object.fromEntries(
  Object.keys(PAGES).map((name) => [
    name,
    read(`src/app/du-lieu-co-ban/${name}/page.tsx`),
  ]),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3309 khung premium dữ liệu cơ bản', () => {
  it('đầu trắng full ngang vạch trái xanh đậm, badge nhóm, h1 xanh đậm', () => {
    expect(premium).toContain(
      'his-hero relative mb-4 w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white',
    );
    expect(premium).not.toContain('bg-gradient');
    expect(premium).toContain('aria-hidden="true"');
    expect(premium).toContain('uppercase tracking-[0.14em] text-[#003087]');
    expect(premium).toContain(
      '<h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#003087] sm:text-3xl">',
    );
  });

  it('thẻ tóm tắt trắng dl/dt/dd, thẻ mục full ngang, cảnh báo trắng vạch xanh', () => {
    expect(premium).toContain('<dl className="mt-4 grid w-full grid-cols-1 gap-3 border-t border-[#D7E6EF] pt-4 sm:grid-cols-3">');
    expect(premium).not.toContain('backdrop-blur');
    expect(premium).toContain(
      'his-surface relative mt-4 w-full overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 shadow-none sm:p-6',
    );
    expect(premium).toContain('absolute inset-x-0 top-0 h-1 bg-[#003087]');
    // Mẫu 3: ghi chú cảnh báo trắng + vạch trái #003087, tách
    // đúng khối DuLieuAmberNote, không còn class amber hiển thị.
    const noteStart = premium.indexOf('export function DuLieuAmberNote');
    expect(noteStart).toBeGreaterThan(-1);
    const note = premium.slice(noteStart);
    expect(note).toContain('bg-white');
    expect(note).toContain('border-l-4 border-l-[#003087]');
    expect(note).not.toMatch(/\b(?:bg|text|border|ring)-amber-\d/);
    expect(premium).not.toMatch(/\b(?:bg|text|border|ring)-amber-\d/);
    expect(premium).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it('tương phản AA ≥4.5 cho chữ hero/ghi chú/eyebrow (tính từ hex)', () => {
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#F4F9FC', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0f172a', '#ffffff')).toBeGreaterThanOrEqual(4.5); // ghi chú trắng chữ slate-900
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0f172a', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3309 áp dụng đủ 18 màn dữ liệu cơ bản', () => {
  it('mọi màn có hero + badge nhóm + đúng tiêu đề h1 cũ, hết h1/mô tả xám phẳng', () => {
    expect(Object.keys(pages)).toHaveLength(18);
    for (const [name, title] of Object.entries(PAGES)) {
      const src = pages[name];
      expect(src, name).toContain("from '../DuLieuPremium'");
      expect(src, name).toContain('<DuLieuHero');
      expect(src, name).toContain('badge="Dữ liệu cơ bản · ');
      expect(src, name).toContain(`title="${title}"`);
      expect(src, name).not.toContain('text-2xl font-bold text-slate-900');
      expect(src, name).not.toContain('<p className="mt-1 text-sm text-slate-600">');
      expect(src, name).not.toContain('<div className="mt-4">');
    }
  });

  it('mỗi màn đúng 3 thẻ tóm tắt trình bày, không bịa số trong thẻ', () => {
    for (const [name, src] of Object.entries(pages)) {
      const block = src.slice(src.indexOf('highlights={['), src.indexOf(']}\n      >'));
      const items = block.match(/\{ label: '[^']+', value: '[^']+' \}/g) ?? [];
      expect(items, name).toHaveLength(3);
      // Thẻ tóm tắt chỉ phạm vi/nguồn/thao tác: không con số nào.
      expect(block, name).not.toMatch(/\d/);
      expect(block, name).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it('tra cứu/quản trị bọc trong thẻ his-surface, mở/đóng khớp', () => {
    for (const [name, src] of Object.entries(pages)) {
      const open = (src.match(/<DuLieuSection /g) ?? []).length;
      const close = (src.match(/<\/DuLieuSection>/g) ?? []).length;
      expect(open, name).toBeGreaterThanOrEqual(1);
      expect(close, name).toBe(open);
    }
    // Màn có tra cứu + quản trị: ít nhất 2 thẻ; chẩn đoán 1 tra cứu + 2 quản trị.
    for (const name of [
      'cach-dung-thuoc',
      'dan-toc',
      'dang-bao-che',
      'danh-muc-thu-phi',
      'danh-muc-thuoc',
      'nha-cung-cap-thuoc',
      'quoc-tich',
      'thuoc',
      'vat-tu',
    ]) {
      expect((pages[name].match(/<DuLieuSection /g) ?? []).length, name).toBe(2);
    }
    expect((pages['chan-doan'].match(/<DuLieuSection /g) ?? []).length).toBe(3);
    expect(pages['chan-doan']).toContain('eyebrow="Quản trị danh mục"');
    expect(pages['thuoc']).toContain('eyebrow="Bảo hiểm y tế"');
    expect(pages['don-thuoc-dien-tu']).toContain('eyebrow="Tra cứu danh mục"');
  });

  it('cảnh báo thẻ trắng vạch xanh giữ nguyên văn + testid cũ', () => {
    for (const name of ['cach-dung-thuoc', 'dang-bao-che']) {
      expect(pages[name], name).toContain('<DuLieuAmberNote testId="readonly-note">');
      expect(pages[name], name).toContain('Phần ghi ở mục quản trị bên dưới.');
    }
    expect(pages['chan-doan']).toContain('<DuLieuAmberNote>');
    expect(pages['chan-doan']).toContain('không phải bảng map');
    expect(pages['chan-doan']).toContain('Thêm/sửa chẩn đoán');
  });

  it('giữ nguyên mô tả/số thật cũ, liên kết khoa dược và component nghiệp vụ', () => {
    expect(pages['cach-dung-thuoc']).toContain('Danh sách 43 cách dùng thuốc');
    expect(pages['dan-toc']).toContain('Danh sách 71 dân tộc');
    expect(pages['dang-bao-che']).toContain('Danh sách 36 dạng bào chế');
    expect(pages['quoc-tich']).toContain('Danh sách 262 quốc tịch');
    expect(pages['khoa-duoc']).toContain('href="/du-lieu-co-ban/khoa-duoc/danh-sach-mo"');
    expect(pages['khoa-duoc']).toContain('Danh sách khoa dược mở →');
    expect(pages['khoa-duoc']).toContain('min-h-[44px]');
    // Component nghiệp vụ/config giữ nguyên tại chỗ (chỉ bọc thẻ ngoài).
    for (const [name, src] of Object.entries(pages)) {
      if (name === 'loai-khang-sinh') {
        expect(src, name).toContain('<AntibioticTypeClient />');
      } else {
        expect(src, name).toContain('<BaseCrudClient config={{');
      }
    }
    expect(pages['thuoc']).toContain('<MedicineBhytClient />');
    expect(pages['cach-dung-thuoc']).toContain('<CatalogClient');
    expect(pages['danh-muc-thuoc']).toContain('<MedicineSearch />');
    expect(pages['vat-tu']).toContain('<MaterialSearch />');
    expect(pages['chan-doan']).toContain('<DiagnoseLookup />');
  });
});
