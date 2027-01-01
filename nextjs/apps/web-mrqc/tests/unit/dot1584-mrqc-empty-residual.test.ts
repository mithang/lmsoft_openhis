import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1584 (residual MRQC, stacked dot-1576): ManageBrowse dùng chung kết
 * luận rỗng theo emptyTitle/emptyDescription tĩnh của trang cả khi rỗng do
 * lọc client-side hết dòng (vd lọc loại/mẫu/nhóm thông báo vẫn nói hệ thống
 * chưa cấu hình/chưa có) và khi đã sửa điều kiện form nhưng chưa tìm lại;
 * thử lại sau lỗi tải dùng điều kiện đang sửa dở thay vì lần yêu cầu trước.
 * Các trang còn khẳng định tĩnh dữ liệu mẫu (1 bệnh nhân nội trú, bệnh nhân
 * mẫu 01000, mẫu có 4 dòng, trong tổ chức mẫu). Nay ManageBrowse phân biệt
 * lọc client / điều kiện đã đổi / rỗng thật đúng điều kiện đã tải, thử lại
 * đúng lần yêu cầu trước; emptyDescription chỉ kết luận trong dữ liệu trả
 * về theo điều kiện đã tìm. Không đổi apiPath/payload/giá trị mặc định,
 * không đụng Sfzh/HealthCardNo (parent quyết)/TinNhanClient/Shell.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');

