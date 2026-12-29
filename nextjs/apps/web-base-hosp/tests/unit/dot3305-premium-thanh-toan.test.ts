import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3305 PREMIUM thanh toán (senior tự approve, mẫu admin console
 * HIS/EMR hiện đại + NHS/GOV.UK): 14 màn Thanh toán có hero gradient
 * với biểu tượng mô-đun, nhãn phạm vi và thẻ thông tin cấu hình thật
 * của từng màn; 3 panel client (BHYT/khu bệnh/BH nông nghiệp) có thẻ
 * KPI từ dữ liệu thật đã nạp, bảng/form/nút nâng cấp trình bày.
 * Chỉ trình bày: không đổi nghiệp vụ/API/route/quyền/form-binding/
 * số liệu, h1 và metadata title giữ nguyên văn, tiếng Việt có dấu.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tt = 'src/app/thanh-toan';

const hero = read(`${tt}/ThanhToanHero.tsx`);
const gzyb = read(`${tt}/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx`);
const wardHead = read(`${tt}/khu-phong/WardHeadSelectClient.tsx`);
const agri = read(`${tt}/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx`);

const PAGES: Record<string, string> = {
  'hang-muc-phi': 'Hạng mục phí',
  'phan-loai-phi': 'Phân loại phí (cây)',
  'danh-muc-phan-loai-phi': 'Danh mục phân loại phí',
  'phan-loai-phi-benh-an': 'Phân loại phí bệnh án',
  'quan-he-phan-loai-phi': 'Quan hệ loại phí',
  'giuong-benh': 'Giường bệnh',
  'khu-phong': 'Khu / Buồng bệnh',
  'phong-benh': 'Phòng bệnh',
  'co-so-bao-hiem-y-te': 'Cơ sở dữ liệu BHYT',
  'du-lieu-bao-hiem-y-te': 'Dữ liệu BHYT',
  'phan-loai-bao-hiem-nong-nghiep': 'Phân loại BH nông nghiệp',
  'uy-quyen-thuoc': 'Ủy quyền thuốc',
  'quan-he-uy-quyen-thuoc': 'Quan hệ ủy quyền thuốc',
  'tan-suat-y-lenh': 'Tần suất y lệnh',
};

describe('dot-3305 hero thanh toán dùng chung', () => {
  it('hero gradient, biểu tượng SVG, h1 clamp, chip và thẻ chỉ số kính', () => {
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('his-hero');
    expect(hero).toContain('rounded-[24px]');
    expect(hero).toContain('bg-gradient-to-br');
    expect(hero).toContain('text-[clamp(1.5rem,6vw,2.125rem)]');
    expect(hero).toContain('<h1');
    expect(hero).toContain('aria-label="Phạm vi màn hình"');
    expect(hero).toContain('aria-label="Thông tin cấu hình màn hình"');
    expect(hero).toContain('backdrop-blur');
    expect(hero).toContain('hover:-translate-y-0.5');
    // 6 tông màu theo nhóm nghiệp vụ, không một màu phẳng cho mọi màn.
    for (const accent of ['teal', 'cyan', 'indigo', 'violet', 'emerald', 'amber']) {
      expect(hero).toContain(`${accent}: {`);
    }
  });

  it('không nút giả, không gọi API, không số liệu bịa trong hero', () => {
    expect(hero).not.toContain('<button');
    expect(hero).not.toContain('fetch(');
    expect(hero).not.toContain('href=');
    expect(hero).toContain('không\n * bịa số liệu nghiệp vụ');
  });
});

