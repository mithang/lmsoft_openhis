import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2673 (review124 X-36 labels/counts còn sót, slice1): nối
 * dot-2644/2645/2648/2651/2654/2657/2660/2663/2666. Audit họ đếm
 * chọn + select-preview chưa đóng (dot-2663 khóa UserSelector ở
 * prompt/lưới, footer đếm chưa chạm; select-preview khóa ở
 * rows=null lỗi tải, tải lại chưa chạm):
 * 1) UserSelectorDialog footer "Đã chọn N người dùng" vô điều
 *    kiện: mở lại hộp (keyValue khác) hiện số chọn của lần mở
 *    trước suốt lúc tải; lỗi tải xóa checked nên "Đã chọn 0"
 *    cạnh banner lỗi như đã xác nhận chọn rỗng.
 * 2) UserSelectorTree panel tóm tắt tương tự: đổi tùy chọn/tải
 *    lại hiện số + danh sách đã chọn cũ suốt lúc tải, lỗi tải
 *    hiện "Đã chọn 0"; nút Xác nhận vẫn bấm được khi tải/lỗi
 *    nên báo "không có người dùng nào" giả.
 * 3) ProductUnit/WardHead/Agri select-preview: load() không xóa
 *    rows cũ nên bảng + nhãn "N khớp" + preview của lần tải
 *    trước hiện suốt lúc tải lại (lỗi tải đã xóa rows đúng);
 *    lọc từ khóa rỗng thì prompt "==Vui lòng chọn==" với select
 *    trống (ProductUnit/Agri) hoặc bảng trống không nhãn
 *    (WardHead) dù nhãn đếm đã nói 0 khớp.
 * Nay: đếm chọn 3 trạng thái (tải/lỗi = chưa xác định, không
 * trình như 0/cũ), danh sách chọn cũ ẩn khi chưa xác định,
 * xác nhận khóa khi tải/lỗi, rows/selection cũ xóa khi bắt đầu
 * tải lại + nhãn đang tải riêng, prompt/bảng lọc rỗng có nhãn
 * rỗng thật; nhãn gốc giữ nguyên văn khi có dữ liệu.
 *
 * Họ đã đúng, khóa giữ: RoleUsersPanel state machine
 * loading/error/loaded, ModuleButton orgs loaded mới đếm,
 * WardBed early-return loading/error, ItemsDataByType.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/
 * jqGrid server-side + mẫu master-data HIS/EMR — trạng thái
 * chưa biết không bao giờ trình như 0/rỗng/prompt đã xác nhận,
 * dữ liệu cũ không hiện dưới nhãn lọc/tải mới, hành động xác
 * nhận khóa khi chưa xác định. Không đổi payload/nghiệp vụ/
 * org-scope; X-36 giữ PARTIAL (đối chiếu live 66 grid với
 * count DB + vendor DDL là residual, nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2673 review124 X-36 labels/counts đếm chọn + select-preview', () => {
  it('UserSelectorDialog: footer đếm chọn 3 trạng thái, không số cũ/0 giả', () => {
    const src = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
    expect(src).toContain('Chưa xác định được số người dùng đã chọn.');
    expect(src).toContain('Đang tải cây người dùng — chưa xác định số đã chọn.');
    // Nhãn gốc giữ nguyên văn khi đã xác định.
    expect(src).toContain('`Đã chọn ${summary.length} người dùng`');
    // Nhãn chưa xác định phải đứng trước nhãn đếm trong footer.
    expect(src.indexOf('Chưa xác định được số người dùng đã chọn.')).toBeLessThan(
      src.indexOf('`Đã chọn ${summary.length} người dùng`'),
    );
  });

  it('UserSelectorTree: tóm tắt 3 trạng thái + ẩn danh sách cũ + khóa xác nhận khi tải/lỗi', () => {
    const src = read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx');
    expect(src).toContain('Chưa xác định được số người dùng đã chọn.');
    expect(src).toContain('Đang tải cây người dùng — chưa xác định số đã chọn.');
    expect(src).toContain('`Đã chọn ${summary.length} người dùng`');
    expect(src).toContain('{!loading && !error && summary.length > 0 ? (');
    expect(src).toContain('disabled={loading || Boolean(error)}');
  });

  it('ProductUnitSelectClient: xóa rows/selection cũ khi tải lại + prompt lọc rỗng', () => {
    const src = read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx');
    const load = src.slice(src.indexOf('async function load()'));
    const head = load.slice(0, load.indexOf('try {'));
    expect(head).toContain('setRows(null);');
    expect(head).toContain("setSelectedId('');");
    expect(src).toContain('Đang tải danh sách đơn vị hiệu lực…');
    expect(src).toContain('Không có đơn vị nào khớp từ khóa.');
    expect(src).toContain('==Vui lòng chọn==');
    expect(src).toContain('disabled={filtered.length === 0}');
  });

  it('WardHeadSelectClient: xóa rows/loadedXz/selection cũ khi tải lại + nhãn lọc rỗng', () => {
    const src = read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
    const load = src.slice(src.indexOf('async function load()'));
    const head = load.slice(0, load.indexOf('try {'));
    expect(head).toContain('setRows(null);');
    expect(head).toContain('setLoadedXz(null);');
    expect(head).toContain("setSelectedGh('');");
    expect(src).toContain('Đang tải danh sách nhân viên phụ trách khu bệnh…');
    expect(src).toContain('Không có nhân viên nào khớp từ khóa.');
  });

  it('AgriSelectClient: xóa rows/selection cũ khi tải lại + prompt lọc rỗng', () => {
    const src = read(
      'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
    );
    const load = src.slice(src.indexOf('async function load()'));
    const head = load.slice(0, load.indexOf('try {'));
    expect(head).toContain('setRows(null);');
    expect(head).toContain("setSelectedCode('');");
    expect(src).toContain('Đang tải danh sách phân loại hiệu lực…');
    expect(src).toContain('Không có phân loại nào khớp từ khóa.');
    expect(src).toContain('==Vui lòng chọn==');
    expect(src).toContain('disabled={filtered.length === 0}');
  });

  it('họ đã đúng giữ nguyên: RoleUsersPanel/ModuleButton/WardBed/ItemsDataByType', () => {
    const panel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
    expect(panel).toContain("state.kind === 'loading'");
    expect(panel).toContain("state.kind === 'error'");
    const mod = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(mod.indexOf("orgs.kind === 'loaded'")).toBeLessThan(
      mod.indexOf('Đã chọn {selectedOrgs.length}/{orgs.options.length} cơ sở.'),
    );
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward.indexOf('if (loading)')).toBeLessThan(
      ward.indexOf('{areaCounts.length} khu bệnh'),
    );
    const items = read('src/components/ItemsDataByType.tsx');
    expect(items.indexOf('Đang tải cây loại từ điển…')).toBeLessThan(
      items.indexOf('Chưa có loại từ điển nào'),
    );
  });
});
