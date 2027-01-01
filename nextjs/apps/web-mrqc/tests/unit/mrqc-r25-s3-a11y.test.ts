import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 25 — S3 tiếp cận (a11y), chỉ src/components
 * (ChamDiemClient/HangMucClient/TinNhanClient), nền d4a8d6842.
 * Không đụng HO71/globals.css/src/lib/src/app của S2.
 *
 * Khuyết thật còn sót: ba nút Thử lại tải danh mục phụ trợ
 * (loại mẫu bệnh án ở chấm điểm + hạng mục, bác sĩ ở tin nhắn)
 * là ba nút Thử lại duy nhất trong components chưa có
 * aria-disabled/aria-busy/trạng thái đang tải, và hàm tải xóa
 * lỗi đồng bộ ngay khi bắt đầu (setTypesError(null) /
 * setDoctorsError(null)) nên khối lỗi kèm chính nút đang focus
 * tháo khỏi DOM tức thì — focus rơi về body, người dùng bàn
 * phím phải Tab lại từ đầu trang, trình đọc màn hình không
 * nghe trạng thái đang thử lại cũng như kết quả thành công
 * (danh sách chọn lặng lẽ có thêm lựa chọn). Vòng 12 S3 đã sửa
 * họ nút Thử lại tải chính bằng aria-disabled nhưng ba nút
 * danh mục phụ trợ này chưa được chạm tới.
 *
 * Sửa tối thiểu một họ: thêm trạng thái đang tải riêng
 * (typesLoading/doctorsLoading + ref chặn gửi trùng như mẫu
 * savingRef/sendingRef vòng 14), giữ khối lỗi + nút mounted
 * trong lúc thử lại (chỉ xóa lỗi khi tải thành công; lỗi lại
 * thì cập nhật chữ, nút vẫn giữ focus), nút aria-disabled +
 * aria-busy + mờ/con trỏ cấm khi đang tải, và khi thử lại
 * thành công chuyển focus tới ô chọn vừa có dữ liệu (loại mẫu
 * / bác sĩ) thay vì để nút biến mất làm focus rơi về body.
 * Lần tải đầu không chuyển focus. Giữ nguyên nghiệp vụ/
 * payload/testid/nhãn nhìn thấy, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px không đổi.
 *
 * Residual cho parent khi merge (ngoài phạm vi slice, test cũ
 * khóa nguyên văn onClick): cập nhật 3 assertion
 * dot1562 (chamDiem), dot1616 (hangMuc), dot1624 (tinNhan)
 * từ `onClick={() => void loadTypes()}>Thử lại</button>` /
 * `loadDoctors()` sang dạng có chặn đang tải + cờ thử lại —
 * nghiệp vụ thử lại giữ nguyên. Đo trên nền d4a8d6842:
 * dot1616/dot1624 (và dot1562 DonXin, r4 S3) đã đỏ sẵn vì
 * assertion khác; thay đổi này làm đỏ thêm đúng 1 test
 * dot1562 "lỗi tải loại mẫu không bị nuốt" vì chuỗi onClick.
 * Residual: các nút Thử lại tải chính (vòng 12) và ErrorState
 * (@his-next/ui-web) vẫn tháo khỏi DOM khi bấm vì hàm tải xóa
 * lỗi/đổi sang trạng thái tải — cần vòng riêng xử lý focus
 * cho họ đó. Trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/focus/trạng thái, không chứng minh trải nghiệm đọc
 * màn hình thật.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const chamDiem = comp('ChamDiemClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');

describe('MRQC r25 S3 a11y — Thử lại danh mục phụ trợ giữ focus khi đang tải', () => {
  it('chấm điểm: typesLoading + chặn trùng, lỗi chỉ xóa khi thành công, focus về ô chọn loại mẫu', () => {
    expect(chamDiem).toContain('const [typesLoading, setTypesLoading] = useState(false);');
    expect(chamDiem).toContain('if (typesLoadingRef.current) return;');
    expect(chamDiem).toContain('aria-label="Thử lại tải danh sách loại mẫu bệnh án"');
    expect(chamDiem).toContain('aria-disabled={typesLoading || undefined}');
    expect(chamDiem).toContain('aria-busy={typesLoading || undefined}');
    expect(chamDiem).toContain('onClick={() => { if (!typesLoading) void loadTypes(true); }}');
    // Không xóa lỗi đồng bộ lúc bắt đầu tải (khối lỗi + nút đang
    // focus phải còn mounted suốt lúc thử lại).
    expect(chamDiem).not.toMatch(/const loadTypes[\s\S]{0,200}setTypesError\(null\)/);
    expect(chamDiem).toContain('requestAnimationFrame(() => typesSelectRef.current?.focus());');
    expect(chamDiem).toContain('ref={typesSelectRef}');
    expect(chamDiem).not.toContain('disabled={typesLoading}');
  });

  it('hạng mục: cùng mẫu typesLoading, focus về ô chọn loại mẫu khi thử lại thành công', () => {
    expect(hangMuc).toContain('const [typesLoading, setTypesLoading] = useState(false);');
    expect(hangMuc).toContain('if (typesLoadingRef.current) return;');
    expect(hangMuc).toContain('aria-label="Thử lại tải danh sách loại mẫu bệnh án"');
    expect(hangMuc).toContain('aria-disabled={typesLoading || undefined}');
    expect(hangMuc).toContain('aria-busy={typesLoading || undefined}');
    expect(hangMuc).toContain('onClick={() => { if (!typesLoading) void loadTypes(true); }}');
    expect(hangMuc).not.toMatch(/const loadTypes[\s\S]{0,200}setTypesError\(null\)/);
    expect(hangMuc).toContain('requestAnimationFrame(() => typesSelectRef.current?.focus());');
    expect(hangMuc).toContain('ref={typesSelectRef}');
    expect(hangMuc).not.toContain('disabled={typesLoading}');
  });

  it('tin nhắn: doctorsLoading + chặn trùng, focus về ô chọn bác sĩ khi thử lại thành công', () => {
    expect(tinNhan).toContain('const [doctorsLoading, setDoctorsLoading] = useState(false);');
    expect(tinNhan).toContain('if (doctorsLoadingRef.current) return;');
    expect(tinNhan).toContain('aria-label="Thử lại tải danh sách bác sĩ"');
    expect(tinNhan).toContain('aria-disabled={doctorsLoading || undefined}');
    expect(tinNhan).toContain('aria-busy={doctorsLoading || undefined}');
    expect(tinNhan).toContain('onClick={() => { if (!doctorsLoading) void loadDoctors(true); }}');
    expect(tinNhan).not.toMatch(/const loadDoctors[\s\S]{0,200}setDoctorsError\(null\)/);
    expect(tinNhan).toContain('requestAnimationFrame(() => doctorsSelectRef.current?.focus());');
    expect(tinNhan).toContain('ref={doctorsSelectRef}');
    expect(tinNhan).not.toContain('disabled={doctorsLoading}');
  });

  it('regression: đích chạm 44px + trạng thái khóa thấy bằng mắt giữ nguyên', () => {
    for (const src of [chamDiem, hangMuc, tinNhan]) {
      expect(src).toContain('min-h-[44px]');
      expect(src).toContain('cursor-not-allowed opacity-50');
      expect(src).toContain('focus-visible:outline-[#003087]');
    }
  });
});
