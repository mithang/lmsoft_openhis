import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 62 — S3 tiếp cận (a11y), nền c9d65633b, phạm vi duy
 * nhất ChamDiemClient + HangMucClient + TinNhanClient + test này;
 * không merge/push, không globals.css/session/route/typed-secret/
 * docs, không HO71, không secret dạng thật, tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47, review 62/100.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * focus rơi về body khi tháo nút/panel, Label-in-Name nút Thử lại
 * khi bận, aria-describedby lý do khóa, aria-busy thiếu — phần
 * đúng khóa hồi quy): bảy nút Thử lại còn mounted + đang được
 * focus suốt lúc thử lại ở ba component trên vẫn hiện chữ
 * "Thử lại" và tên truy cập tĩnh "Thử lại …" kèm aria-disabled
 * khi đang bận — nhìn như còn bấm được, tên không nói đang bận
 * (chỉ aria-busy cho trình đọc, mờ opacity cho mắt). Vòng 53 đã
 * sửa cùng khuyết ở PatientSearch/StaffByDuty/SysConfigClient,
 * vòng 55 ManageBrowse, vòng 60 DonXinClient; ba component này
 * bị bỏ sót cả ba lần:
 * - ChamDiemClient: Thử lại tải danh sách loại mẫu bệnh án
 *   (typesLoading) + Thử lại tải bảng chấm điểm (loading).
 * - HangMucClient: Thử lại tải danh sách loại mẫu bệnh án
 *   (typesLoading) + Thử lại tải danh sách hạng mục (loading).
 * - TinNhanClient: Thử lại tải danh sách bác sĩ (doctorsLoading)
 *   + Thử lại tải tin chờ xử lý / tin đã gửi (loadingLists).
 * Sửa tối thiểu cùng mẫu vòng 53/55/60: khi bận chữ hiện
 * "Đang xử lý…" và aria-label bắt đầu đúng chữ đó + ngữ cảnh thử
 * lại (Label-in-Name WCAG 2.5.3); rảnh giữ nguyên chữ/tên cũ.
 * Nút vẫn mounted + focus được (aria-disabled/aria-busy, không
 * disabled gốc) nên focus không rơi về body; thử lại thành công
 * vẫn chuyển focus như vòng 25/26, vùng status/alert luôn
 * mounted giữ nguyên.
 *
 * Đã rà, đúng sẵn, không sửa: nút Thử lại BllxTree/HangMucTypes
 * (vòng 50/61) và error.tsx tháo ngay khi bấm kèm chuyển focus/
 * tải lại trang nên không có trạng thái bận tại chỗ; nút Thử lại
 * danh sách vai trò UserDetailClient chuyển focus về tiêu đề mục
 * trước khi tháo (vòng 44) — ngoài phạm vi vòng này; vùng sống,
 * aria-busy dòng đếm TinNhanClient, lý do khóa nút gửi/phê duyệt
 * và focus khi thử lại thành công của ba component giữ nguyên.
 * Residual: nút Thử lại tải hồ sơ người dùng UserDetailClient
 * còn tên tĩnh khi loadRetrying (đã có status sr-only báo đang
 * thử lại vòng 48) — để vòng sau, tránh chồng file chưa rõ S2.
 *
 * Assertion cũ parent cần cập nhật khi merge (nhánh rảnh giữ
 * nguyên chữ, chỉ aria-label thành điều kiện theo trạng thái bận
 * và chữ hiện điều kiện "Đang xử lý…"/"Thử lại"):
 * - mrqc-r12-s3-a11y khóa nguyên văn aria-label tĩnh của nút Thử
 *   lại bảng chấm điểm/hạng mục/tin chờ xử lý/tin đã gửi.
 * - mrqc-r25-s3-a11y khóa nguyên văn aria-label tĩnh của nút Thử
 *   lại danh sách loại mẫu (ChamDiem + HangMuc) và bác sĩ.
 * - mrqc-r26-s3-a11y khóa nguyên văn aria-label tĩnh kèm
 *   ' aria-disabled={…} aria-busy={…}' của bốn nút tải chính.
 * - mrqc-r29/r31/r39-s3-a11y khóa nguyên văn aria-label tĩnh của
 *   nút Thử lại TinNhanClient (r30 khóa tương tự nhưng test đó
 *   đã đỏ sẵn ở nền, không đỏ thêm).
 * - mrqc-r46-s3-a11y khóa nguyên văn thẻ button mở đầu kèm
 *   aria-label tĩnh của bốn nút ChamDiem/HangMuc.
 * - mrqc-r4-s3-a11y chỉ khóa tên nút trong danh sách (không kèm
 *   aria-label=") nên vẫn khớp nhánh rảnh; r8 khóa regex
 *   aria-label tĩnh nút Thử lại bảng chấm điểm — cả hai đã đỏ
 *   sẵn ở nền ở test khác, không đỏ thêm vì vòng này.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc ChamDiemClient/HangMucClient/TinNhanClient): nền
 * c9d65633b (git archive nextjs ra thư mục tạm ngoài /tmp vì
 * tmpfs đầy, không stash, 154 file) 975 test/131 FAIL -> sau sửa
 * kèm file này (155 file) 983 test/143 FAIL; 12 FAIL mới đều là
 * assertion cũ ở trên (r12: 1, r25: 3, r26: 3, r29: 1, r31: 1,
 * r39: 1, r46: 2), không FAIL mới nào khác, không FAIL nền nào
 * tự hết; file này 8/8 xanh (6 test khóa khiếm khuyết đỏ trước
 * khi sửa, 2 test hồi quy xanh cả trước/sau). tsc toàn app:
 * 42 vị trí lỗi có sẵn ở nền, sau sửa vẫn đúng 42 vị trí đó,
 * 0 lỗi mới ở ba component này.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM
 * — residual, không khẳng định đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong
 * mã nguồn.
 */

