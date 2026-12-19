import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1692 Sett residual (stacked dot-1683 6d47b735a, base V2.2 544f734ca).
 * Steer verify dot-1683 CONDITIONAL: kiosk camera 2 kẽ (stream no-code
 * mồ côi khi quét lại; detect chờ xong mã cũ giết lần quét mới) +
 * residual 3 (submit rỗng Record/Visit/Bill/Itemized/Kiosk không tăng
 * seq, lỗi nhập mã bị tra cũ ghi đè). SelectorBlock xác nhận đã đóng.
 * Race còn sót cùng lớp dot-1675/1683 (Enter trong ô nhập submit lại khi
 * nút đã disabled, bản tra cũ chậm ghi đè bản mới + finally cũ tắt loading
 * của bản mới): Registration/InHosPatient/Order/RegRecord search,
 * DoctorSchedule (tra + đổi trang), UpcomingAppointments (3 pha),
 * InHosSummary (deep-link tự tra + tra tay). Nhánh validate-rỗng của
 * DoctorSchedule/Upcoming/InHosSummary tăng seq + tắt loading như steer
 * selector dot-1683 (bản cũ không ghi đè lỗi, nút không kẹt).
 * Double-submit: LoginForm Enter lần 2 gửi đăng nhập lần 2 (tốn lượt khóa
 * tài khoản), ChangePasswordForm bấm đúp đổi mật khẩu 2 lần, LogoutButton
 * bấm đúp + fetch reject kẹt unhandled — busyRef guard, payload giữ nguyên.
 * Không đổi tiền/BHYT/wallet. Residual chỉ ghi: schema allowlist, manual
 * selector existence/readonly, formatCellValue package, svcOrganizeId
 * fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const SEARCH_FORMS = [
  'src/components/RegistrationSearch.tsx',
  'src/components/InHosPatientSearch.tsx',
  'src/components/OrderSearch.tsx',
  'src/components/RegRecordSearch.tsx',
  'src/components/DoctorSchedule.tsx',
  'src/components/UpcomingAppointments.tsx',
  'src/components/InHosSummary.tsx',
];

describe('dot-1692 race seq các form tra cứu còn sót', () => {
  it.each(SEARCH_FORMS)('%s: seq tăng đầu tra, guard sau await/catch, finally chỉ bản mới nhất', (rel) => {
    const s = src(rel);
    expect(s).toContain('const seqRef = useRef(0);');
    expect(s).toContain('const seq = ++seqRef.current;');
    expect(s).toContain('if (seq !== seqRef.current) return;');
    expect(s).toContain('if (seq === seqRef.current) setError(');
    expect(s).toContain('if (seq === seqRef.current) setLoading(false);');
    // Không còn finally tắt loading vô điều kiện trong các form này.
    expect(s).not.toContain('    } finally {\n      setLoading(false);');
  });

  it('UpcomingAppointments guard đủ 3 pha (hồ sơ, đăng ký, sổ đặt lịch)', () => {
    const s = src('src/components/UpcomingAppointments.tsx');
    expect(s.split('if (seq !== seqRef.current) return;')).toHaveLength(4);
    const phase1 = s.indexOf('const regRecords =');
    const phase2 = s.indexOf('registrations.push(');
    const book = s.indexOf('setBookRecords(bookRows);');
    const guards = [...s.matchAll(/if \(seq !== seqRef\.current\) return;/g)].map((m) => m.index ?? -1);
    expect(guards[0]).toBeLessThan(phase1);
    expect(guards[1]).toBeLessThan(phase2);
    expect(guards[2]).toBeLessThan(book);
  });

  it.each([
    ['src/components/DoctorSchedule.tsx', "setError('Chọn khoảng ngày"],
    ['src/components/UpcomingAppointments.tsx', "setError('Nhập số thẻ hoặc số khám bệnh"],
    ['src/components/InHosSummary.tsx', "setError('Nhập số nội trú hoặc số thẻ"],
  ])('%s: validate-rỗng tăng seq + tắt loading trước lỗi (không kẹt, bản cũ không ghi đè)', (rel, err) => {
    const s = src(rel);
    const at = s.indexOf(err);
    expect(at).toBeGreaterThan(0);
    const before = s.slice(Math.max(0, at - 220), at);
    expect(before).toContain('++seqRef.current;');
    expect(before).toContain('setLoading(false);');
    expect(before.indexOf('++seqRef.current;')).toBeLessThan(before.indexOf('setLoading(false);'));
  });
});

