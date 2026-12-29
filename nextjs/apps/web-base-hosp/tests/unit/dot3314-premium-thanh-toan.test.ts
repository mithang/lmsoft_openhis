import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3314 PREMIUM đợt 4 thanh toán: hero nhiều lớp (lưới chấm,
 * vệt sáng, biểu tượng chìm, sóng đáy, viền gradient, pill phạm vi
 * có chấm trạng thái, thẻ KPI kính tabular) + dải quy trình đánh
 * số đúng thao tác thật của từng màn; 3 panel client có biểu tượng
 * đầu mục, pill đếm, trạng thái rỗng/lỗi/đang tải có biểu tượng,
 * bảng số căn phải + badge mã/cờ, dòng đang chọn nổi bật, thanh
 * tiến trình trang BHYT từ page/totalPages thật. Chỉ trình bày:
 * giữ nguyên id/testid/aria/API/nghiệp vụ/số liệu, tiếng Việt có
 * dấu, không nút giả.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tt = 'src/app/thanh-toan';

const hero = read(`${tt}/ThanhToanHero.tsx`);
const gzyb = read(`${tt}/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx`);
const wardHead = read(`${tt}/khu-phong/WardHeadSelectClient.tsx`);
const agri = read(`${tt}/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx`);

describe('dot-3314 hero nhiều lớp + quy trình', () => {
  it('lớp trang trí aria-hidden, không nút/link/API trong hero', () => {
    expect(hero).toContain('data-premium="dot3314"');
    expect(hero).toContain('radial-gradient(circle at 1px 1px');
    expect(hero).toContain('rotate-[24deg]');
    expect(hero).toContain('text-white/[0.07]');
    expect(hero).toContain('M0 55 C240 15 420 85 720 50');
    expect(hero).toContain('animate-ping');
    expect(hero).toContain('tabular-nums');
    expect(hero).toContain('data-testid="thanh-toan-flow"');
    expect(hero).toContain('aria-label="Quy trình thao tác trên màn hình"');
    expect(hero).not.toContain('<button');
    expect(hero).not.toContain('fetch(');
    expect(hero).not.toContain('href=');
    // Khóa dot-3305 giữ nguyên.
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('rounded-[24px]');
    expect(hero).toContain('hover:-translate-y-0.5');
  });

  it('đủ 14 màn truyền flow 4 bước tiếng Việt có dấu', () => {
    const dirs = readdirSync(join(appRoot, tt), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(dirs).toHaveLength(14);
    for (const slug of dirs) {
      const page = read(`${tt}/${slug}/page.tsx`);
      const m = page.match(/flow=\{\[([^\]]+)\]\}/);
      expect(m, slug).not.toBeNull();
      const steps = m![1].match(/"[^"]+"/g) ?? [];
      expect(steps, slug).toHaveLength(4);
    }
    expect(read(`${tt}/giuong-benh/page.tsx`)).toContain(
      'Xem sơ đồ giường đang có bệnh nhân theo khu',
    );
    expect(read(`${tt}/co-so-bao-hiem-y-te/page.tsx`)).toContain(
      'Lấy số thứ tự lớn nhất của hạng mục BHYT',
    );
    expect(read(`${tt}/du-lieu-bao-hiem-y-te/page.tsx`)).toContain(
      'Trang gốc không có nghiệp vụ để chuyển đổi',
    );
  });
});

describe('dot-3314 panel client premium sâu', () => {
  it('BHYT: pill đếm, tiến trình trang thật, cột số căn phải, badge cờ', () => {
    expect(gzyb).toContain('data-testid="gzyb-count"');
    expect(gzyb).toContain('(page / totalPages) * 100');
    expect(gzyb).toContain("c.name.includes('FLAG')");
    expect(gzyb).toContain('text-right font-semibold tabular-nums');
    expect(gzyb).toContain('animate-spin');
    expect(gzyb).toContain('border-dashed border-[#C7DFEE]');
    expect(gzyb).toContain('role="alert"');
    for (const keep of [
      'id="gzyb-catalogue"',
      'id="gzyb-search-button"',
      'id="gzyb-maxlsh-button"',
      'GzybBaseInfo_CatalogueData',
      'GzybBaseInfo_GetVer',
      'GzybBaseInfo_GetGzybItemCode_MaxLsh',
      "records === null ? '—' : String(records)",
    ]) {
      expect(gzyb).toContain(keep);
    }
  });

  it('khu bệnh: badge mã/chức danh, dòng chọn nổi bật, pill đếm', () => {
    expect(wardHead).toContain('selectedGh === r.gh');
    expect(wardHead).toContain('shadow-[inset_4px_0_0_#0A4D73]');
    expect(wardHead).toContain('data-testid="ward-head-count"');
    expect(wardHead).toContain('data-testid="ward-head-filtered-count"');
    expect(wardHead).toContain('aria-pressed={selectedGh === r.gh}');
    expect(wardHead).toContain('border-dashed border-[#C7DFEE]');
  });

  it('BH nông nghiệp: badge ngoại/nội trú, thứ tự căn phải, dòng chọn', () => {
    expect(agri).toContain("r.mzzybz === '1'");
    expect(agri).toContain("r.mzzybz === '2'");
    expect(agri).toContain('mzzybzLabel(r.mzzybz)');
    expect(agri).toContain('text-right font-semibold tabular-nums');
    expect(agri).toContain('selectedCode === r.dlCode');
    expect(agri).toContain('data-testid="agri-empty"');
    expect(agri).toContain('data-testid="agri-count"');
  });

  it('ba panel giữ form premium và chạm ≥44px', () => {
    for (const src of [gzyb, wardHead, agri]) {
      expect(src).toContain('rounded-2xl border border-slate-300');
      expect(src).toContain('focus:ring-4 focus:ring-[#0A5C8C]/15');
      expect(src).toContain('min-h-[48px]');
      expect(src).toContain('hover:-translate-y-1');
      expect(src).toContain('tabular-nums');
    }
  });
});
