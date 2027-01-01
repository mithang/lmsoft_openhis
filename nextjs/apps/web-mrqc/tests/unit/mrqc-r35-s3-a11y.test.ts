import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 35 — S3 tiếp cận (a11y), nền 999410596, phạm vi
 * HangMucClient + ChamDiemClient (residual vòng 34 ghi rõ hai
 * biểu mẫu này còn mẫu lỗi-nhập-không-chuyển-focus).
 *
 * Khuyết thật: gửi biểu mẫu hạng mục với ô bắt buộc trống/sai
 * số, tải bảng chấm điểm thiếu loại mẫu/số nhập viện, hoặc lưu
 * điểm với ô Số lỗi sai — tất cả chỉ gắn aria-invalid +
 * aria-describedby tới khối lỗi role="alert" mà KHÔNG chuyển
 * focus về ô sai đầu tiên; focus vẫn ở nút gửi/ô đang đứng nên
 * người dùng bàn phím/trình đọc màn hình không được đưa tới ô
 * cần sửa, không nghe nhãn + mô tả lỗi của chính ô đó
 * (aria-describedby chỉ đọc khi ô nhận focus), và gửi lại cùng
 * một lỗi thì chữ role="alert" không đổi nên không thông báo
 * lại. Kèm theo: mọi ô của hai biểu mẫu thiếu name và
 * autoComplete nên trình duyệt khó nhận diện mục đích ô và có
 * thể tự điền dữ liệu cá nhân vào ô nghiệp vụ QC (WCAG 1.3.5
 * Identify Input Purpose — các ô này không phải dữ liệu cá
 * nhân nên autoComplete="off" là giá trị đúng, không có token
 * mục đích cá nhân nào khớp). Cuối cùng vùng sống lỗi/thành
 * công/cảnh báo lệch điều kiện/dòng đếm chỉ mount khi đã có
 * chữ — vùng sống chèn kèm nội dung không được thông báo tin
 * cậy, phải hiện diện trước khi chữ đổi (mẫu TinNhanClient
 * vòng 31).
 *
 * Sửa tối thiểu: ref cho từng ô, lỗi kiểm tra tại chỗ chuyển
 * focus (requestAnimationFrame, sau khi aria-invalid/
 * describedby đã gắn) về đúng ô sai đầu tiên theo thứ tự kiểm
 * tra hiện có; thêm name + autoComplete="off" cho mọi ô; bốn
 * vùng sống mỗi biểu mẫu luôn mounted, trống thì sr-only không
 * chiếm chỗ, có chữ mới hiện như cũ. Không đổi endpoint,
 * payload, thứ tự/điều kiện kiểm tra, khóa chống gửi trùng,
 * aria-disabled/aria-busy, hay cách xóa lỗi khi gõ lại.
 *
 * Một assertion cũ bị thay thế có chủ đích: mrqc-r9-s2 khóa
 * className tĩnh của hộp lỗi/thông báo ChamDiemClient — vùng
 * sống luôn mounted bắt buộc class điều kiện (trống sr-only),
 * cùng bộ class cũ khi có chữ; parent cập nhật assertion đó
 * khi merge ngữ nghĩa. Residual trung thực: khối lỗi tải danh
 * sách loại mẫu/bảng
 * (typesError/loadError) chứa nút Thử lại tương tác và cấu trúc
 * span role="alert" + nút đang bị test vòng 8 khóa — chưa
 * chuyển sang luôn-mounted trong vòng này, để vòng được sửa
 * test cũ. Trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc ARIA/focus trong mã.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const hangMuc = read('src/components/HangMucClient.tsx');
const chamDiem = read('src/components/ChamDiemClient.tsx');

