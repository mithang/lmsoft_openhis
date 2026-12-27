import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2657 (review120 X-36 nhãn đếm/rỗng còn lại, slice1): nối
 * dot-2644 (Tổng null khi lỗi), dot-2645 (full-list 1/1 + kẹp
 * BaseCrud), dot-2648 (Gzyb/Role/Combination-hệ thống/
 * OrganizeLookup), dot-2651 (MedicineBhyt/Relations/Diagnose/
 * SysDictionary/Users), dot-2654 (4 lưới tra cứu kẹp trang).
 *
 * Audit còn lại tại base c63060b3e — 2 defect thật cùng họ:
 * 1) CombinationClient panel BHYT: loadYb không xóa ybRows cũ và
 *    nhãn "{n} dòng BHYT" chỉ gate ybSearched nên (a) lúc tra lọc
 *    mới nhãn + dòng của lọc cũ hiện suốt lúc tải, (b) tra lỗi
 *    ybRows bị xóa thành [] nhưng ybSearched vẫn true nên nhãn
 *    "0 dòng BHYT" hiện cạnh banner lỗi như BHYT rỗng đã xác
 *    nhận — Tổng 0 giả khi 502, đúng defect dot-2644/2651.
 *    Nay xóa ybRows khi bắt đầu tra và nhãn chỉ hiện khi đã tra
 *    xong không lỗi; rỗng thật vẫn "0 dòng BHYT".
 * 2) AntibioticTypeClient: lỗi tải cấp 1/cấp 2 đặt groups/details
 *    = [] nên bảng hiện "Chưa có phân loại cấp 1./Nhóm lớn này
 *    chưa có phân loại cấp 2." cạnh banner lỗi như danh mục rỗng
 *    đã xác nhận. Nay groups/details là `| null` (null = chưa
 *    xác định: đầu/đang tải/lỗi), dòng rỗng khi null ghi rõ chưa
 *    xác định được có rỗng hay không; rỗng thật giữ nguyên văn.
 *
 * Họ đã đúng, khóa giữ: Consult/Report/Users/Staff rows=null +
 * guard loading/error trước nhãn/rỗng, NoticeCenter/WardBed/
 * ItemsDataByType nhãn sau guard, trang chủ nhãn tổng chỉ khi
 * drugs tải được, ProjectMx nhãn cắt CAP đúng điều kiện >CAP,
 * MedicineBhyt 3 panel đã xóa kết quả cũ (dot-2651).
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * + mẫu master-data HIS — trạng thái chưa biết (đang tải/lỗi)
 * không bao giờ trình như 0/rỗng đã xác nhận; nhãn đếm chỉ trình
 * khi khớp kết quả đang hiện. Không đổi payload/nghiệp vụ/
 * org-scope, không chạm landmark/disclosure (slice2) hay
 * validator FK/alias (slice3); X-36 giữ PARTIAL (đối chiếu live
 * 66 grid với count DB + vendor DDL là residual web-checker/
 * parent, nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2657 review120 X-36 nhãn đếm/rỗng còn lại', () => {
  it('Combination BHYT: xóa dòng cũ khi tra, nhãn không stale/0 giả khi lỗi', () => {
    const src = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    // Bắt đầu tra xóa kết quả lọc cũ (nhãn + dòng không stale).
    expect(src).toContain('setYbRows([]); // dot-2657 X-36: xóa kết quả BHYT của lọc cũ');
    // Nhãn đếm chỉ trình số thật khi đã tra xong và không lỗi;
    // lỗi không "0 dòng" (dot-2870: nhãn bền vững, total null
    // khi idle/loading/lỗi thay vì im lặng).
    expect(src).toContain(
      'total: ybSearched && !ybLoading && !ybError ? ybRows.length : null,',
    );
    expect(src).not.toContain('{ybSearched\n              ? `${ybRows.length} dòng BHYT');
  });

  it('Antibiotic: lỗi tải không hiện rỗng giả cấp 1/cấp 2', () => {
    const src = read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    // null = chưa xác định (đầu/đang tải/lỗi), khác rỗng thật [].
    expect(src).toContain('useState<AntibioticTypeRow[] | null>(null)');
    expect(src).toContain('setGroups(null); // dot-2657 X-36: lỗi tải không phải rỗng');
    expect(src).toContain('setDetails(null); // dot-2657 X-36: lỗi tải không phải rỗng');
    // Dòng rỗng khi chưa xác định ghi rõ, không khẳng định rỗng.
    expect(src).toContain('Chưa xác định được danh sách có rỗng hay không.');
    // Rỗng thật giữ nguyên văn gốc.
    expect(src).toContain("'Chưa có phân loại cấp 1.'");
    expect(src).toContain("'Nhóm lớn này chưa có phân loại cấp 2.'");
  });

  it('họ đã đúng giữ nguyên (Consult/Report/Users/Notice/trang chủ)', () => {
    const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(consult).toContain('deptLoading ? (');
    expect(consult).toContain('depts && depts.length === 0');
    const report = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(report).toContain('rows !== null && rows.length === 0');
    expect(read('src/app/to-chuc/nguoi-dung/UsersClient.tsx')).toContain('if (rows === null)');
    expect(read('src/components/NoticeCenter.tsx')).toContain('setRes(null);');
    // Trang chủ: nhãn tổng chỉ trong nhánh drugs tải được.
    expect(read('src/app/page.tsx')).toContain('{drugs === null ? (');
    // ProjectMx: ghi chú cắt chỉ khi vượt CAP thật.
    expect(read('src/app/to-chuc/du-an/ProjectMxClient.tsx')).toContain(
      'filteredCandidates.length > CANDIDATE_RENDER_CAP',
    );
  });
});
