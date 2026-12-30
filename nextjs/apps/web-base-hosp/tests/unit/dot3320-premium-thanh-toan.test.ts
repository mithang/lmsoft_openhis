import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3320 PREMIUM đợt 5 thanh toán: hero tài chính hai cột (panel
 * kính chỉ số cấu hình, giá trị căn phải tabular, pill đếm chỉ số
 * thật, quy trình thẻ kính nhãn Bước + mũi tên nối, biểu tượng cả
 * mobile) + phạm vi CSS module riêng nhóm Thanh toán bọc đủ 14 màn
 * (bảng tài chính đầu đậm dính trên/zebra/vệt trái, ô số căn phải,
 * pill đếm gradient, panel kính, mobile, giảm chuyển động) + 3
 * panel client sâu hơn (KPI căn phải đánh số, bảng dính đầu, pill
 * đếm gradient, trạng thái biểu tượng vòng tròn, dòng chọn có dấu
 * tích). Chỉ trình bày: giữ nguyên id/testid/aria/API/nghiệp vụ/số
 * liệu thật, tiếng Việt có dấu, không sửa globals.css/nhóm khác.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const tt = 'src/app/thanh-toan';

const hero = read(`${tt}/ThanhToanHero.tsx`);
const scope = read(`${tt}/ThanhToanFinanceScope.tsx`);
const css = read(`${tt}/thanh-toan-premium.module.css`);
const gzyb = read(`${tt}/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx`);
const wardHead = read(`${tt}/khu-phong/WardHeadSelectClient.tsx`);
const agri = read(`${tt}/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx`);

