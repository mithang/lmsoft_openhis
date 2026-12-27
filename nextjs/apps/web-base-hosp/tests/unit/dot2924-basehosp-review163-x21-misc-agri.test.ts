import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2924 (review163 slice5, X-21): control >=44px cho
 * khoa-phong (DeptWard), giuong-benh (WardBedClient),
 * chon-co-so, nut-chuc-nang (ModuleButton), thu-vien-chung
 * (trang khong co control rieng, tab dung chung ngoai pham vi)
 * + AgriSelectClient. Residual r162: select h38, Luu h36,
 * Thu lai/Tai lai h32, checkbox 24 (label hit area 44).
 * Agri options 0 khi chua chon: prompt trang thai tu dot-2917,
 * khong bia dong. WardBed Sett shed: ghi chua xac dinh that,
 * khong Tong 0/rong gia, khong bat Sett API.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const dept = read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
const moduleBtn = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const wardBed = read('src/components/WardBedClient.tsx');
const chon = read('src/app/chon-co-so/page.tsx');
const thuVien = read('src/app/he-thong/thu-vien-chung/page.tsx');
const giuong = read('src/app/thanh-toan/giuong-benh/page.tsx');
const agri = read(
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
);
const scope = [dept, moduleBtn, wardBed, chon, agri];

describe('dot2924 X-21 control >=44px pham vi slice5', () => {
  it('DeptWard: select/Luu/Tai lai/label checkbox deu min-h 44', () => {
    expect(dept).toContain('min-h-[44px] min-w-64');
    expect(dept.match(/inline-flex min-h-\[44px\] items-center rounded-md bg-red-700/g)).toHaveLength(2);
    expect(dept).toContain('inline-flex min-h-[44px] items-center rounded-md bg-blue-700');
    expect(dept).toContain('flex min-h-[44px] items-center gap-2 text-sm text-slate-900');
  });

  it('ModuleButton: input/btn/ghost/Thu lai/Huy tat ca/checkbox label 44', () => {
    expect(moduleBtn).toContain("'min-h-[44px] w-full rounded-md border");
    expect(moduleBtn.match(/inline-flex min-h-\[44px\] items-center justify-center rounded-md/g)).toHaveLength(3);
    expect(moduleBtn.match(/inline-flex min-h-\[44px\] items-center underline/g)).toHaveLength(2);
    // details + form checkbox label (auth da 44 tu truoc = tong 3)
    expect(moduleBtn.match(/flex min-h-\[44px\] items-center gap-2 text-sm text-slate-700/g)).toHaveLength(3);
  });

  it('WardBed: Thu lai/select/2 tab/o giuong 44, Sett shed ghi that', () => {
    expect(wardBed).toContain('mt-3 inline-flex min-h-[44px] items-center rounded-md bg-red-700');
    expect(wardBed).toContain('min-h-[44px] rounded-md border border-slate-300 bg-white');
    expect(wardBed.match(/inline-flex min-h-\[44px\] items-center rounded-md px-3 py-2/g)).toHaveLength(2);
    expect(wardBed).toContain('min-h-[44px] rounded-md border p-4 text-left');
    expect(wardBed).toContain('Sett.API không khả dụng');
    expect(wardBed).toContain('không phải khu rỗng thật');
  });

  it('chon-co-so link 44; thu-vien/giuong trang khong control rieng nho', () => {
    expect(chon).toContain('inline-flex min-h-[44px] items-center font-medium text-blue-700 underline');
    expect(thuVien).not.toContain('<button');
    expect(thuVien).not.toContain('<input');
    expect(giuong).not.toContain('<button');
    expect(giuong).toContain('<WardBedClient />');
  });

  it('Agri da 44 + options 0 chua chon ghi trang thai, khong bia', () => {
    expect(agri).toContain("'min-h-[44px] w-full min-w-0");
    expect(agri).toContain("'inline-flex min-h-[44px] items-center rounded-md bg-teal-700");
    expect(agri).toContain('Chưa tải danh sách — bấm nút Tải phía trên');
    expect(agri).toContain('disabled={busy || rows === null || filtered.length === 0}');
  });

  it('khong con class control nho khong kem min-h trong pham vi', () => {
    for (const src of scope) {
      for (const line of src.split('\n')) {
        if (/className=.*(py-1\.5|py-2\b)/.test(line) && /<(button|input|select|a )|btn|inputCls|inputClass/.test(line)) {
          expect(line, line.trim()).toContain('min-h-[44px]');
        }
      }
      expect(src).not.toMatch(/min-[hw]-\[(?:[0-9]|[12][0-9]|3[0-9]|4[0-3])px\]/);
    }
  });
});
