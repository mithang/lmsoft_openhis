import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 67 slice S3 web-base-web — a11y ChargeFeeBrowse +
 * ServerPagedBrowse + OceanConfirmDialog, ba họ lỗi thật:
 *
 * 1. Nút nhóm thu phí đang xem khai aria-pressed=true +
 *    aria-controls tới panel hạng mục, nhưng bấm lại chính nút
 *    đó không đóng được panel (handler luôn đặt lại cùng nhóm,
 *    tiêu điểm lại bị kéo về tiêu đề panel) — aria-pressed hứa
 *    trạng thái hai chiều mà thao tác thật không có, cùng họ
 *    lỗi vòng 66 S3 ở nút Xem chi tiết. Nay bấm lại nhóm đang
 *    xem thì đóng panel, tiêu điểm ở nguyên nút (nút không bị
 *    gỡ), aria-pressed về false, aria-controls gỡ theo, nhãn
 *    nói rõ bấm để đóng; mở nhóm khác giữ nguyên cách đưa tiêu
 *    điểm tới tiêu đề panel (vòng 22 S4).
 *
 * 2. Mọi viền tiêu điểm màu tác giả (#003087/red-700) trong ba
 *    tệp chưa có Highlight hệ thống ở forced-colors như vòng
 *    64–66 S3 đã ép cho các component khác — chế độ tương phản
 *    cao của Windows thay màu tác giả nên viền biến mất. Nay
 *    ép đủ: nút/ô nhập/liên kết/vùng bảng cuộn ngang dùng
 *    focus-visible, đích tiêu điểm chương trình (đếm kết quả,
 *    vùng kết quả, trạng thái trang, tiêu đề panel) và hai nút
 *    hộp thoại dùng focus (xem mục 3).
 *
 * 3. Đích tiêu điểm chương trình tabIndex={-1} chỉ có viền
 *    focus-visible: bấm chuột Tìm/phân trang/xem hạng mục rồi
 *    mã đưa tiêu điểm về dòng đếm/tiêu đề panel thì trình duyệt
 *    không coi là focus-visible (thao tác chuột) và cũng không
 *    có vòng ring dự phòng nên tiêu điểm nhảy đi mà mắt không
 *    thấy ở đâu, Tab tiếp theo đi từ chỗ vô hình. Hai nút hộp
 *    thoại có ring focus: nhưng ring là box-shadow, forced-
 *    colors xóa mất. Nay các đích chương trình có viền focus:
 *    thật (như hộp đang tải vòng 66), nút hộp thoại có viền
 *    Highlight ở forced-colors khi đang giữ tiêu điểm bất kể
 *    mở bằng chuột hay bàn phím (kèm ! để thắng focus:outline-
 *    none hiện có).
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const charge = read('src/components/ChargeFeeBrowse.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const dialog = read('src/components/OceanConfirmDialog.tsx');
const all: Array<[string, string]> = [
  ['ChargeFeeBrowse', charge],
  ['ServerPagedBrowse', browse],
  ['OceanConfirmDialog', dialog],
];

/** Mọi dòng khai viền tiêu điểm màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus(?:-visible)?:outline-(?:\[#003087\]|red-700)/.test(line) &&
        !line.includes('forced-colors:'),
    )
    .map((line) => line.trim().slice(0, 120));
}

describe('vòng 67 S3 — nút nhóm đang xem đóng/mở hai chiều đúng aria-pressed', () => {
  it('bấm lại nhóm đang xem thì đóng panel, nhóm khác thì mở/chuyển panel', () => {
    expect(charge).toContain(
      'onClick={() => setSelected(active ? null : { dlCode: code, dlmc: name })}',
    );
    expect(charge).toContain('aria-pressed={active}');
    expect(charge).toContain('aria-controls={active ? panelId : undefined}');
    expect(charge).toContain(
      "aria-label={`${active ? 'Đang xem' : 'Xem'} hạng mục của nhóm ${code}${name && name !== '—' ? ` ${name}` : ''}${active ? ' — bấm để đóng' : ''}`}",
    );
  });

  it('mở panel vẫn đưa tiêu điểm tới tiêu đề, đóng thì tiêu điểm ở nút (không gỡ nút)', () => {
    expect(charge).toContain('if (selected) panelHeadingRef.current?.focus();');
    expect(charge).toContain('ref={panelHeadingRef} tabIndex={-1}');
    expect(charge).toContain('{active ? \'Đang xem\' : \'Xem hạng mục\'}');
  });
});

describe('vòng 67 S3 — viền tiêu điểm có Highlight ở forced-colors', () => {
  it('không dòng viền tiêu điểm nào thiếu Highlight trong ba tệp', () => {
    for (const [name, src] of all) {
      expect(focusOutlineLinesWithoutHighlight(src), name).toEqual([]);
    }
  });

  it('đếm đúng số viền focus-visible/focus đã ép theo từng tệp', () => {
    // ChargeFeeBrowse: bảng cuộn ngang + nút chính/phụ + ô tìm
    // là focus-visible (4); vùng kết quả + đếm + trạng thái
    // trang + tiêu đề panel là đích chương trình focus: (4).
    expect(count(charge, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(4);
    expect(count(charge, 'focus:forced-colors:outline-[Highlight]')).toBe(4);
    // ServerPagedBrowse: bảng + nút chính/phụ + ô chọn + ô nhập
    // + liên kết Xem + nút xóa điều kiện là focus-visible (7);
    // vùng kết quả + đếm là đích chương trình focus: (2).
    expect(count(browse, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(7);
    expect(count(browse, 'focus:forced-colors:outline-[Highlight]')).toBe(2);
    // OceanConfirmDialog: Hủy + xác nhận thường + xác nhận phá
    // hủy, mỗi nút vừa focus-visible vừa focus ở forced-colors.
    expect(count(dialog, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(3);
    expect(count(dialog, 'focus:forced-colors:!outline-[Highlight]')).toBe(3);
  });
});

describe('vòng 67 S3 — đích tiêu điểm chương trình thấy được cả khi bấm chuột', () => {
  it('ChargeFeeBrowse: vùng kết quả/đếm/trạng thái trang/tiêu đề panel dùng viền focus:', () => {
    expect(charge).toContain(
      'ref={resultRef} tabIndex={-1} className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight]"', // vòng 70 S2: vùng kết quả trắng hết ngang căn trái
    );
    expect(count(charge, 'focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight]')).toBe(4);
  });

  it('ServerPagedBrowse: vùng kết quả/đếm dùng viền focus:, vùng bảng giữ focus-visible', () => {
    expect(browse).toContain(
      'ref={resultRef} tabIndex={-1} className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight]"', // vòng 70 S2: vùng kết quả trắng hết ngang căn trái
    );
    expect(count(browse, 'focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight]')).toBe(2);
    expect(browse).toContain('role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0}');
    expect(charge).toContain('role="region" aria-label="Bảng nhóm thu phí, cuộn ngang để xem thêm cột" tabIndex={0}');
  });

  it('hộp thoại giữ role/aria-modal, nút đủ 44px, mở focus nút Hủy an toàn', () => {
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('cancelRef.current?.focus();');
    expect(count(dialog, 'min-h-[44px]')).toBe(3);
    expect(count(dialog, 'min-w-[44px]')).toBe(3);
  });
});

describe('vòng 67 S3 — đích chạm 44px, vùng live không bọc nút, chữ có dấu', () => {
  it('nút/ô nhập/liên kết chính giữ min 44px, không tabIndex dương', () => {
    for (const [name, src] of all) {
      expect(count(src, 'min-h-[44px]'), name).toBeGreaterThanOrEqual(3);
      expect(src, name).not.toMatch(/tabIndex=\{[1-9]/);
      expect(src, name).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
    }
    expect(charge).toContain('role="status" aria-live="polite"');
    expect(browse).toContain('role="status" aria-live="polite"');
  });

  it('không tệp nào chứa chữ Hán và có chú thích tiếng Việt có dấu của vòng này', () => {
    for (const [name, src] of all) {
      expect(src, name).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src, name).toContain('Vòng 67 S3 a11y');
    }
  });
});