const root = join(__dirname, '..', '..');
const chamDiem = readFileSync(join(root, 'src/components/ChamDiemClient.tsx'), 'utf8');
const hangMuc = readFileSync(join(root, 'src/components/HangMucClient.tsx'), 'utf8');
const tinNhan = readFileSync(join(root, 'src/components/TinNhanClient.tsx'), 'utf8');

describe('MRQC r62 S3 a11y — ChamDiemClient nút Thử lại Label-in-Name khi bận', () => {
  it('Thử lại danh sách loại mẫu: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(chamDiem).toContain(
      "aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'}",
    );
    expect(chamDiem).toContain("onClick={() => { if (!typesLoading) void loadTypes(true); }}>{typesLoading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(chamDiem).not.toContain('aria-label="Thử lại tải danh sách loại mẫu bệnh án"');
  });

  it('Thử lại bảng chấm điểm: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(chamDiem).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải bảng chấm điểm' : 'Thử lại tải bảng chấm điểm'}",
    );
    expect(chamDiem).toContain("onClick={() => { if (!loading) void load(requestedFor ?? undefined); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(chamDiem).not.toContain('aria-label="Thử lại tải bảng chấm điểm"');
  });
});

describe('MRQC r62 S3 a11y — HangMucClient nút Thử lại Label-in-Name khi bận', () => {
  it('Thử lại danh sách loại mẫu: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(hangMuc).toContain(
      "aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'}",
    );
    expect(hangMuc).toContain("onClick={() => { if (!typesLoading) void loadTypes(true); }}>{typesLoading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(hangMuc).not.toContain('aria-label="Thử lại tải danh sách loại mẫu bệnh án"');
  });

  it('Thử lại danh sách hạng mục: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(hangMuc).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách hạng mục' : 'Thử lại tải danh sách hạng mục'}",
    );
    expect(hangMuc).toContain("onClick={() => { if (!loading) void load(requestedFor ?? blmbId); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(hangMuc).not.toContain('aria-label="Thử lại tải danh sách hạng mục"');
  });
});

describe('MRQC r62 S3 a11y — TinNhanClient nút Thử lại Label-in-Name khi bận', () => {
  it('Thử lại danh sách bác sĩ: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(tinNhan).toContain(
      "aria-label={doctorsLoading ? 'Đang xử lý… thử lại tải danh sách bác sĩ' : 'Thử lại tải danh sách bác sĩ'}",
    );
    expect(tinNhan).toContain("onClick={() => { if (!doctorsLoading) void loadDoctors(true); }}>{doctorsLoading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(tinNhan).not.toContain('aria-label="Thử lại tải danh sách bác sĩ"');
  });

  it('Thử lại tin chờ xử lý + tin đã gửi: bận hiện "Đang xử lý…", tên bắt đầu đúng chữ đó', () => {
    expect(tinNhan).toContain(
      "aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin chờ xử lý' : 'Thử lại tải tin chờ xử lý'}",
    );
    expect(tinNhan).toContain(
      "aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin đã gửi' : 'Thử lại tải tin đã gửi'}",
    );
    expect(tinNhan).toContain("onClick={() => { if (!loadingLists) void loadSent(requestedStatus); }}>{loadingLists ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(tinNhan).not.toContain('aria-label="Thử lại tải tin chờ xử lý"');
    expect(tinNhan).not.toContain('aria-label="Thử lại tải tin đã gửi"');
  });
});

describe('MRQC r62 S3 a11y — hồi quy: nút còn mounted/focus được, không disabled gốc', () => {
  it('cả bảy nút giữ aria-disabled + aria-busy theo đúng trạng thái bận', () => {
    expect(chamDiem).toContain('aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined}');
    expect(chamDiem).toContain('ref={loadRetryRef}');
    expect(hangMuc).toContain('aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined}');
    expect(hangMuc).toContain('ref={loadRetryRef}');
    expect(tinNhan).toContain('aria-disabled={doctorsLoading || undefined} aria-busy={doctorsLoading || undefined}');
    expect(tinNhan).toContain('ref={dclRetryRef}');
    expect(tinNhan).toContain('ref={sentRetryRef}');
    for (const src of [chamDiem, hangMuc, tinNhan]) {
      expect(src).not.toMatch(/(?<!aria-)disabled=\{/);
    }
  });

  it('thử lại thành công vẫn chuyển focus khỏi nút sắp tháo (vòng 25/26)', () => {
    expect(chamDiem).toContain('if (fromRetry) requestAnimationFrame(() => typesSelectRef.current?.focus());');
    expect(chamDiem).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(hangMuc).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(tinNhan).toContain('Đang thử lại tải tin chờ xử lý…');
    expect(tinNhan).toContain('Đang thử lại tải tin đã gửi…');
  });
});