describe('dot-1692 double-submit login/đổi mật khẩu/đăng xuất', () => {
  it('LoginForm: busyRef chặn Enter lần 2, payload đăng nhập giữ nguyên', () => {
    const s = src('src/components/LoginForm.tsx');
    const onSubmit = s.slice(s.indexOf('async function onSubmit'));
    expect(onSubmit.indexOf('if (busyRef.current) return;')).toBeLessThan(
      onSubmit.indexOf("fetch('/api/auth/login'"),
    );
    expect(s).toContain('busyRef.current = true;');
    expect(s).toContain('busyRef.current = false;');
    expect(s).toContain('JSON.stringify({ username: username.trim(), password })');
  });

  it('ChangePasswordForm: busyRef chặn bấm đúp, payload giữ nguyên', () => {
    const s = src('src/components/ChangePasswordForm.tsx');
    const submit = s.slice(s.indexOf('async function submit()'));
    expect(submit.indexOf('if (busyRef.current) return;')).toBeLessThan(
      submit.indexOf("fetch('/api/doi-mat-khau'"),
    );
    expect(s).toContain('JSON.stringify({ newpwd, renewpwd })');
    expect(s).toContain('busyRef.current = false;');
  });

  it('LogoutButton: busyRef chặn bấm đúp, fetch reject vẫn về /login', () => {
    const s = src('src/components/LogoutButton.tsx');
    expect(s).toContain('if (busyRef.current) return;');
    expect(s).toContain("await fetch('/api/auth/logout', { method: 'POST' });");
    expect(s.indexOf('} catch {')).toBeLessThan(s.indexOf("router.push('/login');"));
  });
});

describe('dot-1692 steer verify dot-1683: kiosk camera 2 kẽ', () => {
  it('startCameraScan stopCamera trước khi cấp token mới (stream no-code cũ không mồ côi)', () => {
    const s = src('src/components/KioskLookup.tsx');
    const start = s.slice(s.indexOf('async function startCameraScan()'));
    const stopAt = start.indexOf('stopCamera();');
    const tokenAt = start.indexOf('const cameraSeq = ++cameraSeqRef.current;');
    expect(stopAt).toBeGreaterThanOrEqual(0);
    expect(stopAt).toBeLessThan(tokenAt);
    expect(start.indexOf("setCameraStatus('scanning');")).toBeLessThan(tokenAt);
  });

  it('tick kiểm cameraSeq ngay sau await detector.detect, trước runLookup mã cũ', () => {
    const s = src('src/components/KioskLookup.tsx');
    const tick = s.slice(s.indexOf('const tick = async ()'));
    const detectAt = tick.indexOf('await detector.detect(video);');
    const guardAt = tick.indexOf('if (cameraSeq !== cameraSeqRef.current) return;');
    const lookupAt = tick.indexOf('await runLookup(scanned);');
    expect(detectAt).toBeGreaterThanOrEqual(0);
    expect(guardAt).toBeGreaterThan(detectAt);
    expect(guardAt).toBeLessThan(lookupAt);
  });

  it.each([
    ['src/components/RecordSummary.tsx', "setError('Nhập số thẻ, số khám bệnh hoặc số nhập viện"],
    ['src/components/VisitTimeline.tsx', "setError('Nhập số thẻ hoặc số khám bệnh"],
    ['src/components/BillUnpaidLookup.tsx', "setError('Nhập số khám bệnh để tra cứu"],
    ['src/components/BillUnpaidLookup.tsx', "setDetailError('Nhập mã đơn thuốc"],
    ['src/components/ItemizedStatement.tsx', "setError('Cần nhập ít nhất một khóa"],
    ['src/components/KioskLookup.tsx', "setError('Nhập mã thẻ, số khám bệnh"],
  ])('%s: submit rỗng tăng seq + tắt loading trước lỗi nhập mã', (rel, err) => {
    const s = src(rel);
    const at = s.indexOf(err);
    expect(at).toBeGreaterThan(0);
    const before = s.slice(Math.max(0, at - 320), at);
    expect(before).toContain('++seqRef.current;');
    expect(before).toContain('setLoading(false);');
  });
});
