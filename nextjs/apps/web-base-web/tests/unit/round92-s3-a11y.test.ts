import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 92 slice S3 web-base-web — phần tử đích của
 * aria-describedby (gợi ý/lỗi trường) nằm trong <label> bọc
 * điều khiển khiến chữ gợi ý/lỗi lọt vào tên truy cập của
 * điều khiển, rồi aria-describedby đọc lại lần nữa.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp
 * khuyết label/live region sau khi vòng 88–91 đóng cụm viền
 * focus forced-colors; còn 5 điểm đích aria-describedby nằm
 * trong label bọc: gợi ý tìm nhóm thu phí ChargeFeeBrowse,
 * gợi ý tìm từ điển ClientsDataPanel, lỗi mã hạng mục
 * BaseDot160Tools, lỗi loại từ điển + lỗi trường biểu mẫu
 * BaseCrudClient — mẫu đúng đã có ở DiagnoseLookup/LoginForm:
 * label chỉ chứa tiêu đề, gợi ý/lỗi nằm ngoài label và nối
 * bằng aria-describedby) → Review (tên truy cập tính từ nội
 * dung chữ của label trừ điều khiển lồng trong, nên gợi ý dài
 * thành một phần tên ô tìm kiếm và lỗi trường thành một phần
 * tên trường; trình đọc màn hình đọc gợi ý/lỗi hai lần, tên
 * điều khiển phình và đổi theo trạng thái lỗi; bấm vào chữ
 * gợi ý/lỗi cũng cướp tiêu điểm về điều khiển như bấm nhãn.
 * Sửa giữ nguyên hình học: khối bọc ngoài giữ đúng lớp của
 * label cũ, label chỉ còn tiêu đề nối htmlFor/id tường minh
 * hoặc bọc tiêu đề + điều khiển, gợi ý/lỗi ra ngoài label
 * nhưng vẫn trong khối bọc, giữ nguyên id đích, câu chữ,
 * data-testid, đích chạm 44px và một xanh #003087) →
 * Development (test đỏ trước) → Testing (targeted + hồi quy
 * a11y/form liên quan + tsc/eslint nếu RAM đủ) → Review
 * (diff chỉ 4 tệp src/components + test vòng 92, không
 * Shell.tsx/globals.css/src/app, không đổi nghiệp vụ/API/
 * testid) → Publishing (1 commit branch slice, không
 * merge/push — parent quyết).
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const chargeFee = read('src/components/ChargeFeeBrowse.tsx');
const clientsData = read('src/components/ClientsDataPanel.tsx');
const baseDot160 = read('src/components/BaseDot160Tools.tsx');
const baseCrud = read('src/components/BaseCrudClient.tsx');

/** Đoạn mã từ mốc đầu tới mốc cuối (không gồm mốc cuối). */
function segment(src: string, start: string, end: string): string {
  const from = src.indexOf(start);
  expect(from, `không thấy mốc đầu: ${start}`).toBeGreaterThanOrEqual(0);
  const to = src.indexOf(end, from);
  expect(to, `không thấy mốc cuối: ${end}`).toBeGreaterThan(from);
  return src.slice(from, to);
}

describe('vòng 92 S3 — gợi ý/lỗi aria-describedby nằm ngoài label', () => {
  it('ChargeFeeBrowse: label chỉ chứa tiêu đề, gợi ý ngoài label', () => {
    const label = segment(
      chargeFee,
      '<label htmlFor="charge-category-search-input"',
      '</label>',
    );
    expect(label).toContain('Tìm theo tên / mã nhóm');
    expect(label).not.toContain('charge-category-search-hint');
    expect(chargeFee).toContain('id="charge-category-search-input"');
    expect(chargeFee).toContain('aria-describedby="charge-category-search-hint"');
    expect(chargeFee).toContain('id="charge-category-search-hint"');
    expect(chargeFee).toContain('data-testid="charge-category-search"');
    expect(chargeFee).toContain(
      'Gõ một phần tên hoặc mã nhóm rồi bấm Tìm nhóm thu phí',
    );
  });

  it('ClientsDataPanel: label chỉ chứa tiêu đề, gợi ý ngoài label', () => {
    const label = segment(
      clientsData,
      '<label htmlFor="clients-data-search-input"',
      '</label>',
    );
    expect(label).toContain('Tìm loại hoặc mục từ điển');
    expect(label).not.toContain('clients-data-search-hint');
    expect(clientsData).toContain('id="clients-data-search-input"');
    expect(clientsData).toContain('aria-describedby="clients-data-search-hint"');
    expect(clientsData).toContain('id="clients-data-search-hint"');
    expect(clientsData).toContain(
      'Tìm theo mã hoặc tên, gõ không dấu vẫn khớp tên có dấu.',
    );
  });

  it('BaseDot160Tools: lỗi mã hạng mục ngoài label', () => {
    const label = segment(baseDot160, '<label htmlFor={xmbmId}', '</label>');
    expect(label).toContain('Mã hạng mục');
    expect(label).not.toContain('ybbl-error-xmbm');
    expect(baseDot160).toContain("aria-describedby={fieldError?.key === 'xmbm' ? 'ybbl-error-xmbm' : undefined}");
    expect(baseDot160).toContain('id="ybbl-error-xmbm"');
  });

  it('BaseCrudClient: lỗi loại từ điển ngoài label', () => {
    const label = segment(
      baseCrud,
      '<label htmlFor={`${formIdPrefix}-items-type`}',
      '</label>',
    );
    expect(label).toContain('Loại từ điển');
    // Thuộc tính aria-describedby của select vẫn nằm trong label;
    // phần tử lỗi (id=…) mới là thứ phải ra ngoài label.
    expect(label).not.toContain('id={`${formIdPrefix}-items-type-error`}');
    expect(baseCrud).toContain('id={`${formIdPrefix}-items-type-error`}');
  });

  it('BaseCrudClient: lỗi trường biểu mẫu ngoài label của trường', () => {
    const form = segment(
      baseCrud,
      'formFields(config.fields).filter((f) => isFieldVisible(f, form)).map((f) => (',
      'his-form-actions',
    );
    const labelClose = form.indexOf('</label>');
    const errorId = form.indexOf('id={crudFieldErrorId(formIdPrefix, f.name)}');
    expect(labelClose).toBeGreaterThanOrEqual(0);
    expect(errorId).toBeGreaterThan(labelClose);
    // Ô tích trạng thái vẫn trong label để giữ đích chạm 44px.
    expect(form.slice(0, labelClose)).toContain('Đang dùng');
    expect(form).toContain(
      'aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}',
    );
  });
});
