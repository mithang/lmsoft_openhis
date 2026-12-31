import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 52 S6 web-base-web — review form/dialog:
 * - DiagnoseLookup: từ khóa > 200 ký tự là lỗi validation tại ô
 *   nhập (aria-invalid + aria-describedby tới câu lỗi tiếng Việt
 *   có dấu), chặn trước khi gọi BFF và giữ nguyên kết quả đang
 *   xem; sửa/xóa từ khóa gỡ lỗi cũ.
 * - AppOrgAuthClient: lỗi nhóm chưa chọn cơ sở đánh dấu
 *   aria-invalid lên ô tích như nhóm cột xuất, kèm mô tả lỗi.
 * - BaseCrudClient: chưa chọn loại từ điển thì lỗi gắn vào ô
 *   chọn + focus về ô đó, chặn trước khi tìm/thêm/sửa (không
 *   ghi dữ liệu); chọn loại xong gỡ lỗi.
 * - ChargeFeeBrowse: gợi ý dưới ô tìm nhóm thu phí được nối
 *   bằng aria-describedby thay vì chỉ hiện cho mắt.
 */
const read = (path: string) => readFileSync(path, 'utf8');

describe('vòng 52 S6 DiagnoseLookup validation gắn vào ô nhập', () => {
  const src = read('src/components/DiagnoseLookup.tsx');

  it('lỗi >200 ký tự vào keywordError, không xóa kết quả, không gọi BFF', () => {
    const branch = src.slice(
      src.indexOf('if (q.length > 200)'),
      src.indexOf('setKeywordError(null);', src.indexOf('if (q.length > 200)')),
    );
    expect(branch).toContain(
      "setKeywordError('Từ khóa tìm kiếm tối đa 200 ký tự, vui lòng rút ngắn rồi tìm lại')",
    );
    expect(branch).not.toContain('setResult(null)');
    expect(branch).not.toContain('setError(');
    expect(branch).not.toContain('load(');
    expect(branch).not.toContain('fetch(');
  });

  it('ô nhập aria-invalid + aria-describedby tới gợi ý và câu lỗi', () => {
    expect(src).toContain('id="chan-doan-search-hint"');
    expect(src).toContain('aria-invalid={keywordError ? true : undefined}');
    expect(src).toContain("'chan-doan-search-hint chan-doan-search-error'");
    expect(src).toContain('id="chan-doan-search-error"');
    expect(src).toContain('data-testid="chan-doan-search-error"');
    expect(src).toContain('{keywordError}');
  });

  it('sửa hoặc xóa từ khóa gỡ lỗi validation cũ', () => {
    expect(src).toContain('if (keywordError) setKeywordError(null);');
    const clear = src.slice(src.indexOf('data-testid="chan-doan-clear-search"'));
    expect(clear.slice(0, clear.indexOf('\n              Xóa từ khóa'))).toContain(
      'setKeywordError(null);',
    );
  });
});

describe('vòng 52 S6 AppOrgAuthClient lỗi nhóm đánh dấu ô tích', () => {
  const src = read('src/components/AppOrgAuthClient.tsx');

  it('ô tích cơ sở aria-invalid khi groupError, mô tả lỗi giữ nguyên', () => {
    const check = src.slice(src.indexOf('data-testid={`app-org-auth-check-${org.id}`}'));
    const tag = check.slice(0, check.indexOf('checked={checked.has(org.id)}'));
    expect(tag).toContain('aria-invalid={groupError ? true : undefined}');
    expect(tag).toContain('aria-describedby={groupError ? groupErrorId : undefined}');
  });

  it('lưu danh sách rỗng vẫn chặn trước khi ghi, lỗi tiếng Việt có dấu', () => {
    const save = src.slice(src.indexOf('function save()'));
    const guard = save.slice(0, save.indexOf('runWrite('));
    expect(guard).toContain('Chưa chọn cơ sở nào');
    expect(guard).toContain('return;');
  });
});

describe('vòng 52 S6 BaseCrudClient chưa chọn loại từ điển', () => {
  const src = read('src/components/BaseCrudClient.tsx');

  it('requireType chặn trước, gắn lỗi vào ô chọn và focus về ô đó', () => {
    const fn = src.slice(
      src.indexOf('function requireType()'),
      src.indexOf('// dot-2043', src.indexOf('function requireType()')),
    );
    expect(fn).toContain("setTypeError('Vui lòng chọn loại từ điển trước.')");
    expect(fn).toContain('typeSelectRef.current?.focus()');
    expect(fn).toContain('return false;');
    expect(fn).not.toContain('bffPost');
  });

  it('ô chọn bắt buộc, aria-invalid + aria-describedby tới câu lỗi', () => {
    expect(src).toContain('id={`${formIdPrefix}-items-type`}');
    expect(src).toContain('aria-required="true"');
    expect(src).toContain('aria-invalid={typeError ? true : undefined}');
    expect(src).toContain(
      'aria-describedby={typeError ? `${formIdPrefix}-items-type-error` : undefined}',
    );
    expect(src).toContain('id={`${formIdPrefix}-items-type-error`}');
    expect(src).toContain('{typeError}');
  });

  it('chọn loại xong gỡ lỗi; nút Hủy/Lưu biểu mẫu giữ nhãn rõ', () => {
    expect(src).toContain("setTypeError('');");
    expect(src).toContain("aria-label={`Lưu ${config.title}`}");
    expect(src).toContain("aria-label={`Hủy ${editingId ? 'sửa' : 'thêm mới'} ${config.title}`}");
    expect(src).toContain("confirmLabel: 'Hủy bỏ thay đổi'");
    expect(src).toContain("cancelLabel: 'Tiếp tục sửa'");
  });
});

describe('vòng 52 S6 ChargeFeeBrowse gợi ý nối vào ô tìm', () => {
  const src = read('src/components/ChargeFeeBrowse.tsx');

  it('aria-describedby trỏ tới đúng gợi ý tiếng Việt có dấu', () => {
    expect(src).toContain('aria-describedby="charge-category-search-hint"');
    expect(src).toContain('id="charge-category-search-hint"');
    expect(src).toContain('Gõ một phần tên hoặc mã nhóm rồi bấm Tìm nhóm thu phí');
  });
});
