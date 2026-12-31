import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 86 slice S3 web-base-web — đích nhận tiêu điểm chương
 * trình (tabIndex -1) thiếu kiểu viền solid ở nhánh focus:.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp khuyết
 * forced-colors Highlight/GrayText, trả tiêu điểm tiền kiểm
 * visibility/inert/aria-hidden lùi main, aria-label khớp chữ
 * hiện, đích chạm 44px; các lớp đó đã phủ rộng vòng 51–85 —
 * còn sót cụm đích chương trình chỉ khai độ dày/màu viền) →
 * Review (đối chiếu CSS Tailwind sinh thật: focus:outline-2 chỉ
 * là outline-width, focus:outline-[#003087] chỉ là màu, kiểu
 * viền solid nằm ở lớp focus:outline riêng — đúng ghi chú vòng
 * 64 S3 "outline-2 chỉ là độ dày"; globals.css chỉ cho kiểu
 * solid ở :focus-visible, mà tiêu điểm chương trình sau bấm
 * chuột không phải focus-visible) → Development (test đỏ
 * trước) → Testing (targeted + hồi quy a11y liên quan + tsc
 * nếu RAM đủ) → Review (diff chỉ 7 tệp src/components + test,
 * không Shell.tsx/globals.css, giữ nguyên chuỗi lớp cũ đã ghim
 * bằng cách thêm focus:outline sau chuỗi đó) → Publishing (1
 * commit branch slice, không merge/push).
 *
 * Khuyết thật: 13 đích tabIndex -1 trong 7 component (thông
 * báo/rỗng cây loại/tiêu đề panel liên hệ BaseCrudClient; vùng
 * kết quả/dòng đếm/trạng thái trang/tiêu đề panel
 * ChargeFeeBrowse; hộp lỗi ClientsDataPanel; dòng tổng
 * DiagnoseLookup; hộp tải OrgsClient/SystemAppsClient; vùng
 * kết quả/dòng đếm ServerPagedBrowse) nhận tiêu điểm bằng mã
 * sau thao tác chuột (tìm kiếm, phân trang tới biên, mở panel,
 * thử tải lại) nhưng chỉ có focus:outline-2 + lệch + màu và
 * focus:forced-colors:outline-[Highlight] (màu hệ thống) —
 * không lớp nào đặt outline-style nên viền không vẽ ở giao
 * diện thường lẫn forced-colors, người dùng không thấy tiêu
 * điểm đang ở đâu dù vòng 67/68 đã chủ đích cho các đích này
 * viền focus: thấy được cả khi bấm chuột.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca),
 * Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const crud = read('src/components/BaseCrudClient.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const orgs = read('src/components/OrgsClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const apps = read('src/components/SystemAppsClient.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

// Chuỗi lớp cũ vòng 67/68 đã ghim, nay kèm kiểu solid ngay sau.
const SOLID_FOCUS_CLS =
  'focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] ' +
  'focus:forced-colors:outline-[Highlight] focus:outline';

describe('vòng 86 S3 — đích tiêu điểm chương trình có kiểu viền solid', () => {
  it('BaseCrudClient: thông báo/rỗng cây loại/tiêu đề panel liên hệ đủ 3', () => {
    expect(count(crud, SOLID_FOCUS_CLS)).toBe(3);
  });

  it('ChargeFeeBrowse: vùng kết quả/dòng đếm/trạng thái trang/tiêu đề panel đủ 4', () => {
    expect(count(charge, SOLID_FOCUS_CLS)).toBe(4);
  });

  it('ClientsDataPanel + DiagnoseLookup: hộp lỗi và dòng tổng', () => {
    expect(count(clients, SOLID_FOCUS_CLS)).toBe(1);
    expect(count(diagnose, SOLID_FOCUS_CLS)).toBe(1);
  });

  it('OrgsClient + SystemAppsClient: hộp tải nhận tiêu điểm khi thử tải lại', () => {
    expect(count(orgs, SOLID_FOCUS_CLS)).toBe(1);
    expect(count(apps, SOLID_FOCUS_CLS)).toBe(1);
  });

  it('ServerPagedBrowse: vùng kết quả/dòng đếm đủ 2', () => {
    expect(count(browse, SOLID_FOCUS_CLS)).toBe(2);
  });

  it('không còn đích focus:outline-2 nào thiếu focus:outline trong 7 tệp', () => {
    for (const src of [crud, charge, clients, diagnose, orgs, browse, apps]) {
      expect(count(src, 'focus:outline-2')).toBe(count(src, SOLID_FOCUS_CLS));
    }
  });
});