describe('dot-3305 mười bốn màn thanh toán đều có hero', () => {
  it('đủ 14 thư mục trang và mỗi trang dùng ThanhToanHero đúng tên gốc', () => {
    const dirs = readdirSync(join(appRoot, tt), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    expect(dirs).toEqual(Object.keys(PAGES).sort());
    for (const [slug, title] of Object.entries(PAGES)) {
      const page = read(`${tt}/${slug}/page.tsx`);
      expect(page, slug).toContain(
        "import { ThanhToanHero } from '../ThanhToanHero';",
      );
      expect(page, slug).toContain('<ThanhToanHero');
      expect(page, slug).toContain(`title="${title}"`);
      // Metadata title giữ nguyên văn (khóa dot-2603).
      expect(page, slug).toContain(`title: '${title} | Base HOSP'`);
      // H1 cũ phẳng đã thay bằng hero, không còn hai tiêu đề.
      expect(page, slug).not.toContain(
        'className="text-2xl font-bold text-slate-900"',
      );
      expect(page, slug).toContain('highlights={[');
      expect(page, slug).toContain('chips={[');
      expect(page, slug).toContain('iconPaths={[');
    }
  });

  it('thẻ thông tin khớp cấu hình thật của từng màn CRUD', () => {
    const expectFields: Record<string, [number, number]> = {
      'hang-muc-phi': [39, 10],
      'phan-loai-phi': [19, 6],
      'giuong-benh': [17, 6],
      'uy-quyen-thuoc': [14, 6],
      'tan-suat-y-lenh': [13, 8],
      'phong-benh': [13, 3],
      'khu-phong': [12, 3],
    };
    for (const [slug, [fields, required]] of Object.entries(expectFields)) {
      const page = read(`${tt}/${slug}/page.tsx`);
      // Đếm lại từ chính cấu hình lưới/biểu mẫu trong trang.
      expect(page.match(/\{ name: '/g), slug).toHaveLength(fields);
      expect(page.match(/required: true/g), slug).toHaveLength(required);
      expect(page, slug).toContain(`value: '${fields} trường'`);
      expect(page, slug).toContain(`value: '${required} trường bắt buộc'`);
    }
    // BHYT: 13 danh mục thật trong gzyb-catalogue, 15 dòng/trang gốc.
    const gzybPage = read(`${tt}/co-so-bao-hiem-y-te/page.tsx`);
    expect(gzybPage).toContain("value: '13 danh mục'");
    expect(gzybPage).toContain("value: '15 dòng'");
    expect(read(`${tt}/co-so-bao-hiem-y-te/gzyb-catalogue.ts`)).toContain(
      "code: '1315'",
    );
  });

  it('mô tả hero tiếng Việt có dấu, đúng phạm vi từng màn', () => {
    const checks: Record<string, string> = {
      'hang-muc-phi': 'đơn giá, đơn vị tính, tỷ lệ tự trả',
      'giuong-benh': 'Sơ đồ giường bệnh nội trú theo khu',
      'co-so-bao-hiem-y-te': 'số thứ tự lớn nhất của hạng mục bảo hiểm y tế',
      'du-lieu-bao-hiem-y-te': 'không có nghiệp vụ để chuyển đổi',
      'quan-he-uy-quyen-thuoc': 'thuốc đặc biệt, nhóm thu phí lớn và kháng sinh',
      'tan-suat-y-lenh': 'số lần, chu kỳ và thời gian thực hiện',
    };
    for (const [slug, text] of Object.entries(checks)) {
      expect(read(`${tt}/${slug}/page.tsx`), slug).toContain(text);
    }
  });
});

describe('dot-3305 panel client: KPI dữ liệu thật + bảng/form premium', () => {
  it('BHYT: KPI từ records/bbh/tbname/maxLsh thật, chưa biết hiện gạch', () => {
    expect(gzyb).toContain('data-testid="gzyb-kpi"');
    expect(gzyb).toContain("records === null ? '—' : String(records)");
    expect(gzyb).toContain('value: bbh');
    expect(gzyb).toContain("maxLsh === null ? 'Chưa lấy' : String(maxLsh)");
    expect(gzyb).toContain('Tổng bản ghi của danh mục đang chọn');
    // Hợp đồng cũ giữ nguyên: id, testid, action API.
    for (const keep of [
      'id="gzyb-catalogue"',
      'data-testid="gzyb-count"',
      'GzybBaseInfo_CatalogueData',
      'GzybBaseInfo_GetVer',
      'GzybBaseInfo_GetGzybItemCode_MaxLsh',
    ]) {
      expect(gzyb).toContain(keep);
    }
  });

  it('khu bệnh + BH nông nghiệp: KPI từ rows/filtered/selected thật', () => {
    expect(wardHead).toContain('data-testid="ward-head-kpi"');
    expect(wardHead).toContain("rows === null ? '—' : String(rows.length)");
    expect(wardHead).toContain('String(filtered.length)');
    expect(wardHead).toContain("selected ? selected.Name : 'Chưa chọn'");
    expect(wardHead).toContain('data-testid="ward-head-count"');

    expect(agri).toContain('data-testid="agri-kpi"');
    expect(agri).toContain("rows.filter((r) => r.mzzybz === '1').length");
    expect(agri).toContain("rows.filter((r) => r.mzzybz === '2').length");
    expect(agri).toContain("selected ? selected.dlmc : 'Chưa chọn'");
    expect(agri).toContain('data-testid="agri-count"');
  });

  it('bảng/form/nút premium: đầu bảng gradient, zebra, focus ring, chạm ≥44px', () => {
    for (const src of [gzyb, wardHead, agri]) {
      expect(src).toContain('rounded-3xl');
      expect(src).toContain('focus:ring-4 focus:ring-[#0A5C8C]/15');
      expect(src).toContain('bg-gradient-to-r from-[#073B5C] to-[#0A4D73]');
      expect(src).toContain('min-h-[48px]');
      expect(src).toContain('hover:-translate-y-1');
      expect(src).toContain('even:bg-');
    }
    expect(wardHead).toContain('first:rounded-tl-2xl last:rounded-tr-2xl');
    expect(agri).toContain('first:rounded-tl-2xl last:rounded-tr-2xl');
  });
});
