import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 78 slice S3 web-base-web — đóng residual vòng 77:
 * 5 vạch trái BaseCrudClient, huy hiệu phạm vi + hai chip
 * chú giải VisitNumChart, vạch trái hộp lỗi Mau3States còn
 * thiếu Highlight/GrayText ở forced-colors vì guard chuỗi
 * lớp chính xác của test cũ (round59/60-s2, round74-s2,
 * round71-s2) chặn thêm lớp. Vòng này thêm lớp và cập nhật
 * các guard đó đúng hiện tại, không nới lỏng nội dung guard.
 *
 * Quy trình 6 bước: Planning (rà residual vòng 77, chọn 3
 * component: BaseCrudClient/VisitNumChart/Mau3States) →
 * Review (đối chiếu mẫu vòng 73–77, liệt kê mọi guard ghim
 * chuỗi chính xác quanh 9 điểm sửa) → Development (test đỏ
 * trước, thêm lớp forced-colors cuối className để guard
 * chuỗi con không đóng ngoặc giữ nguyên, cập nhật guard
 * chuỗi đầy đủ/đếm số) → Testing (targeted vitest + test
 * guard liên quan + tsc nếu RAM đủ) → Review (quét lại mọi
 * dòng border-l trong 3 component, diff không chạm
 * Shell/globals/src/app) → Publishing (1 commit trên branch
 * slice, không merge/push — parent quyết).
 *
 * Lỗi thật: ở forced-colors (Windows High Contrast), màu
 * vạch tác giả (#003087/đỏ/xám #768692) bị cưỡng bức về
 * cùng màu viền thường, vạch phân biệt trạng thái lỗi/cảnh
 * báo/phạm vi/chú giải biến mất trong khi các hộp khác đã
 * có Highlight. Nay vạch xanh/đỏ lấy Highlight, vạch xám
 * chú giải nội trú lấy GrayText như vòng 71–77.
 *
 * Residual còn lại: dòng chữ SSO LoginForm (round74/76-s2)
 * và các điểm focus BaseCrudClient bị ghim ngữ cảnh chính
 * xác (round26/34/52/64/68) — ngoài 3 component vòng này.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const visit = read('src/components/VisitNumChart.tsx');
const states = read('src/components/Mau3States.tsx');

describe('vòng 78 S3 — 5 vạch residual BaseCrudClient có Highlight', () => {
  it('hộp lỗi đỏ + bốn hộp alert xanh đều đủ 15/15 vạch Highlight', () => {
    expect(count(crud, 'border-l-[#003087]')).toBe(14);
    expect(count(crud, 'border-l-red-700')).toBe(1);
    expect(count(crud, 'forced-colors:border-l-[Highlight]')).toBe(15);
    // Bốn hộp alert (round60-s2) mang Highlight cuối className.
    expect(
      crud.match(
        /<p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-\[#d0d7de\] border-l-4 border-l-\[#003087\] bg-white px-3 py-2 text-sm font-medium text-\[#003087\] forced-colors:border-l-\[Highlight\]">/g, // vòng 84 S2: rounded-none về rounded-sm
      ),
    ).toHaveLength(4);
    // Hộp lỗi đỏ (round59-s2) giữ variant gỡ vạch alert lồng.
    expect(crud).toContain(
      '<div className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0 forced-colors:border-l-[Highlight]">',
    );
  });
});

describe('vòng 78 S3 — huy hiệu + chip chú giải VisitNumChart', () => {
  it('huy hiệu phạm vi và chip ngoại trú Highlight, chip nội trú GrayText', () => {
    expect(count(visit, 'border-l-[#003087]')).toBe(5);
    expect(count(visit, 'border-l-[#768692]')).toBe(2);
    expect(count(visit, 'forced-colors:border-l-[Highlight]')).toBe(5);
    expect(count(visit, 'forced-colors:border-l-[GrayText]')).toBe(2);
    expect(visit).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left text-sm font-bold text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(visit).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(visit).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#768692] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[GrayText]">',
    );
  });
});

describe('vòng 78 S3 — vạch trái hộp lỗi Mau3States có Highlight', () => {
  it('cả hộp tải và hộp lỗi đều Highlight, role giữ nguyên', () => {
    expect(count(states, 'forced-colors:border-l-[Highlight]')).toBe(2);
    expect(states).toContain(
      '<div className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-red-800 shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(states).toContain('<div role="alert" className="!border-l-0 !pl-0">');
  });
});

describe('vòng 78 S3 — không còn vạch nhấn thiếu forced-colors', () => {
  it('mọi dòng border-l màu tác giả trong 3 component đều kèm Highlight/GrayText', () => {
    for (const src of [crud, visit, states]) {
      for (const line of src.split('\n')) {
        if (line.includes('border-l-[#003087]') || line.includes('border-l-red-700')) {
          expect(line).toContain('forced-colors:border-l-[Highlight]');
        }
        if (line.includes('border-l-[#768692]')) {
          expect(line).toContain('forced-colors:border-l-[GrayText]');
        }
      }
    }
  });
});
