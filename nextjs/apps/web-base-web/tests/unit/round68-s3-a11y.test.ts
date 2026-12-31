import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 68 slice S3 web-base-web — a11y BaseCrudClient +
 * ClientsDataPanel + DiagnoseLookup + ChargeFeeBrowse, ba họ
 * lỗi thật tiếp nối vòng 67:
 *
 * 1. DiagnoseLookup chưa từng được ép Highlight ở forced-
 *    colors: cả sáu dòng viền tiêu điểm màu tác giả (nút
 *    chính/phụ dùng chung, ô tìm, dòng tổng kết quả, nút thử
 *    tải lại, vùng bảng cuộn ngang) đều thiếu Highlight nên
 *    chế độ tương phản cao của Windows thay màu tác giả làm
 *    viền biến mất. Nay ép đủ như vòng 64–67; nút phân trang
 *    biên giữ GrayText vòng 63.
 *
 * 2. Đích tiêu điểm chương trình tabIndex={-1} còn sót chỉ có
 *    viền focus-visible (hộp thông báo + hộp rỗng cây loại +
 *    tiêu đề panel liên hệ của BaseCrudClient, hộp lỗi của
 *    ClientsDataPanel, dòng tổng của DiagnoseLookup): bấm
 *    chuột rồi mã đưa tiêu điểm tới đó thì trình duyệt không
 *    coi là focus-visible nên tiêu điểm nhảy đi vô hình. Nay
 *    dùng viền focus: thật kèm Highlight như vòng 67. Nút Tải
 *    lại ClientsDataPanel nhận lại tiêu điểm chương trình sau
 *    tải mà chỉ có focus:outline-none + focus-visible, không
 *    ring dự phòng như nút BaseCrudClient — thêm ring focus:
 *    để thấy được cả khi bấm chuột.
 *
 * 3. BaseCrudClient còn ba đường gỡ chính nút đang giữ tiêu
 *    điểm mà không trả tiêu điểm (rơi về body): Xóa điều kiện
 *    lọc (nút tự gỡ khi hết lọc, cả ở thanh lọc lẫn trạng thái
 *    rỗng), Hủy biểu mẫu chưa sửa (nút Hủy gỡ cùng biểu mẫu),
 *    Lưu thành công (nút Lưu gỡ cùng biểu mẫu, thông báo chỉ
 *    role="status"). Nay xóa lọc trả về ô từ khóa (ẩn ô từ
 *    khóa thì vùng bảng), hủy trả về nút Thêm mới/vùng bảng
 *    như điểm lùi sẵn có, lưu xong về dòng thông báo như lưu
 *    panel liên hệ vòng 26 — chỉ khi biểu mẫu vừa lưu vẫn là
 *    biểu mẫu hiện tại, không giật tiêu điểm của biểu mẫu mới.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const all: Array<[string, string]> = [
  ['BaseCrudClient', crud],
  ['ClientsDataPanel', clients],
  ['DiagnoseLookup', diagnose],
  ['ChargeFeeBrowse', charge],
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

const PROGRAMMATIC_FOCUS_CLS =
  'focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight]';

describe('vòng 68 S3 — viền tiêu điểm có Highlight ở forced-colors', () => {
  it('không dòng viền tiêu điểm nào thiếu Highlight trong bốn tệp', () => {
    for (const [name, src] of all) {
      expect(focusOutlineLinesWithoutHighlight(src), name).toEqual([]);
    }
  });

  it('DiagnoseLookup ép Highlight đủ nút/ô tìm/vùng bảng và đích chương trình', () => {
    // Nút chính + phụ + ô tìm + thử tải lại + vùng bảng là
    // focus-visible (5), dòng tổng kết quả giữ cả hai biến
    // thể như hộp thoại vòng 67 nên focus-visible là 6 và
    // đích chương trình focus: là 1.
    expect(count(diagnose, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
    expect(count(diagnose, 'focus:forced-colors:outline-[Highlight]')).toBe(1);
    // Nút phân trang biên khóa vẫn GrayText vòng 63.
    expect(diagnose).toContain('aria-disabled:forced-colors:!border-[GrayText]');
    expect(diagnose).toContain('aria-disabled:forced-colors:!text-[GrayText]');
  });
});

describe('vòng 68 S3 — đích tiêu điểm chương trình thấy được cả khi bấm chuột', () => {
  it('BaseCrudClient: thông báo/rỗng cây loại/tiêu đề panel dùng viền focus:', () => {
    expect(crud).toContain(`ref={noticeRef} tabIndex={-1} role="status"`);
    expect(crud).toContain(`ref={treeEmptyRef} tabIndex={-1} role="status"`);
    expect(crud).toContain(`ref={checkHeadingRef} tabIndex={-1}`);
    expect(count(crud, PROGRAMMATIC_FOCUS_CLS)).toBe(3);
  });

  it('ClientsDataPanel: hộp lỗi dùng viền focus:, nút Tải lại có ring dự phòng', () => {
    expect(clients).toContain('ref={errorRef} tabIndex={-1} role="alert"');
    expect(count(clients, PROGRAMMATIC_FOCUS_CLS)).toBe(1);
    expect(clients).toContain(
      'focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] aria-disabled:cursor-not-allowed',
    );
  });

  it('DiagnoseLookup: dòng tổng kết quả dùng viền focus:', () => {
    expect(diagnose).toContain('ref={totalRef} tabIndex={-1} role="status"');
    expect(count(diagnose, PROGRAMMATIC_FOCUS_CLS)).toBe(1);
  });

  it('ChargeFeeBrowse giữ nguyên bốn đích chương trình vòng 67', () => {
    expect(count(charge, PROGRAMMATIC_FOCUS_CLS)).toBe(4);
    expect(charge).toContain('aria-pressed={active}');
    expect(charge).toContain('onClick={() => setSelected(active ? null : { dlCode: code, dlmc: name })}');
  });
});

describe('vòng 68 S3 — đóng/xóa/lưu xong tiêu điểm không rơi về body', () => {
  it('xóa điều kiện lọc trả tiêu điểm về ô từ khóa, ẩn ô thì vùng bảng', () => {
    expect(crud).toContain('const keywordInputRef = useRef<HTMLInputElement | null>(null);');
    expect(crud).toContain('ref={keywordInputRef}');
    expect(crud).toContain(
      'if (keywordInputRef.current) keywordInputRef.current.focus();\n    else tableRegionRef.current?.focus();',
    );
  });

  it('hủy biểu mẫu trả tiêu điểm về nút Thêm mới/vùng bảng', () => {
    expect(crud).toContain(
      'setForm(null);\n    setEditingId(\'\');\n    // Vòng 68 S3 a11y',
    );
    expect(crud).toContain('focusAddOrTable();\n  }');
  });

  it('lưu thành công về dòng thông báo, chỉ khi vẫn là biểu mẫu vừa lưu', () => {
    expect(crud).toContain(
      'if (editReq.current.isLatest(token)) {\n        (noticeRef.current ?? tableRegionRef.current)?.focus();\n      }',
    );
  });
});

describe('vòng 68 S3 — đích chạm 44px, tên truy cập khớp chữ hiện, chữ có dấu', () => {
  it('nút/ô nhập giữ min 44px, không tabIndex dương, live không bọc nút', () => {
    for (const [name, src] of all) {
      expect(count(src, 'min-h-[44px]'), name).toBeGreaterThanOrEqual(3);
      expect(src, name).not.toMatch(/tabIndex=\{[1-9]/);
      expect(src, name).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
    }
  });

  it('tên truy cập bắt đầu bằng chữ hiện trên nút chính', () => {
    expect(diagnose).toContain('aria-label="Tìm kiếm chẩn đoán"');
    expect(diagnose).toContain('aria-label="Xóa từ khóa tìm kiếm chẩn đoán"');
    expect(diagnose).toContain('aria-label="Thử tải lại danh mục chẩn đoán"');
    expect(clients).toContain("'Tải lại dữ liệu khởi tạo phía máy khách'");
    expect(clients).toContain('aria-label="Xóa từ khóa tìm từ điển dùng chung"');
    expect(crud).toContain('aria-label={`Xóa điều kiện lọc ${config.title}`}');
  });

  it('không tệp nào chứa chữ Hán và có chú thích tiếng Việt có dấu của vòng này', () => {
    for (const [name, src] of all) {
      expect(src, name).not.toMatch(/[぀-ヿ㐀-鿿]/);
    }
    expect(crud).toContain('Vòng 68 S3 a11y');
    expect(clients).toContain('Vòng 68 S3 a11y');
    expect(diagnose).toContain('Vòng 68 S3 a11y');
  });
});
