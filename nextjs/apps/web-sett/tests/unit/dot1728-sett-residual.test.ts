import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1728 Sett residual (stacked dot-1720 4fdebd527, base V2.2 544f734ca;
 * verify dot-1720 CONDITIONAL PASS, không fix-forward code/test mới —
 * điều kiện parent heavy + merge chain + guard 1302 sau Sett).
 * Residual chắc chắn còn sót:
 * 1) KioskShell đếm ngược trừ dần theo tick setInterval: tab nền/máy ngủ
 *    bị trình duyệt bóp interval nên mã + kết quả BN ở lại màn hình lâu
 *    hơn idleSeconds rất nhiều; cuộn chuột đọc kết quả không tính là đang
 *    dùng. Nay mốc hết giờ theo đồng hồ thật (deadline), tab hiện lại
 *    kiểm mốc ngay, wheel tính là tương tác.
 * 2) QueueBoard: bác sĩ đã chọn hết ca sau auto-refresh thì option biến
 *    khỏi select (hiện "Tất cả bác sĩ") nhưng state cũ vẫn lọc rỗng;
 *    AudioContext chuông không đóng khi unmount nên vào lại bảng nhiều
 *    lần là cạn giới hạn context của trình duyệt, chuông im lặng hỏng.
 *    Nay lọc/hiển thị theo effectiveDoctor còn trong danh sách, unmount
 *    đóng context. Câu đọc/payload gọi số giữ nguyên.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1728 KioskShell mốc hết giờ theo đồng hồ thật', () => {
  const s = src('src/components/KioskShell.tsx');

  it('deadlineRef + reset đặt mốc Date.now, không còn trừ dần theo tick', () => {
    expect(s).toContain('const deadlineRef = useRef<number | null>(null);');
    expect(s).toContain('deadlineRef.current = Date.now() + idleSeconds * 1000;');
    expect(s).not.toContain('remainingRef');
    const tick = s.slice(s.indexOf('const tick = () => {'), s.indexOf('const id = window.setInterval'));
    expect(tick).toContain('Math.ceil((deadlineRef.current - Date.now()) / 1000)');
    expect(tick).toContain('if (left <= 0) {');
    expect(tick).toContain("router.replace('/kiosk');");
    expect(tick).toContain('setRemaining(left);');
  });

  it('wheel là tương tác + tab hiện lại kiểm mốc ngay, cleanup đủ listener', () => {
    expect(s).toContain("window.addEventListener('wheel', onActivity, { passive: true });");
    expect(s).toContain("window.removeEventListener('wheel', onActivity);");
    expect(s).toContain("document.addEventListener('visibilitychange', onVisible);");
    expect(s).toContain("document.removeEventListener('visibilitychange', onVisible);");
    const visible = s.slice(s.indexOf('const onVisible'), s.indexOf('document.addEventListener'));
    expect(visible).toContain("document.visibilityState === 'visible'");
    expect(visible).toContain('tick();');
    // Tương tác gốc giữ nguyên.
    for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
      expect(s).toContain(`window.addEventListener('${ev}', onActivity);`);
      expect(s).toContain(`window.removeEventListener('${ev}', onActivity);`);
    }
    expect(s).toContain('data-testid="kiosk-countdown"');
    expect(s).toContain('onClick={endSession}');
  });
});

describe('dot-1728 QueueBoard bác sĩ lọc hiệu lực + đóng AudioContext', () => {
  const s = src('src/components/QueueBoard.tsx');

  it('effectiveDoctor chỉ khi còn trong danh sách, lọc/select/banner dùng nó', () => {
    expect(s).toContain("const effectiveDoctor = doctors.includes(doctor) ? doctor : '';");
    const visible = s.slice(s.indexOf('const visibleRows'), s.indexOf('const doctorCounts'));
    expect(visible).toContain('effectiveDoctor,');
    expect(visible).not.toContain('\n          doctor,\n');
    expect(s).toContain('value={effectiveDoctor}');
    expect(s).not.toContain('value={doctor}');
    expect(s).toContain('const doctorFilter = effectiveDoctor.trim();');
    // Chọn bác sĩ vẫn ghi state gốc (có ca lại thì lọc tự áp lại).
    expect(s).toContain('onChange={(e) => setDoctor(e.target.value)}');
  });

  it('unmount đóng AudioContext chuông và xóa ref', () => {
    const cleanup = s.slice(
      s.indexOf('// Unmount: hủy hẹn fallback'),
      s.indexOf('// Phát hiện hỗ trợ TTS'),
    );
    expect(cleanup).toContain('const ctx = audioCtxRef.current;');
    expect(cleanup).toContain('audioCtxRef.current = null;');
    expect(cleanup).toContain('void ctx.close().catch(() => undefined);');
    // Dừng đọc to dot-1720 giữ nguyên.
    expect(cleanup).toContain('window.speechSynthesis.cancel();');
  });
});