describe('dot-3320 hero tài chính hai cột + quy trình thẻ kính', () => {
  it('panel kính chỉ số căn phải, pill đếm thật, lớp trang trí mới', () => {
    expect(hero).toContain('data-mau3="s5"');
    expect(hero).toContain('w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white');
    expect(hero).toContain('Chỉ số cấu hình');
    expect(hero).toContain('{highlights.length} chỉ số');
    expect(hero).not.toContain('backdrop-blur');
    expect(hero).not.toContain('gradient');
    expect(hero).toContain('text-[22px] font-bold leading-snug tracking-tight text-[#003087] tabular-nums');
    expect(hero).toContain("String(hi + 1).padStart(2, '0')");
    expect(hero).toContain('data-testid="thanh-toan-chips"');
    expect(hero).toContain('min-h-[32px]');
    expect(hero).toContain('flex h-11 w-11 shrink-0');
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('data-testid="thanh-toan-flow"');
    expect(hero).not.toContain('<button');
    expect(hero).not.toContain('fetch(');
    expect(hero).not.toContain('href=');
  });

  it('quy trình thẻ kính có nhãn Bước và mũi tên nối', () => {
    expect(hero).toContain('Bước {i + 1}');
    expect(hero).toContain('flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#003087]');
    expect(hero).toContain('aria-label="Quy trình thao tác trên màn hình"');
  });

  it('đủ 14 màn bọc phạm vi tài chính, giữ hero/flow gốc', () => {
    const dirs = readdirSync(join(appRoot, tt), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(dirs).toHaveLength(14);
    for (const slug of dirs) {
      const page = read(`${tt}/${slug}/page.tsx`);
      expect(page, slug).toContain(
        "import { ThanhToanHero } from '../ThanhToanHero';",
      );
      expect(page, slug).toContain(
        "import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';",
      );
      expect(page, slug).toContain('<ThanhToanFinanceScope>');
      expect(page, slug).toContain('</ThanhToanFinanceScope>');
      expect(page, slug).toContain('<ThanhToanHero');
      expect(page, slug).toContain('flow={[');
    }
    expect(scope).toContain('export function ThanhToanFinanceScope');
    expect(scope).toContain('data-mau3-scope="s5"');
    expect(scope).toContain("from './thanh-toan-premium.module.css'");
    expect(scope).not.toContain('fetch(');
    expect(scope).not.toContain('<button');
  });
});

describe('dot-3320 CSS module phạm vi thanh toán', () => {
  it('bảng tài chính, ô số căn phải, pill đếm, panel kính', () => {
    expect(css).toContain('.scope :global(.bh-crud3292)');
    expect(css).not.toContain('linear-gradient');
    expect(css).toContain('background: #003087;');
    expect(css).toContain('position: sticky');
    expect(css).toContain('.scope :global(input[type="number"])');
    expect(css).toContain('text-align: right');
    expect(css).toContain('font-variant-numeric: tabular-nums');
    expect(css).toContain('.scope :global(.bh-crud3292 .bh-count-pill)');
    expect(css).toContain('backdrop-filter: none;');
    expect(css).toContain('background: #ffffff;');
  });

  it('mobile + giảm chuyển động + cân bằng ngoặc', () => {
    expect(css).toContain('@media (max-width: 640px)');
    expect(css).toContain('flex: 1 1 100%');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    const open = (css.match(/\{/g) ?? []).length;
    const close = (css.match(/\}/g) ?? []).length;
    expect(open).toBeGreaterThan(0);
    expect(open - close).toBe(0);
    // Không selector toàn cục trần ngoài phạm vi .scope.
    for (const line of css.split('\n')) {
      const t = line.trim();
      if (t.endsWith('{') && !t.startsWith('@') && !t.startsWith('/*')) {
        expect(t.startsWith('.scope'), t).toBe(true);
      }
    }
  });
});

describe('dot-3320 panel client premium sâu', () => {
  it('ba panel: KPI căn phải đánh số, bảng dính đầu, pill đếm', () => {
    for (const src of [gzyb, wardHead, agri]) {
      expect(src).toContain('min-[480px]:grid-cols-2');
      expect(src).toContain('.map((k, ki) => (');
      expect(src).toContain('sticky top-0 z-10');
      expect(src).toContain('max-h-[72vh] overflow-auto rounded-lg');
      expect(src).toContain('min-h-[44px]');
      expect(src).not.toContain('bg-gradient');
      expect(src).toContain('role="status"');
      expect(src).toContain('rounded-md border border-slate-300');
      expect(src).toContain('focus:ring-2 focus:ring-[#003087]/20');
      expect(src).toContain('hover:bg-[#00215C]');
      expect(src).toContain('tabular-nums');
    }
  });

  it('BHYT: cột tiền căn phải mở rộng, giữ id/API/số liệu thật', () => {
    expect(gzyb).toContain('_PRICE|_AMOUNT|_FEE|_RATE|_MONEY|_JE|_DJ|_BL');
    expect(gzyb).toContain('text-right font-semibold tabular-nums');
    expect(gzyb).toContain('min-w-[680px]');
    for (const keep of [
      'id="gzyb-catalogue"',
      'id="gzyb-search-button"',
      'id="gzyb-maxlsh-button"',
      'data-testid="gzyb-count"',
      'GzybBaseInfo_CatalogueData',
      'GzybBaseInfo_GetVer',
      'GzybBaseInfo_GetGzybItemCode_MaxLsh',
      "records === null ? '—' : String(records)",
      '(page / totalPages) * 100',
    ]) {
      expect(gzyb).toContain(keep);
    }
  });

  it('khu bệnh: nút chọn gradient + dấu tích khi đang chọn', () => {
    expect(wardHead).toContain('selectedGh === r.gh');
    expect(wardHead).toContain('aria-pressed={selectedGh === r.gh}');
    expect(wardHead).toContain("'bg-[#003087] text-white'");
    expect(wardHead).not.toContain('bg-gradient');
    expect(wardHead).toContain('data-testid="ward-head-count"');
    expect(wardHead).toContain('data-testid="ward-head-filtered-count"');
    expect(wardHead).toContain('justify-between gap-3');
  });

  it('BH nông nghiệp: badge thứ tự căn phải, giữ chọn/đếm', () => {
    expect(agri).toContain('text-right font-semibold tabular-nums');
    expect(agri).toContain('selectedCode === r.dlCode');
    expect(agri).toContain('data-testid="agri-count"');
    expect(agri).toContain('data-testid="agri-empty"');
    expect(agri).toContain('mzzybzLabel(r.mzzybz)');
    expect(agri).toContain('justify-between gap-3');
  });
});
