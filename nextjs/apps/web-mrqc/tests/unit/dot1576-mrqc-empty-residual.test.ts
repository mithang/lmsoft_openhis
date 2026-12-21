import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1576 (residual MRQC, stacked dot-1569): PatientSearch hiện "Không tìm
 * thấy hồ sơ nào" + khẳng định tĩnh tổ chức mẫu có 1 bệnh nhân nội trú cả
 * khi chưa tải xong và khi tải lỗi; StaffByDuty hiện hướng dẫn "nhập rồi
 * bấm Tìm" cả sau khi tìm rỗng thật và khi tải lỗi. Empty nay chỉ kết luận
 * cho đúng điều kiện đã tải thành công; chưa tải/lỗi tải/điều kiện đã đổi
 * hiện riêng kèm thử lại đúng lần yêu cầu trước. Không đổi apiPath/payload/
 * giá trị mặc định, không đụng Sfzh/HealthCardNo/TinNhanClient/Shell.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const patientSearch = read('src/components/PatientSearch.tsx');
const staffByDuty = read('src/components/StaffByDuty.tsx');

describe('dot-1576 MRQC empty/error residual', () => {
  it('PatientSearch: phân biệt chưa tải / lỗi tải / đổi điều kiện / rỗng thật đúng bộ lọc', () => {
    expect(patientSearch).not.toContain('Tổ chức mẫu hiện có 1 bệnh nhân nội trú');
    expect(patientSearch).toContain(
      'const [loadedFilters, setLoadedFilters] = useState<typeof filters | null>(null);',
    );
    expect(patientSearch).toContain('setRequestedFilters(f);');
    expect(patientSearch).toContain('setLoadedFilters(f);');
    expect(patientSearch).toContain('setLoadedFilters(null);');
    expect(patientSearch).toContain('loadedFilters.brbz !== filters.brbz');
    expect(patientSearch).toContain('trimmedCode(loadedFilters.srz) !== trimmedCode(filters.srz)'); // dot-1960 applied đệm
    expect(patientSearch).toContain('const loadedCurrent = loadedFilters !== null && !filtersChanged;');
    expect(patientSearch).toContain("'Chưa tải được danh sách hồ sơ'");
    expect(patientSearch).toContain("'Đang tải danh sách hồ sơ…'");
    expect(patientSearch).toContain("'Điều kiện tìm kiếm đã thay đổi'");
    expect(patientSearch).toContain("'Chưa tải danh sách hồ sơ'");
    expect(patientSearch).toContain(
      'Không có hồ sơ nào khớp loại bệnh nhân, khoảng ngày và từ khóa đã tìm trong dữ liệu trả về.',
    );
    expect(patientSearch).toContain(
      'Danh sách trống ở đây không có nghĩa là không có hồ sơ nào.',
    );
    expect(patientSearch).toContain(
      'onClick={() => void load(requestedFilters ?? filters)}>Thử lại</button>',
    );
  });

  it('PatientSearch: giữ nguyên apiPath/bộ lọc mặc định, HTTP lỗi là lỗi tải', () => {
    expect(patientSearch).toContain(
      "useState({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' })",
    );
    expect(patientSearch).toContain(
      "void load({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' });",
    );
    expect(patientSearch).toContain('fetch(`/api/qc/patients?${qs.toString()}`)');
    expect(patientSearch).toContain(
      'if (!res.ok || json?.ok !== true || !Array.isArray(json.data))', // dot-1616 + dot-1642 data sai shape là lỗi
    );
  });

  it('StaffByDuty: phân biệt chưa tìm / lỗi tải / đổi điều kiện / rỗng thật đúng mã + từ khóa', () => {
    expect(staffByDuty).not.toContain('Chưa có nhân viên để hiển thị');
    expect(staffByDuty).toContain(
      'const [loadedFor, setLoadedFor] = useState<{ dutyCode: string; keyword: string } | null>(null);',
    );
    expect(staffByDuty).toContain('setRequestedFor(requested);');
    expect(staffByDuty).toContain('setLoadedFor(requested);');
    expect(staffByDuty).toContain('setLoadedFor(null);');
    // dot-1960: applied đệm — so trim hai phía (BFF nhan-vien trim cả hai).
    expect(staffByDuty).toContain('trimmedCode(loadedFor.dutyCode) !== trimmedCode(dutyCode)');
    expect(staffByDuty).toContain('trimmedCode(loadedFor.keyword) !== trimmedCode(keyword)');
    expect(staffByDuty).toContain('const loadedCurrent = loadedFor !== null && !filtersChanged;');
    expect(staffByDuty).toContain("'Chưa tải được danh sách nhân viên'");
    expect(staffByDuty).toContain("'Đang tải danh sách nhân viên…'");
    expect(staffByDuty).toContain("'Không tìm thấy nhân viên nào'");
    expect(staffByDuty).toContain("'Chưa tìm nhân viên'");
    expect(staffByDuty).toContain(
      'Không có nhân viên nào khớp điều kiện đã tìm trong dữ liệu trả về.',
    );
    expect(staffByDuty).toContain('Chưa có nhân viên nào trong dữ liệu trả về.');
    expect(staffByDuty).toContain(
      'Danh sách trống ở đây không có nghĩa là không có nhân viên nào.',
    );
    expect(staffByDuty).toContain(
      'onClick={() => void load(requestedFor ?? { dutyCode, keyword })}>Thử lại</button>',
    );
    // Nhãn đã khóa ở dot-1502 giữ nguyên.
    expect(staffByDuty).toContain('Mã chức vụ (để trống = tất cả)');
  });

  it('StaffByDuty: giữ nguyên apiPath/param, HTTP lỗi là lỗi tải', () => {
    expect(staffByDuty).toContain('void load({ dutyCode, keyword });');
    expect(staffByDuty).toContain('const qs = new URLSearchParams(requested);');
    expect(staffByDuty).toContain('fetch(`/api/qc/nhan-vien?${qs.toString()}`)');
    expect(staffByDuty).toContain(
      'if (!res.ok || json?.ok !== true || !Array.isArray(json.data))', // dot-1616 + dot-1642 data sai shape là lỗi
    );
  });

  it('không đụng chính sách Sfzh/HealthCardNo', () => {
    const patient = read('src/app/benh-nhan-trung-tam/page.tsx');
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
  });
});
