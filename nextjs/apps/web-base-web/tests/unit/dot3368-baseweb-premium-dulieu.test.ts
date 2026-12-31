import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3368 slice 3/6 vòng 4 web-base-web (respawn dot-3364): premium
 * ocean xanh biển + trắng nghiêm túc cho dữ liệu cơ bản / danh mục
 * thuốc / danh mục thu phí. Khóa: hero gradient ocean dùng chung,
 * thẻ trắng bọc nội dung, bảng cuộn trong khung (his-crud-table +
 * min-w-0, mobile không tràn ngang trang), nút/ô nhập/tab ≥44px,
 * focus-visible ring ocean, hết teal/amber/slate trong phạm vi,
 * tiếng Việt có dấu, không đổi logic/API (action/testid giữ nguyên).
 */
const read = (p: string) => readFileSync(p, 'utf8');
const hero = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
const shell = read('src/app/du-lieu-co-ban/CatalogPageShell.tsx');
const client = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const drugList = read('src/app/danh-muc-thuoc/page.tsx');
const drugDetail = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
const feeList = read('src/app/danh-muc-thu-phi/page.tsx');
const feeDetail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot-3368 đầu trang + thẻ mẫu 3 dùng chung (cập nhật vòng 38 S4)', () => {
  it('đầu trắng vạch trên #003087, chữ tối, eyebrow xanh, nút quay lại ≥44px focus ring', () => {
    expect(hero).toContain('mb-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none');
    expect(hero).not.toContain('gradient');
    expect(hero).not.toContain('#073B5C');
    expect(hero).not.toContain('#0A4D73');
    expect(hero).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(hero).toContain('mb-4 inline-flex min-h-[44px] items-center gap-2.5 rounded-sm border border-[#768692] bg-white');
    expect(hero).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(hero).toContain('break-words text-2xl font-bold');
  });

  it('thẻ trắng viền xám full màn hình để bảng cuộn trong khung trên mobile', () => {
    expect(hero).toContain(
      'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5',
    );
  });

  it('CatalogPageShell dùng hero + thẻ, giữ nguyên ghi chú và data-testid chỉ-đọc', () => {
    expect(shell).toContain('<PremiumCatalogHero');
    expect(shell).toContain('eyebrow="Viet HIS — Dữ liệu cơ bản"');
    expect(shell).toContain('note="Phần ghi ở mục quản trị bên dưới."');
    expect(shell).toContain('noteTestId="readonly-note"');
    expect(shell).toContain('<PremiumCatalogCard label={title}>{children}</PremiumCatalogCard>');
  });
});

describe('dot-3368 bảng/nút/ô nhập dữ liệu cơ bản', () => {
  it('CatalogClient: bảng his-crud-table cuộn trong khung, tìm kiếm ≥44px focus #003087', () => {
    expect(client).toContain('className="his-crud-table min-w-0 max-w-full"');
    expect(client).toContain('min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white');
    expect(client).toContain('focus:border-[#003087] focus:ring-2 focus:ring-[#003087]');
    expect(client).not.toContain('var(--his-ocean-');
    expect(client).toContain('rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none');
  });

  it('nút chọn/phân trang ≥44px cả hai chiều, focus-visible ring #003087, disabled rõ', () => {
    expect(client).toContain('min-h-[44px] min-w-[44px]');
    expect(client).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(client).toContain('aria-disabled:cursor-not-allowed aria-disabled:border-[#D0D7DE] aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#4c6272]');
    expect(client).toContain('Trang trước');
    expect(client).toContain('Trang sau');
  });

  it('tab dạng bào chế: tab đang chọn nền #003087 phẳng, ≥44px, focus outline', () => {
    expect(tabs).toContain("'border-[#003087] bg-[#003087] text-white shadow-none'");
    expect(tabs).not.toContain('gradient');
    expect(tabs).toContain('min-h-[44px] min-w-[44px]');
    expect(tabs).toContain('focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]');
    expect(tabs).toContain('Bảng dạng bào chế');
    expect(tabs).toContain('Liên hệ cách dùng');
  });

  it('liên hệ cách dùng + bác sĩ theo chức vụ: select/nhãn/bảng mẫu 3, ≥44px', () => {
    expect(link).toContain('focus:border-[#003087]');
    expect(link).toContain('inline-flex min-h-[44px] items-center rounded-sm border border-[#d0d7de] bg-white');
    expect(duty).toContain('mt-4 w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white p-2 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:p-3');
    expect(duty).toContain('[&_thead_th]:!bg-[#f0f4f5]');
    expect(duty).toContain('text-[#003087]');
  });
});

describe('dot-3368 danh mục thuốc + thu phí', () => {
  it('trang danh sách có hero + thẻ, giữ nguyên API/action quản trị', () => {
    expect(drugList).toContain('eyebrow="Viet HIS — Danh mục thuốc"');
    expect(drugList).toContain('<PremiumCatalogCard label="Danh sách thuốc">');
    expect(drugList).toContain('apiPath="/api/danh-muc/thuoc"');
    expect(drugList).toContain("listAction: 'SysMedicine_GetGridJson'");
    expect(feeList).toContain('eyebrow="Viet HIS — Danh mục thu phí"');
    expect(feeList).toContain('<PremiumCatalogCard label="Nhóm và hạng mục thu phí">');
    expect(feeList).toContain("listAction: 'SysChargeItem_GetGridJson'");
    expect(feeList).toContain('<ChargeItemYbblForm />');
  });

  it('trang chi tiết: hero + nút quay lại + thẻ, giữ data-testid tiêu đề và lookup gốc', () => {
    expect(drugDetail).toContain('titleTestId="medicine-detail-title"');
    expect(drugDetail).toContain('backHref="/danh-muc-thuoc"');
    expect(drugDetail).toContain('backLabel="Về danh mục thuốc"');
    expect(drugDetail).toContain('getMedicineByCode(code, resolveManageOrganizeId(operator))');
    expect(feeDetail).toContain('titleTestId="charge-item-detail-title"');
    expect(feeDetail).toContain('backHref="/danh-muc-thu-phi"');
    expect(feeDetail).toContain('backLabel="Về danh mục thu phí"');
    expect(feeDetail).toContain('getChargeItemByCode(code, resolveManageOrganizeId(operator))');
  });

  it('6 trang dữ liệu cơ bản độc lập + chẩn đoán đều có hero, không còn h1 trần', () => {
    for (const slug of [
      'chung-hau-dong-y',
      'don-vi-thuoc',
      'phan-loai-thuoc',
      'phuong-thuc-nhap-xuat',
      'vi-tri',
      'chan-doan',
    ]) {
      const page = read(`src/app/du-lieu-co-ban/${slug}/page.tsx`);
      expect(page, slug).toContain('<PremiumCatalogHero');
      expect(page, slug).not.toContain('text-slate-900');
    }
  });

  it('toàn phạm vi hết teal/amber/slate, chữ Việt có dấu giữ nguyên', () => {
    const files = [
      ...tsxFiles('src/app/du-lieu-co-ban'),
      ...tsxFiles('src/app/danh-muc-thuoc'),
      ...tsxFiles('src/app/danh-muc-thu-phi'),
    ];
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const s = read(f);
      expect(s, f).not.toMatch(/teal-|amber-|slate-/);
    }
    expect(drugList).toContain('Phần ghi ở mục quản trị bên dưới.');
    expect(feeList).toContain('Danh mục thu phí');
  });
});
