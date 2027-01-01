import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 40 — S2 UI mẫu 3, chỉ src/components.
 * Rà tại nền 9ca1a4282, ba lỗi thật còn sót:
 * - DrgGroupForm statusNote: trạng thái rỗng/toàn khoảng trắng
 *   hiện "—" qua cellText nhưng chú thích vẫn nói "Trạng thái do
 *   bộ xử lý trả (nguyên văn, chưa dịch)" — bộ xử lý không trả
 *   trạng thái nào mà chú thích khẳng định ngược lại. Thêm nhánh
 *   rỗng tiếng Việt có dấu, trạng thái thật giữ nguyên chú thích.
 * - BllxTree khung rỗng khi tìm kiếm: câu "Không có mẫu bệnh án
 *   nào khớp từ khóa “...”" chèn nguyên từ khóa người dùng gõ
 *   nhưng <p> không có lớp bẻ chuỗi — từ khóa chuỗi liền dài
 *   (mã/đường dẫn không khoảng trắng) ép tràn ngang mobile,
 *   trong khi dòng đếm ngay trên đã bẻ chuỗi từ vòng 38.
 * - OrgSwitchList: chưa có cơ sở nào thì câu rỗng hiện rõ (vòng
 *   35) nhưng <ul> danh sách vẫn render trống với viền bo góc —
 *   một khung/vạch trống trơn dưới câu rỗng, người xem tưởng
 *   danh sách bị lỗi hiển thị. Chỉ render danh sách khi có cơ sở.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, không gradient/đa màu trang trí.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const drg = read('src/components/DrgGroupForm.tsx');
const tree = read('src/components/BllxTree.tsx');
const org = read('src/components/OrgSwitchList.tsx');

describe('MRQC r40 S2 — DRG trạng thái rỗng có chú thích đúng', () => {
  it('statusNote rỗng/toàn khoảng trắng nói rõ bộ xử lý không trả trạng thái', () => {
    expect(drg).toContain(
      "if (!status || status.trim() === '') return 'Bộ xử lý không trả trạng thái cho hồ sơ này.';",
    );
    expect(drg).toContain("return 'Trạng thái do bộ xử lý trả (nguyên văn, chưa dịch).';");
    expect(drg).toContain('{cellText(single.result.status)} — {statusNote(single.result.status)}');
  });
});

describe('MRQC r40 S2 — BllxTree khung rỗng không tràn chuỗi liền mobile', () => {
  it('khung rỗng chèn từ khóa có min-w-0 + bẻ chuỗi liền, giữ role=status', () => {
    expect(tree).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">',
    );
    expect(tree).not.toContain(
      '<p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">',
    );
    expect(tree).toContain('Không có mẫu bệnh án nào khớp từ khóa “${query.trim()}”');
  });
});

describe('MRQC r40 S2 — OrgSwitchList không khung danh sách trống', () => {
  it('danh sách chỉ render khi có cơ sở, câu rỗng giữ nguyên', () => {
    expect(org).toContain('Chưa có cơ sở nào tài khoản được chuyển tới.');
    expect(org).toContain('{orgs.length > 0 ? (');
    expect(org).toContain('data-testid="org-switch-list"');
  });
});

describe('MRQC r40 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không gradient, không chữ nhập dưới 16px ở ba màn sửa', () => {
    for (const src of [drg, tree, org]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
    expect(drg).toContain('bg-[#003087]');
    expect(org).toContain('bg-[#003087]');
  });
});
