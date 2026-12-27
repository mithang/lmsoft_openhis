import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2933 (review164 slice5b, respawn dot-2931): AgriSelect +
 * WardBed (giuong-benh/phong-benh scope) — nhan Tong dung scope
 * tung nguon, select 44px/aria, rong/loi khong gia, Sett shed
 * fail-closed (khong bat Sett, khong Tong 0 gia).
 * Defect: WardBed countLabel gop loadError=sett??area nen loi
 * khu xoa so BN da biet va Sett shed xoa so khu da biet; khu da
 * chon treo sau retry/loi BaseAPI lam scope luoi khong kiem
 * chung duoc. Agri: select thieu describedby nhan Tong, bang
 * loc rong khong co dong giai thich scope.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const ward = read('src/components/WardBedClient.tsx');
const agri = read(
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
);

describe('dot2933 WardBed nhan dung scope tung nguon', () => {
  it('bo loadError gop, countLabel tach areaError/settError', () => {
    expect(ward).not.toContain('const loadError');
    expect(ward).toContain("'Chưa xác định tổng số khu bệnh'");
    expect(ward).toContain('`${areaCounts.length} khu bệnh`');
    expect(ward).toContain("'Chưa xác định tổng số bệnh nhân nội trú'");
    expect(ward).toContain('`${patients.length} bệnh nhân nội trú`');
    expect(ward).toContain(
      "'Đang tải — chưa xác định tổng số khu bệnh · chưa xác định tổng số bệnh nhân nội trú'",
    );
  });

  it('Sett shed fail-closed: chua xac dinh, khong rong/Tong 0 gia', () => {
    expect(ward).toContain('Chưa xác định tổng số giường đang có bệnh nhân — Sett.API không khả dụng');
    expect(ward).toContain('không phải khu rỗng thật');
    expect(ward).toContain("data-testid=\"bed-grid-unavailable\"");
    expect(ward).not.toContain('Tổng 0 giường');
  });

  it('khu treo sau retry/loi quay ve Tat ca cho luoi/ten/select', () => {
    expect(ward).toContain('const effectiveSelectedArea =');
    expect(ward).toContain('effectiveSelectedArea === ALL_AREAS ? null : effectiveSelectedArea');
    expect(ward).toContain('value={effectiveSelectedArea}');
    expect(ward).toContain('effectiveSelectedArea === ALL_AREAS\n      ? \'Tất cả các khu\'');
  });

  it('select khu 44px + label + describedby loi/dem, disabled khi loi/rong that', () => {
    expect(ward).toContain('min-h-[44px] rounded-md border border-slate-300 bg-white');
    expect(ward).toContain('<label htmlFor="ward-bed-area"');
    expect(ward).toContain("aria-describedby={areaError ? 'ward-bed-area-error' : 'ward-bed-count'}");
    expect(ward).toContain('disabled={areaError !== null || areaCounts.length === 0}');
    expect(ward).toContain('<p id="ward-bed-count" data-testid="ward-bed-count"');
  });
});

describe('dot2933 AgriSelect scope/aria/rong', () => {
  it('Tong theo rows goc, loc tach rieng, select describedby nhan Tong', () => {
    expect(agri).toContain('total: rows !== null ? rows.length : null');
    expect(agri).toContain('{filtered.length} phân loại khớp');
    expect(agri).toContain('<p id="agri-count" data-testid="agri-count"');
    expect(agri).toContain('aria-describedby="agri-count"');
    expect(agri).toContain('<label htmlFor="agri-select"');
  });

  it('select 44px, disabled chua tai/loi/rong/loc rong, prompt trang thai', () => {
    expect(agri).toContain("'min-h-[44px] w-full min-w-0");
    expect(agri).toContain('disabled={busy || rows === null || filtered.length === 0}');
    expect(agri).toContain('Chưa tải danh sách — bấm nút Tải phía trên');
    expect(agri).toContain('Không tải được danh sách — chưa xác định');
    expect(agri).toContain('rỗng thật');
  });

  it('bang loc rong co dong giai thich, khong gia rong that', () => {
    expect(agri).toContain('Không có phân loại nào khớp từ khóa — tổng số phân loại hiệu lực');
    expect(agri).toContain('không phải rỗng thật.');
    expect(agri).toContain('colSpan={5}');
  });
});
