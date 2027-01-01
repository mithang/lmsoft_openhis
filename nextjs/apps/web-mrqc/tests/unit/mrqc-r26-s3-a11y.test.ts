import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 26 — S3 tiếp cận (a11y), chỉ src/components, nền
 * 5667794a4. Không đụng HO71/globals.css/src/lib/src/app (S2/S5).
 *
 * Khuyết thật còn sót (residual vòng 25): tám nút Thử lại tải
 * chính/chi tiết (bảng chấm điểm, danh sách đơn xin + chi tiết
 * hạng mục kiểm soát, danh sách hạng mục, tìm hồ sơ, nhân viên,
 * cấu hình, tin chờ xử lý/tin đã gửi) đã có aria-disabled từ
 * vòng 11/12 nhưng hàm tải vẫn xóa lỗi đồng bộ ngay khi bắt đầu
 * (setLoadError(null)/setError(null)/setLoadError('')/
 * setSentError(null)+setDclError(null)/setItemDetailsError(null))
 * nên khối lỗi kèm chính nút đang focus tháo khỏi DOM tức thì —
 * focus rơi về body, người dùng bàn phím phải Tab lại từ đầu
 * trang; nút cũng chưa có aria-busy nên trình đọc màn hình
 * không nghe trạng thái đang thử lại, và thử lại thành công
 * không chuyển focus đi đâu (nút biến mất, kết quả lặng lẽ hiện).
 * Ba màn chấm điểm/hạng mục/đơn xin còn chưa có dòng đếm
 * role="status" như các màn anh em (hồ sơ/nhân viên/cấu hình/
 * tin nhắn) nên tải xong không được thông báo số dòng.
 *
 * Sửa một họ theo mẫu vòng 25: không xóa lỗi lúc bắt đầu tải
 * (khối lỗi + nút đang focus còn mounted suốt lúc thử lại, chỉ
 * xóa khi tải thành công, lỗi lại thì cập nhật chữ tại chỗ),
 * nút Thử lại thêm aria-busy + ref, thử lại thành công mà focus
 * vẫn ở nút Thử lại thì chuyển focus tới dòng đếm kết quả
 * (tabIndex -1, role="status"; chi tiết hạng mục: tới summary
 * danh mục hoặc dòng đếm chi tiết) thay vì rơi về body — tải
 * bằng nút gửi/lần đầu không chuyển focus vì focus không ở nút
 * Thử lại. Thêm dòng đếm role="status" cho chấm điểm/hạng mục/
 * đơn xin khớp mẫu anh em. Giữ nguyên nghiệp vụ/payload/testid/
 * nhãn nhìn thấy/onClick, mẫu 3 một xanh #003087, tiếng Việt có
 * dấu, đích chạm 44px không đổi.
 *
 * Residual: họ ErrorState (@his-next/ui-web, ngoài phạm vi
 * components) trong BllxTree/HangMucTypes/ManageBrowse/
 * SsoAdminGrids/ToanVanHoSo vẫn tháo khỏi DOM khi bấm Thử lại
 * vì trạng thái tải thay cả vùng — cần vòng riêng ở packages.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test chỉ khóa cấu trúc ARIA/focus/trạng
 * thái, không chứng minh trải nghiệm đọc màn hình thật.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const chamDiem = comp('ChamDiemClient.tsx');
