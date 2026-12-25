import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2666 (review123 X-36 labels/counts tiếp nối, slice1): nối
 * dot-2644/2645/2648/2651/2654/2657/2660/2663. Audit họ chưa chạm
 * các vòng 114-122 (panel phụ/select phụ/lưới phụ, không phải lưới
 * chính/prompt "chọn một bản ghi" đã đóng):
 * 1) ReportClient panel: panelReady đòi hospitals.length > 0 nên
 *    danh sách tổ chức rỗng thật (hospitals=[]) kẹt vĩnh viễn ở
 *    "Đang nạp thông tin biểu mẫu…" — tải giả, không nhãn rỗng.
 * 2) BaseCrudClient lưới quyền qx: loadAuthorityGrid không xóa
 *    qxRows cũ nên nhãn pager "Trang p — N quyền" của nhân viên/
 *    trang trước hiện suốt lúc tải; lỗi tải xóa rows nên nhãn
 *    "Trang p — 0 quyền" cạnh banner lỗi như rỗng đã xác nhận.
 * 3) OrganizeLookup cây cơ sở: option prompt "==Vui lòng chọn=="
 *    vô điều kiện + select chỉ disabled khi loading — lỗi tải/
 *    rỗng thật vẫn prompt chọn với select trống (nhãn phụ dưới
 *    select đã phân biệt, prompt chưa).
 * 4) ChargeItemYbblForm (BaseDot160Tools): load() không xóa rows
 *    cũ nên bảng tỉ lệ của mã trước hiện suốt lúc tải mã mới
 *    (mẫu MedicineBhyt dot-2651), không nhãn đang tải.
 * Nay: rỗng thật có nhãn riêng, chưa xác định (tải/lỗi) không
 * trình như 0/rỗng/prompt chọn, records cũ bị xóa khi tải lại;
 * prompt/nhãn gốc giữ nguyên văn khi có dữ liệu.
 *
 * Họ đã đúng, khóa giữ: ItemsDataByType loading/error trước rỗng,
 * MedicineSearch lọc jx disabled + banner lỗi, ProjectMx catalog
 * error/loading/rỗng trước select, BaseCrud duty 3 trạng thái.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * server-side + mẫu master-data HIS/EMR — trạng thái chưa biết
 * không bao giờ trình như 0/rỗng/prompt đã xác nhận, dữ liệu cũ
 * không hiện dưới nhãn lọc mới. Không đổi payload/nghiệp vụ/
 * org-scope; X-36 giữ PARTIAL (đối chiếu live 66 grid với count
 * DB + vendor DDL là residual, nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2666 review123 X-36 labels/counts họ phụ còn lại', () => {
  it('ReportClient: hospitals rỗng thật có nhãn rỗng, không kẹt nhãn đang nạp', () => {
    const src = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(src).toContain('panelHospitalsEmpty');
    expect(src).toContain('Chưa có tổ chức nào để gán báo cáo.');
    // Nhãn đang nạp chỉ còn khi chưa xác định (chưa có kết quả).
    expect(src).toContain('Đang nạp thông tin biểu mẫu…');
    // panelReady vẫn đòi có tổ chức mới cho lưu (fail-closed).
    expect(src).toContain('hospitals.length > 0');
  });

  it('BaseCrud qx: xóa rows cũ khi tải lại + nhãn pager 3 trạng thái', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    const load = src.slice(src.indexOf('async function loadAuthorityGrid'));
    expect(load.slice(0, 900)).toContain('setQxRows([]);');
    expect(src).toContain('Chưa xác định được số quyền trên trang này.');
    expect(src).toContain('quyền trên trang này');
  });

  it('OrganizeLookup: prompt cây cơ sở 3 trạng thái + disabled khi chưa xác định/rỗng', () => {
    const src = read('src/app/to-chuc/OrganizeLookup.tsx');
    expect(src).toContain('Chưa xác định được danh sách cơ sở có rỗng hay không.');
    expect(src).toContain('Không có cơ sở nào còn hiệu lực.');
    expect(src).toContain('==Vui lòng chọn==');
    expect(src).toContain('disabled={treeLoading || !!treeError || tree.length === 0}');
  });

  it('ChargeItemYbblForm: xóa rows/loaded cũ khi bắt đầu tải mã mới', () => {
    const src = read('src/components/BaseDot160Tools.tsx');
    const load = src.slice(src.indexOf('async function load()'));
    const head = load.slice(0, load.indexOf('try {'));
    expect(head).toContain('setRows([]);');
    expect(head).toContain('setLoaded(false);');
    // Rỗng thật giữ nguyên văn.
    expect(src).toContain('dữ liệu rỗng thật');
  });

  it('họ đã đúng giữ nguyên: ItemsDataByType/MedicineSearch/ProjectMx/duty', () => {
    const items = read('src/components/ItemsDataByType.tsx');
    expect(items.indexOf('Đang tải cây loại từ điển…')).toBeLessThan(
      items.indexOf('Chưa có loại từ điển nào'),
    );
    const med = read('src/components/MedicineSearch.tsx');
    expect(med).toContain('disabled={jxLoading || jxError !== null || allRows === null}');
    const pmx = read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
    expect(pmx.indexOf('catalog.projects.length === 0')).toBeLessThan(
      pmx.indexOf('==Vui lòng chọn=='),
    );
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('Đang tải danh sách vị trí…');
    expect(crud).toContain('Chưa có vị trí hiệu lực.');
  });
});
