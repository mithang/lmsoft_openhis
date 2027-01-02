import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 85 — S2 UI mẫu 3, nền 07ae14b1f. Ma trận 47/47 mục
 * hiệu dụng (mục 9 DCWriter loại trừ, không tính là đạt).
 * Residual vòng 84: từ khóa tìm kiếm gạch trần còn lọt qua hai
 * biểu mẫu tìm — SysConfigClient gửi keyword="-"/" — " nguyên
 * văn rồi dòng đếm/thông điệp đã đổi từ khóa/dòng trống hiện
 * “-” như từ khóa thật; PatientSearch srz gạch trần cũng qua
 * tìm, đi nguyên văn vào query string, lưu vào bộ lọc đã tải/
 * đã yêu cầu và so sánh trimmedCode coi "-" khác rỗng nên
 * cảnh báo bộ lọc đã đổi hiện sai. Nay cả hai chuẩn hóa một
 * lần tại biên load() qua nameLabel sẵn có: trim hai đầu, gạch
 * trần thành rỗng (không lọc), giá trị thật giữ nguyên nội
 * dung bên trong chỉ cắt đệm hai đầu, ô nhập vẫn giữ nguyên
 * văn người dùng đang gõ như vòng 84. Không gửi mã/từ khóa
 * gạch trần, không đổi API/nghiệp vụ, không sửa ngoài hai
 * component này, không màu mới, mẫu 3 giữ nguyên (trắng, một
 * xanh nước biển #003087, nghiêm túc).
 * Assertion cũ cần parent cập nhật: dot1550/dot1608 ghim
 * 'loadedKeyword.trim()' trong dòng đếm + dot1550/dot1642 ghim
 * fetch encodeURIComponent(kw)/setLoadedKeyword(kw), dot1576
 * ghim setRequestedFilters(f)/setLoadedFilters(f) + so sánh
 * trimmedCode srz, dot1960 ghim so sánh trimmedCode keyword/
 * srz, mrqc-r46-s3 ghim nguyên văn span/p so sánh
 * trimmedCode(keyword) — nay đều qua effectiveKeyword/
 * effectiveFilters/nameLabel. Bộ 6 file đó: sau sửa 15 đỏ/13
 * xanh, nền 07ae14b1f qua git archive 11 đỏ/17 xanh — đỏ mới
 * đúng 4 (dot1550 SysConfig empty, dot1642 loader, dot1960
 * applied, r46-s3 status từ khóa), còn lại đỏ sẵn ở nền.
 * Regression họ S2 UI (mrqc-r*-s2-ui): sau sửa 75 file 123
 * đỏ/371 xanh; nền 07ae14b1f qua git archive (74 file, trừ
 * test này) 123 đỏ/366 xanh — chênh đúng 5 xanh mới của test
 * này, 0 đỏ mới trong họ S2 (test này đỏ 4/5 trên nền trước
 * sửa, xanh 5/5 sau sửa).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const sys = read('src/components/SysConfigClient.tsx');
const patient = read('src/components/PatientSearch.tsx');

describe('MRQC r85 S2 — từ khóa gạch trần SysConfig/PatientSearch chuẩn hóa thành không lọc', () => {
  it('SysConfigClient: load() chuẩn hóa từ khóa một lần cho gửi, đã yêu cầu và đã tải', () => {
    expect(sys).toContain("const effectiveKeyword = nameLabel(kw, '');");
    expect(sys).toContain('setRequestedKeyword(effectiveKeyword);');
    expect(sys).toContain('keyword=${encodeURIComponent(effectiveKeyword)}');
    expect(sys).toContain('setLoadedKeyword(effectiveKeyword);');
    expect(sys).not.toContain('setRequestedKeyword(kw);');
    expect(sys).not.toContain('keyword=${encodeURIComponent(kw)}');
    expect(sys).not.toContain('setLoadedKeyword(kw);');
  });

  it('SysConfigClient: dòng đếm/thông điệp/dòng trống không còn hiện gạch trần như từ khóa thật', () => {
    // So sánh đã đổi từ khóa qua cùng chuẩn hóa: gõ "-" sau khi
    // tải không lọc không còn báo đã thay đổi; từ khóa đã tải
    // đã chuẩn hóa nên hiện trực tiếp, rỗng rơi nhánh không lọc/
    // tổng số dòng/chưa có dòng cấu hình có dấu sẵn có.
    expect(sys).toContain("nameLabel(keyword, '') !== requestedKeyword");
    expect(sys).toContain("nameLabel(keyword, '') !== loadedKeyword");
    expect(sys).not.toContain('trimmedCode(keyword)');
    expect(sys).not.toContain('loadedKeyword.trim()');
    expect(sys).not.toContain('loadedKeyword?.trim()');
    expect(sys).toContain('`Số dòng khớp từ khóa đã tìm “${loadedKeyword}”: ${rows.length}`');
    expect(sys).toContain('`Không tìm thấy dòng cấu hình nào khớp từ khóa “${loadedKeyword}”.`');
    expect(sys).toContain("` với từ khóa “${loadedKeyword}”`");
  });

  it('PatientSearch: load() chuẩn hóa srz một lần cho gửi, đã yêu cầu và đã tải', () => {
    expect(patient).toContain("const effectiveFilters = { ...f, srz: nameLabel(f.srz, '') };");
    expect(patient).toContain('setRequestedFilters(effectiveFilters);');
    expect(patient).toContain('Object.entries(effectiveFilters)');
    expect(patient).toContain('setLoadedFilters(effectiveFilters);');
    expect(patient).not.toContain('setRequestedFilters(f);');
    expect(patient).not.toContain('Object.entries(f)');
    expect(patient).not.toContain('setLoadedFilters(f);');
  });

  it('PatientSearch: so sánh bộ lọc đã đổi qua cùng chuẩn hóa, gạch trần không báo đổi sai', () => {
    expect(patient).toContain("loadedFilters.srz !== nameLabel(filters.srz, '')");
    expect(patient).not.toContain('trimmedCode(loadedFilters.srz)');
    expect(patient).not.toContain('trimmedCode(filters.srz)');
  });

  it('giá trị thật chỉ trim hai đầu, ô nhập giữ nguyên văn đang gõ; mẫu 3 không màu mới', () => {
    // nameLabel sẵn có: trim rồi gạch trần thành fallback rỗng,
    // nội dung thật bên trong (kể cả dấu gạch giữa chuỗi) giữ nguyên.
    expect(sys).toContain("return text === '' || text === '—' || text === '-' ? fallback : text;");
    expect(patient).toContain("return text === '—' || text === '-' ? fallback : text;");
    expect(sys).toContain('value={keyword}');
    expect(patient).toContain('value={filters.srz}');
    expect(sys).not.toContain('gradient');
    expect(patient).not.toContain('gradient');
    expect(sys).toContain('#003087');
    expect(patient).toContain('#003087');
  });
});