describe('dot-1584 MRQC ManageBrowse empty/error residual', () => {
  it('chỉ kết luận rỗng cho đúng điều kiện đã tải thành công', () => {
    expect(browse).toContain(
      'const [requestedParams, setRequestedParams] = useState<Record<string, string> | null>(null);',
    );
    expect(browse).toContain(
      'const [loadedParams, setLoadedParams] = useState<Record<string, string> | null>(null);',
    );
    expect(browse).toContain('const requested = { ...p };');
    expect(browse).toContain('setRequestedParams(requested);');
    expect(browse).toContain('setLoadedParams(requested);');
    expect(browse).toContain('setLoadedParams(null);');
    expect(browse).toContain('loadedParams !== null &&');
    expect(browse).toContain("(params[k] ?? '') !== (loadedParams[k] ?? '')");
    expect(browse).toContain("'Điều kiện tìm kiếm đã thay đổi'");
    expect(browse).toContain(
      'Danh sách trống này là kết quả của điều kiện đã tìm trước đó, chưa áp dụng điều kiện hiện tại trên biểu mẫu.',
    );
    expect(browse).toContain(
      "'Không tìm thấy dòng dữ liệu nào với điều kiện đã tìm trước đó; điều kiện hiện tại chưa được áp dụng.'",
    );
    expect(browse).toContain("'Không tìm thấy dòng dữ liệu nào với điều kiện đã tìm.'");
    expect(browse).not.toContain('Không tìm thấy dòng dữ liệu nào với điều kiện trên.');
    // Giữ khóa dot-1538: AppTable vẫn nhận emptyDescription đã tính.
    expect(browse).toContain('emptyDescription={emptyDescription}');
    expect(browse).toContain('emptyTitle={emptyTitle}');
  });

  it('rỗng do lọc client-side không kết luận hệ thống chưa có dữ liệu', () => {
    expect(browse).toContain(
      "const clientFilterActive = clientQuery.trim() !== '' || clientFilterValue !== '';",
    );
    expect(browse).toContain(
      'filteredRows.length === 0 && clientFilterActive && (rows?.length ?? 0) > 0',
    );
    expect(browse).toContain("'Không có dòng nào khớp bộ lọc trong danh sách đã tải'");
    expect(browse).toContain(
      'Danh sách đã tải có dữ liệu nhưng không có dòng nào khớp từ khóa hoặc bộ lọc hiện tại.',
    );
    expect(browse).toContain(
      'trạng thái trống này không có nghĩa là hệ thống chưa có dữ liệu.',
    );
    expect(browse).toContain("'Không có dòng nào khớp bộ lọc trong danh sách đã tải.'");
    // Đếm dòng khi chưa đổi điều kiện giữ nguyên wording cũ (e2e dot-83).
    expect(browse).toContain('`Tìm thấy ${filteredRows.length} dòng dữ liệu thật.`');
  });

  it('lỗi tải: thử lại đúng lần yêu cầu trước, HTTP lỗi là lỗi tải', () => {
    // Vòng 33 S3: nút Thử lại tự vẽ, vẫn thử lại đúng lần yêu cầu trước.
    expect(browse).toContain('if (!loading) void fetchRows(requestedParams ?? params)');
    expect(browse).not.toContain('void fetchRows(params); }}');
    expect(browse).toContain(
      'Thử lại sẽ tải lại đúng điều kiện của lần yêu cầu trước, chưa áp dụng điều kiện hiện tại trên biểu mẫu.',
    );
    expect(browse).toContain(
      'if (!res.ok || json?.ok !== true || dataRows === null)', // dot-2145
    );
    expect(browse).toContain(
      "throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Tải dữ liệu thất bại (HTTP ${res.status})`);", // dot-2138 needle đồng bộ error-string chặt
    );
    expect(browse).toContain(
      "const qs = new URLSearchParams(Object.fromEntries(Object.entries(requested).filter(([, v]) => v !== '')));",
    );
    expect(browse).toContain('const res = await fetch(`${apiPath}?${qs.toString()}`);');
  });

  it('emptyDescription các trang bỏ khẳng định mẫu, chỉ kết luận dữ liệu trả về', () => {
    const pages: Record<string, string> = {
      'src/app/benh-nhan-trung-tam/page.tsx':
        'Không có bệnh nhân nào khớp loại bệnh nhân, khoảng ngày và từ khóa đã tìm trong dữ liệu trả về.',
      'src/app/can-lam-sang/page.tsx':
        'Không có đơn cận lâm sàng nào khớp số nhập viện/mã khám, loại đơn và khoảng ngày đã tìm trong dữ liệu trả về.',
      'src/app/cay-benh-an/page.tsx':
        'Không có văn bản bệnh án nào trong dữ liệu trả về cho số nhập viện đã tìm.',
      'src/app/chan-doan/page.tsx':
        'Không có chẩn đoán nào trong dữ liệu trả về cho số nhập viện đã tìm.',
      'src/app/ho-so/xem-truoc/page.tsx':
        'Không có văn bản bệnh án nào trong dữ liệu trả về cho số nhập viện đã tìm.',
      'src/app/loai-benh-an/page.tsx': 'Chưa có loại bệnh án nào trong dữ liệu trả về.',
      'src/app/mau-benh-an/page.tsx': 'Chưa có mẫu bệnh án nào trong dữ liệu trả về.',
      'src/app/thong-bao/page.tsx':
        'Không có tin QC nào khớp trạng thái và khoảng ngày đã tìm trong dữ liệu trả về.',
      'src/app/y-lenh/page.tsx':
        'Không có y lệnh nào khớp số nhập viện và loại y lệnh đã tìm trong dữ liệu trả về.',
      'src/components/NoticeGroups.tsx':
        'Chưa có nhóm thông báo nào trong dữ liệu trả về cho tổ chức này.',
    };
    for (const [rel, kept] of Object.entries(pages)) {
      const src = read(rel);
      expect(src, rel).toContain(kept);
      expect(src, rel).not.toContain('Tổ chức mẫu hiện chỉ có 1 bệnh nhân nội trú');
      expect(src, rel).not.toContain('(bệnh nhân mẫu)');
      expect(src, rel).not.toContain('(mẫu có 4 dòng)');
      expect(src, rel).not.toContain('nào trong tổ chức mẫu.');
      expect(src, rel).not.toContain('Hệ thống chưa cấu hình nhóm thông báo nào');
    }
  });

  it('giữ nguyên apiPath/mặc định và không đụng chính sách Sfzh/HealthCardNo', () => {
    const patient = read('src/app/benh-nhan-trung-tam/page.tsx');
    expect(patient).toContain('apiPath="/api/qc/benh-nhan-trung-tam"');
    expect(patient).toContain(
      "defaultParams={{ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' }}",
    );
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
    expect(read('src/app/cay-benh-an/page.tsx')).toContain(
      "defaultParams={{ zyh: sp.zyh ?? '01000' }}",
    );
    expect(read('src/app/y-lenh/page.tsx')).toContain(
      "defaultParams={{ zyh: sp.zyh ?? '01000', yzlx: 'cq' }}",
    );
    expect(read('src/components/NoticeGroups.tsx')).toContain(
      'apiPath="/api/qc/thong-bao/nhom"',
    );
  });
});