describe('MRQC r35 S3 a11y — HangMucClient lỗi nhập chuyển focus về ô sai đầu tiên', () => {
  it('có bản đồ ref trường + hàm focusField chuyển focus sau khi gắn aria', () => {
    expect(hangMuc).toContain(
      'const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});',
    );
    expect(hangMuc).toContain('const focusField = (field: string) => {');
    expect(hangMuc).toContain(
      "requestAnimationFrame(() => (field === 'blmbId' ? typesSelectRef.current : fieldRefs.current[field])?.focus());",
    );
  });

  it('mọi nhánh kiểm tra tại chỗ đều focus ô sai (trống, số sai, trần, chưa chọn loại mẫu)', () => {
    expect(hangMuc).toContain(
      'if (missing) { setFieldError(missing[0]); setError(`Vui lòng nhập ${missing[2]}`); setMessage(null); focusField(missing[0]); return; }',
    );
    expect(hangMuc).toContain(
      'if (badNum) { setFieldError(badNum[0]); setError(`Trường ${badNum[2]} phải là số không âm`); setMessage(null); focusField(badNum[0]); return; }',
    );
    expect(hangMuc).toContain(
      "setFieldError('Px'); setError('Trường Thứ tự hiển thị phải là số nguyên không âm'); setMessage(null); focusField('Px'); return;",
    );
    expect(hangMuc).toContain(
      "setFieldError('Score'); setError('Trường Điểm trừ vượt giới hạn số thập phân'); setMessage(null); focusField('Score'); return;",
    );
    expect(hangMuc).toContain(
      "setFieldError('Score'); setError('Trường Điểm trừ có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập'); setMessage(null); focusField('Score'); return;",
    );
    expect(hangMuc).toContain(
      "if (!(loadedFor ?? blmbId).trim()) { setFieldError('blmbId'); setError('Vui lòng chọn loại mẫu bệnh án trước khi lưu hạng mục'); setMessage(null); focusField('blmbId'); return; }",
    );
  });

  it('ref gắn vào đủ sáu ô của biểu mẫu hạng mục', () => {
    for (const f of ['Name', 'Bllmbmc', 'zklx', 'Score', 'Px', 'Remark']) {
      expect(hangMuc).toContain(`ref={(el) => { fieldRefs.current.${f} = el; }}`);
    }
  });

  it('nhận diện mục đích ô: name + autoComplete="off" cho cả tám ô', () => {
    for (const n of ['blmbId', 'blmbIdDirect', 'Name', 'Bllmbmc', 'zklx', 'Score', 'Px', 'Remark']) {
      expect(hangMuc).toContain(`name="${n}" autoComplete="off"`);
    }
    expect(hangMuc.match(/autoComplete="off"/g)).toHaveLength(8);
  });

  it('vùng sống luôn mounted: lỗi, thành công, cảnh báo lệch, dòng đếm — trống sr-only', () => {
    expect(hangMuc).toContain(
      "<p id=\"mrqc-hang-muc-error\" className={error ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(hangMuc).toContain("{error ?? ''}");
    expect(hangMuc).not.toMatch(/\{error \? \(\s*<p id="mrqc-hang-muc-error"/);
    expect(hangMuc).toContain(
      "<p ref={messageRef} tabIndex={-1} className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(hangMuc).toContain("{message ?? ''}");
    expect(hangMuc).not.toMatch(/\{message \? \(\s*<p ref=\{messageRef\}/);
    expect(hangMuc).toContain(
      "className={loadedFor !== null && trimmedCode(loadedFor) !== trimmedCode(blmbId) ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-amber-800' : 'sr-only'} role=\"status\"",
    );
    expect(hangMuc).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFor !== null && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(hangMuc).toContain('Số hạng mục kiểm soát chất lượng trong dữ liệu trả về');
    expect(hangMuc).not.toMatch(/\{loadedFor !== null && !loadError \? \(\s*<p ref=\{resultCountRef\}/);
  });

  it('giữ nguyên nghiệp vụ: endpoint, khóa gửi trùng, aria-invalid/describedby, không disabled thật', () => {
    expect(hangMuc).toContain("fetch('/api/qc/hang-muc'");
    expect(hangMuc).toContain('if (savingRef.current) return;');
    expect(hangMuc).toContain("aria-describedby={fieldError === 'Name' ? 'mrqc-hang-muc-error' : undefined}");
    expect(hangMuc).toContain("aria-describedby={fieldError === 'blmbId' ? 'mrqc-hang-muc-error' : undefined}");
    expect(hangMuc).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});

describe('MRQC r35 S3 a11y — ChamDiemClient lỗi nhập chuyển focus về ô sai đầu tiên', () => {
  it('thiếu điều kiện tải: focus ô chọn loại mẫu hoặc ô số nhập viện theo ô thiếu đầu tiên', () => {
    expect(chamDiem).toContain('const zyhRef = useRef<HTMLInputElement | null>(null);');
    expect(chamDiem).toContain('ref={zyhRef}');
    expect(chamDiem).toContain(
      "requestAnimationFrame(() => (!requested.bllx.trim() ? typesSelectRef.current : zyhRef.current)?.focus());",
    );
    expect(chamDiem).toContain("setLoadFieldError(!requested.bllx.trim() ? 'bllx' : 'zyh');");
  });

  it('ô Số lỗi sai khi lưu: focus đúng ô của dòng sai đầu tiên', () => {
    expect(chamDiem).toContain('const qxsRefs = useRef<Record<string, HTMLInputElement | null>>({});');
    expect(chamDiem).toContain('ref={(el) => { qxsRefs.current[String(r.__qxsKey)] = el; }}');
    expect(chamDiem).toContain(
      'requestAnimationFrame(() => qxsRefs.current[String(bad.__qxsKey)]?.focus()); return; }',
    );
    expect(chamDiem).toContain("aria-describedby={invalidQxsKey === String(r.__qxsKey) ? 'mrqc-cham-diem-error' : undefined}");
  });

  it('nhận diện mục đích ô: name + autoComplete="off" cho ô điều kiện và ô Số lỗi từng dòng', () => {
    for (const n of ['bllx', 'bllxDirect', 'zyh', 'blmc']) {
      expect(chamDiem).toContain(`name="${n}" autoComplete="off"`);
    }
    expect(chamDiem).toContain('name={`qxs-${String(r.__qxsKey)}`} autoComplete="off"');
    expect(chamDiem.match(/autoComplete="off"/g)).toHaveLength(5);
  });

  it('vùng sống luôn mounted: lỗi, thành công, cảnh báo lệch, dòng đếm — trống sr-only', () => {
    expect(chamDiem).toContain(
      "<p id=\"mrqc-cham-diem-error\" className={error ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(chamDiem).toContain("{error ?? ''}");
    expect(chamDiem).not.toMatch(/\{error \? \(\s*<p id="mrqc-cham-diem-error"/);
    expect(chamDiem).toContain(
      "<p className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800' : 'sr-only'} role=\"status\">",
    );
    expect(chamDiem).toContain("{message ?? ''}");
    expect(chamDiem).not.toMatch(/\{message \? \(\s*<p className="mt-4 min-w-0/);
    expect(chamDiem).toContain(
      "className={loadedFor && (trimmedCode(loadedFor.bllx) !== trimmedCode(bllx) || trimmedCode(loadedFor.zyh) !== trimmedCode(zyh)) ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-amber-800' : 'sr-only'} role=\"status\"",
    );
    expect(chamDiem).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFor && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(chamDiem).toContain('Số hạng mục chấm điểm trong dữ liệu trả về');
    expect(chamDiem).not.toMatch(/\{loadedFor && !loadError \? \(\s*<p ref=\{resultCountRef\}/);
  });

  it('giữ nguyên nghiệp vụ: endpoint, khóa gửi trùng, describedby lỗi tải, không disabled thật', () => {
    expect(chamDiem).toContain("fetch('/api/qc/cham-diem'");
    expect(chamDiem).toContain('if (savingRef.current) return;');
    expect(chamDiem).toContain("aria-describedby={loadFieldError === 'zyh' ? 'mrqc-cham-diem-load-error' : undefined}");
    expect(chamDiem).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});
