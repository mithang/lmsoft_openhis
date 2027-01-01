import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 13 — S2 UI (chỉ src/app): mã thô còn sót sau vòng 12.
 *
 * Defect thật:
 * - Blzt là MÃ SỐ trạng thái văn bản (schema nullableStrNum, dữ liệu
 *   mẫu Blzt: 0) nhưng chi tiết Cây bệnh án + Xem trước hồ sơ ghi
 *   nhãn 'Trạng thái' như thể giá trị là tên trạng thái đọc được.
 * - Yzzt là MÃ SỐ trạng thái y lệnh (schema nullableNum, dữ liệu
 *   mẫu Yzzt: 4) nhưng chi tiết Y lệnh cũng ghi 'Trạng thái'.
 * - languageType ở chi tiết người dùng hiện mã thô dưới nhãn
 *   'Ngôn ngữ' (vd 'en'); portal gốc/base-web/OR đã xác minh
 *   'en' = Tiếng Anh, mã lạ giữ nguyên mã, rỗng hiện '—'.
 * Sửa nhãn/hiển thị cho đúng nghĩa, KHÔNG bịa bảng dịch mã
 * Blzt/Yzzt (chưa có căn cứ từng số là gì) và không đổi
 * field/key/giá trị gửi đi. Mẫu 3 giữ nguyên: một xanh #003087,
 * không gradient, chữ tiếng Việt có dấu.
 * Residual: Bazt (Trạng thái bệnh án) chưa đủ căn cứ là mã hay tên
 * nên giữ nguyên; nhãn trong src/components do worker khác.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const cay = read('src/app/cay-benh-an/page.tsx');
const xemTruoc = read('src/app/ho-so/xem-truoc/page.tsx');
const yLenh = read('src/app/y-lenh/page.tsx');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');

describe('MRQC r13 S2 — mã số trạng thái phải ghi nhãn Mã', () => {
  it('Blzt ở cây bệnh án + xem trước là Mã trạng thái văn bản', () => {
    for (const src of [cay, xemTruoc]) {
      expect(src).toContain("{ key: 'Blzt', label: 'Mã trạng thái văn bản', field: 'Blzt' }");
      expect(src).not.toContain("label: 'Trạng thái', field: 'Blzt'");
    }
  });

  it('Yzzt ở chi tiết y lệnh là Mã trạng thái y lệnh', () => {
    expect(yLenh).toContain("{ key: 'Yzzt', label: 'Mã trạng thái y lệnh', field: 'Yzzt' }");
    expect(yLenh).not.toContain("label: 'Trạng thái', field: 'Yzzt'");
  });
});

describe('MRQC r13 S2 — Ngôn ngữ không hiện mã thô en', () => {
  it('helper languageTypeLabel: en là Tiếng Anh, rỗng là —, mã lạ giữ mã', () => {
    expect(userDetail).toContain('export function languageTypeLabel');
    expect(userDetail).toContain("if (code === 'en') return 'Tiếng Anh';");
    expect(userDetail).toContain("if (!code) return '—';");
    expect(userDetail).toContain('return code;');
  });

  it('chi tiết người dùng dùng languageTypeLabel thay vì text thô', () => {
    expect(userDetail).toContain('<Field label="Ngôn ngữ" value={languageTypeLabel(row.languageType)} />');
    expect(userDetail).not.toContain('value={text(row.languageType)}');
  });
});

describe('MRQC r13 S2 — không đổi dữ liệu, mẫu 3 giữ nguyên', () => {
  it('field/key/apiPath giữ nguyên ở các trang đã sửa nhãn', () => {
    expect(cay).toContain('apiPath="/api/qc/cay-benh-an"');
    expect(yLenh).toContain('apiPath="/api/qc/y-lenh"');
    for (const src of [cay, xemTruoc, yLenh, userDetail]) {
      expect(src).not.toMatch(/gradient/);
      expect(src).not.toMatch(/text-xs/);
    }
  });
});
