import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1720 Sett residual (stacked dot-1712 528a27d4a, base V2.2 544f734ca;
 * verify dot-1712 FAIL test-only xuất hiện giữa vòng: fix-forward sửa
 * comment KioskLookup bỏ literal stopCamera()/streamRef trong slice
 * test dot-1712 tự đỏ, không đổi logic; verify dot-1700 CONDITIONAL
 * không có fix-forward code/test bắt buộc).
 * Residual chắc chắn còn sót:
 * 1) QueueBoard TTS: speakAnnouncement cancel() utterance cũ khi gọi số
 *    mới -> onend/onerror của lượt cũ về sau hủy fallback 20s + tắt
 *    "Đang đọc…" của lượt mới; nút "Tắt tiếng" chỉ lật state, lượt đang
 *    đọc vẫn đọc tiếp; unmount (điều hướng SPA) không cancel
 *    speechSynthesis nên vẫn đọc tên BN của bảng cũ ở trang mới.
 *    speechSeqRef token cho onend/onerror, toggleMute dừng ngay khi tắt,
 *    unmount tăng token + cancel. Câu đọc/payload gọi số giữ nguyên.
 * 2) CsvExportButton: banner "Đã tải tệp …" giữ nguyên sau khi dữ liệu
 *    đổi (tra cứu mới/auto-refresh) -> tưởng dữ liệu đang hiện đã xuất.
 *    Chỉ hiện khi nội dung CSV hiện tại (bỏ dòng giờ xuất mà
 *    buildCsvDocument đóng dấu mỗi lần render) khớp bản đã tải.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1720 QueueBoard TTS token/mute/unmount', () => {
  const s = src('src/components/QueueBoard.tsx');

  it('speechSeqRef riêng, token tăng trước speakAnnouncement, onend/onerror có guard trước hủy fallback', () => {
    expect(s).toContain('const speechSeqRef = useRef(0);');
    const speak = s.slice(s.indexOf('function speakText'), s.indexOf('function chime()'));
    const inc = speak.indexOf('const speechSeq = ++speechSeqRef.current;');
    const call = speak.indexOf('speakAnnouncement(window.speechSynthesis, text, {');
    expect(inc).toBeGreaterThan(-1);
    expect(inc).toBeLessThan(call);
    for (const handler of ['u.onend = () => {', 'u.onerror = () => {']) {
      const at = speak.indexOf(handler);
      const guard = speak.indexOf('if (speechSeq !== speechSeqRef.current) return;', at);
      const cancel = speak.indexOf('speakingFallbackRef.current?.cancel();', at);
      expect(at).toBeGreaterThan(-1);
      expect(guard).toBeGreaterThan(at);
      expect(guard).toBeLessThan(cancel);
    }
    // Fallback arm + ghi chú giọng đọc của lượt mới giữ nguyên.
    expect(speak).toContain('speakingFallbackRef.current.arm();');
  });

  it('toggleMute: tắt tiếng tăng token + hủy fallback + cancel speechSynthesis; nút dùng toggleMute', () => {
    const toggle = s.slice(s.indexOf('function toggleMute()'), s.indexOf('function callNumber'));
    expect(toggle).toContain('const next = !muted;');
    expect(toggle).toContain('setMuted(next);');
    const branch = toggle.slice(toggle.indexOf('if (next) {'));
    expect(branch).toContain('speechSeqRef.current++;');
    expect(branch).toContain('speakingFallbackRef.current?.cancel();');
    expect(branch).toContain('setSpeaking(false);');
    expect(branch).toContain('window.speechSynthesis.cancel();');
    expect(s).toContain('onClick={toggleMute}');
    expect(s).not.toContain('onClick={() => setMuted((m) => !m)}');
  });

  it('unmount tăng token + hủy fallback + cancel speechSynthesis', () => {
    const cleanup = s.slice(
      s.indexOf('// Unmount: hủy hẹn fallback'),
      s.indexOf('// Phát hiện hỗ trợ TTS'),
    );
    expect(cleanup).toContain('speechSeqRef.current++;');
    expect(cleanup).toContain('speakingFallbackRef.current?.cancel();');
    expect(cleanup).toContain('window.speechSynthesis.cancel();');
  });
});

describe('dot-1720 CsvExportButton banner chỉ khi dữ liệu khớp bản đã tải', () => {
  const s = src('src/components/CsvExportButton.tsx');

  it('lưu body đã tải, banner so body hiện tại bỏ dòng giờ xuất', () => {
    expect(s).toContain("!line.startsWith('# Ngày giờ xuất:')");
    expect(s).toContain(
      'const [downloaded, setDownloaded] = useState<{ fileName: string; body: string } | null>(null);',
    );
    expect(s).toContain(
      'const downloadedFile = downloaded && downloaded.body === csvBody(csv) ? downloaded.fileName : null;',
    );
    expect(s).toContain(
      'if (downloadCsv(fileName, csv)) setDownloaded({ fileName, body: csvBody(csv) });',
    );
    // Không còn state banner vô điều kiện của bản cũ.
    expect(s).not.toContain('setDownloadedFile');
    // Điều kiện bật nút + cảnh báo riêng tư giữ nguyên.
    expect(s).toContain('shouldEnableCsvExport({ hasData, loading, error })');
    expect(s).toContain('{CSV_WARNING}');
  });
});