const donXin = comp('DonXinClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const patient = comp('PatientSearch.tsx');
const staff = comp('StaffByDuty.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');

describe('MRQC r26 S3 a11y — Thử lại tải chính giữ focus khi đang tải', () => {
  it('chấm điểm: không xóa lỗi tải lúc bắt đầu, aria-busy, thành công focus dòng đếm', () => {
    expect(chamDiem).not.toMatch(/const seq = \+\+seqRef\.current;\s*setLoading\(true\);\s*setLoadError\(null\);/);
    expect(chamDiem).toContain('aria-label="Thử lại tải bảng chấm điểm" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(chamDiem).toContain('ref={loadRetryRef}');
    expect(chamDiem).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(chamDiem).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(chamDiem).toContain('Số hạng mục chấm điểm trong dữ liệu trả về');
    // Lỗi máy chủ không giữ dấu trường (mẫu vòng 8).
    expect(chamDiem).toMatch(/catch \(e\) \{\s*if \(seq !== seqRef\.current\) return;[\s\S]{0,160}setLoadFieldError\(null\);/);
  });

  it('hạng mục: không xóa lỗi tải lúc bắt đầu, aria-busy, thành công focus dòng đếm', () => {
    expect(hangMuc).not.toMatch(/const seq = \+\+seqRef\.current;\s*setLoading\(true\);\s*setLoadError\(null\);/);
    expect(hangMuc).toContain('aria-label="Thử lại tải danh sách hạng mục" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(hangMuc).toContain('ref={loadRetryRef}');
    expect(hangMuc).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(hangMuc).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(hangMuc).toContain('Số hạng mục kiểm soát chất lượng trong dữ liệu trả về');
  });

  it('đơn xin: cả tải chính và chi tiết hạng mục giữ khối lỗi + aria-busy + focus đích', () => {
    expect(donXin).not.toMatch(/setLoading\(true\);\s*setLoadError\(null\);/);
    expect(donXin).not.toMatch(/setItemDetailsLoading\(true\);\s*setItemDetailsError\(null\);/);
    expect(donXin).toContain('aria-label="Thử lại tải danh sách đơn xin" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(donXin).toContain('aria-disabled={itemDetailsLoading || undefined}');
    expect(donXin).toContain('aria-busy={itemDetailsLoading || undefined}');
    expect(donXin).toContain('ref={loadRetryRef}');
    expect(donXin).toContain('ref={itemDetailsRetryRef}');
    expect(donXin).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(donXin).toContain('if (document.activeElement === itemDetailsRetryRef.current)');
    expect(donXin).toContain('Số đơn xin trong dữ liệu trả về');
    expect(donXin).toContain('ref={itemDetailsSummaryRef}');
    expect(donXin).toContain('ref={itemDetailsCountRef}');
  });

  it('hồ sơ/nhân viên: không xóa lỗi lúc bắt đầu, aria-busy, focus dòng đếm sẵn có', () => {
    for (const src of [patient, staff]) {
      expect(src).not.toMatch(/setLoading\(true\);\s*setError\(null\);/);
      expect(src).toContain('aria-busy={loading || undefined}');
      expect(src).toContain('ref={loadRetryRef}');
      expect(src).toContain('if (document.activeElement === loadRetryRef.current)');
      expect(src).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
      expect(src).toContain('ref={resultCountRef}');
    }
    expect(patient).toContain('aria-label="Thử lại tìm hồ sơ" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(staff).toContain('aria-label="Thử lại tải danh sách nhân viên" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
  });

  it('cấu hình: không xóa lỗi tải lúc bắt đầu, aria-busy, focus dòng đếm', () => {
    expect(sysConfig).not.toContain("setLoading(true); setLoadError('');");
    expect(sysConfig).toContain('aria-label="Thử lại tải danh sách cấu hình" aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(sysConfig).toContain('ref={loadRetryRef}');
    expect(sysConfig).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(sysConfig).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(sysConfig).toContain('ref={resultCountRef}');
  });

  it('tin nhắn: hai lỗi danh sách chỉ xóa khi phía đó tải thành công, aria-busy cả hai nút', () => {
    expect(tinNhan).not.toMatch(/setLoadingLists\(true\);\s*setSentError\(null\);/);
    expect(tinNhan).not.toMatch(/setSentError\(null\);\s*setDclError\(null\);/);
    expect(tinNhan).toContain('aria-label="Thử lại tải tin chờ xử lý" aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined}');
    expect(tinNhan).toContain('aria-label="Thử lại tải tin đã gửi" aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined}');
    expect(tinNhan).toContain('ref={dclRetryRef}');
    expect(tinNhan).toContain('ref={sentRetryRef}');
    expect(tinNhan).toContain('if (document.activeElement === dclRetryRef.current)');
    expect(tinNhan).toContain('if (document.activeElement === sentRetryRef.current)');
    expect(tinNhan).toContain('ref={dclCountRef}');
    expect(tinNhan).toContain('ref={sentCountRef}');
  });

  it('regression: onClick Thử lại + đích chạm 44px + focus mẫu 3 giữ nguyên', () => {
    expect(chamDiem).toContain('onClick={() => { if (!loading) void load(requestedFor ?? undefined); }}');
    expect(donXin).toContain('onClick={() => { if (!loading) void load(requestedStatus); }}');
    expect(donXin).toContain('onClick={() => { if (!itemDetailsLoading) void loadItemDetails(); }}');
    expect(hangMuc).toContain('onClick={() => { if (!loading) void load(requestedFor ?? blmbId); }}');
    expect(patient).toContain('onClick={() => { if (!loading) void load(requestedFilters ?? filters); }}');
    expect(staff).toContain('onClick={() => { if (!loading) void load(requestedFor ?? { dutyCode, keyword }); }}');
    expect(sysConfig).toContain('onClick={() => { if (!loading) void load(requestedKeyword); }}');
    expect(tinNhan.match(/onClick=\{\(\) => \{ if \(!loadingLists\) void loadSent\(requestedStatus\); \}\}/g)).toHaveLength(2);
    for (const src of [chamDiem, donXin, hangMuc, patient, staff, sysConfig, tinNhan]) {
      expect(src).toContain('min-h-[44px]');
      expect(src).toContain('focus-visible:outline-[#003087]');
      expect(src).not.toContain('disabled={loading}');
    }
  });
});
