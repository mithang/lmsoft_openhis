/**
 * Gọi số bằng giọng nói tiếng Việt — logic thuần (dễ unit test, tính năng #23).
 *
 * - Ghép câu gọi từ dữ liệu THẬT của dòng hàng đợi (queno, brxm, ksmc):
 *   vd "Mời số 3, bệnh nhân A Binh, vào phòng khám Khoa Nội".
 *   Thiếu field nào thì bỏ phần đó, KHÔNG bịa.
 * - Chọn giọng vi-VN trong danh sách giọng của trình duyệt (Web Speech API);
 *   không có giọng Việt thì trả null -> dùng giọng mặc định của trình duyệt.
 * - Danh sách "Vừa gọi": tối đa 5 lượt, mới nhất lên đầu, trùng ca thì dồn
 *   về 1 dòng mới nhất (local state, reload là mất — không ghi DB).
 * - Đọc to qua speechSynthesis: chỉ đọc khi đã "Bật âm thanh" (trình duyệt
 *   chặn autoplay) và không tắt tiếng; mọi trường hợp còn lại trả lý do rõ
 *   ràng để giao diện ghi chú, không đọc lén.
 */
import { formatCountValue } from './booking-esb';
import type { QueueRow } from './queue-board';

/**
 * Ghép câu gọi số từ queno + brxm + ksmc; thiếu field thì bỏ phần đó.
 * dot-1531: queno gốc short?/int? nullable (RegisteredInfoRespVO/
 * TreatEntityDTO) — 0 thật vẫn gọi "Mời số 0", null/rỗng/NaN/Infinity/
 * object runtime -> bỏ phần số như thiếu field, không đọc "Mời số NaN".
 */
export function buildCallAnnouncement(row: QueueRow): string {
  const safe = (typeof row === 'object' && row !== null && !Array.isArray(row) ? row : {}) as QueueRow;
  const parts: string[] = [];
  const queno = formatCountValue(safe.queno);
  if (queno !== '—') parts.push(`Mời số ${queno}`);
  const name = typeof safe.brxm === 'string' ? safe.brxm.trim() : ''; // dot-1575: runtime lạ không crash/đọc thô
  if (name !== '') parts.push(`bệnh nhân ${name}`);
  const dept = typeof safe.ksmc === 'string' ? safe.ksmc.trim() : '';
  if (dept !== '') parts.push(`vào phòng khám ${dept}`);
  if (parts.length === 0) return 'Mời bệnh nhân vào phòng khám';
  return parts.join(', ');
}

/** Giọng nói tối thiểu cần cho việc chọn giọng (khớp SpeechSynthesisVoice). */
export interface VoiceLike {
  lang?: string;
  name?: string;
}

/** Chọn giọng tiếng Việt đầu tiên (lang bắt đầu bằng "vi", không phân biệt hoa thường). */
export function pickVietnameseVoice(voices: readonly VoiceLike[]): VoiceLike | null {
  for (const v of Array.isArray(voices) ? voices : []) {
    if (typeof v === 'object' && v !== null && typeof v.lang === 'string' && v.lang.toLowerCase().startsWith('vi')) return v; // dot-1575
  }
  return null;
}

/** Một lượt đã gọi trong danh sách "Vừa gọi" (local state). */
export interface CalledEntry {
  key: string;
  queno: number | null;
  brxm: string | null;
  ksmc: string | null;
  /** Bác sĩ phân công của ca lúc gọi (dot-32) — optional để tương thích ngược
   *  với entry cũ chưa có field này; null = dữ liệu thật không phân bác sĩ. */
  ysxm?: string | null;
  calledAt: string;
}

/** Thêm lượt gọi mới lên đầu, tối đa `max` lượt (mặc định 5); gọi lại cùng ca thì dồn về 1 dòng. */
export function pushRecentCall(
  list: readonly CalledEntry[],
  entry: CalledEntry,
  max = 5,
): CalledEntry[] {
  const valid = (Array.isArray(list) ? list : []).filter(
    (e) => typeof e === 'object' && e !== null && typeof e.key === 'string' && e.key.trim() !== '',
  );
  const cap = typeof max === 'number' && Number.isInteger(max) && max >= 0 ? max : 5;
  if (typeof entry !== 'object' || entry === null || typeof entry.key !== 'string' || entry.key.trim() === '') {
    return valid.slice(0, cap);
  }
  return [entry, ...valid.filter((e) => e.key !== entry.key)].slice(0, cap);
}

/** Utterance tối thiểu cần cho việc đọc to (khớp SpeechSynthesisUtterance). */
export interface UtteranceLike {
  text: string;
  lang: string;
  voice: VoiceLike | null;
}

/** speechSynthesis tối thiểu cần cho việc đọc to (khớp SpeechSynthesis). */
export interface SpeechSynthLike {
  getVoices(): VoiceLike[];
  speak(utterance: UtteranceLike): void;
  cancel(): void;
}

export type SpeakResult =
  | { status: 'spoken'; voice: VoiceLike | null }
  | { status: 'unsupported' }
  | { status: 'locked' }
  | { status: 'muted' };

/**
 * Fallback tắt chỉ báo "Đang đọc…" (dot-32): Firefox headless không có giọng
 * vi-VN nên utterance có thể không bao giờ kích hoạt onend/onerror — chỉ báo
 * đọng lại mãi. Hẹn 20 giây: hết hạn mà chưa có onend/onerror thì component
 * tự tắt chỉ báo + ghi chú rõ. onend/onerror hoặc gọi số mới hoặc unmount
 * thì hủy hẹn (arm mới hủy hẹn cũ).
 */
export const SPEAKING_FALLBACK_MS = 20_000;

/** Timer tối thiểu cần cho fallback — inject được để unit test fake timer. */
export interface SpeakingFallbackTimer {
  setTimeout: (cb: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (id: ReturnType<typeof setTimeout>) => void;
}

/** Timer mặc định: gọi globalThis lúc chạy để vi.useFakeTimers() bắt được. */
const defaultSpeakingFallbackTimer: SpeakingFallbackTimer = {
  setTimeout: (cb, ms) => globalThis.setTimeout(cb, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id),
};

export interface SpeakingFallback {
  /** Hẹn fallback (hủy hẹn cũ nếu có rồi hẹn mới). */
  arm: () => void;
  /** Hủy hẹn đang chờ (nếu có); gọi nhiều lần vẫn an toàn. */
  cancel: () => void;
}

/** Tạo fallback "Đang đọc…" cho một phiên đọc; timer inject được cho test. */
export function createSpeakingFallback(
  onFallback: () => void,
  timer: SpeakingFallbackTimer = defaultSpeakingFallbackTimer,
  delayMs: number = SPEAKING_FALLBACK_MS,
): SpeakingFallback {
  let id: ReturnType<typeof setTimeout> | null = null;
  const cancel = () => {
    if (id !== null) {
      timer.clearTimeout(id);
      id = null;
    }
  };
  return {
    arm() {
      cancel();
      id = timer.setTimeout(() => {
        id = null;
        onFallback();
      }, delayMs);
    },
    cancel,
  };
}

/**
 * Đọc to câu gọi số. Trả trạng thái để giao diện ghi chú đúng lý do khi
 * không đọc: chưa có speechSynthesis (SSR / trình duyệt không hỗ trợ),
 * chưa "Bật âm thanh", hoặc đang tắt tiếng.
 */
export function speakAnnouncement(
  synth: SpeechSynthLike | null | undefined,
  text: string,
  opts: {
    audioUnlocked: boolean;
    muted: boolean;
    createUtterance: (text: string) => UtteranceLike;
  },
): SpeakResult {
  if (!synth) return { status: 'unsupported' };
  if (opts.muted) return { status: 'muted' };
  if (!opts.audioUnlocked) return { status: 'locked' };
  const voice = pickVietnameseVoice(synth.getVoices());
  const utterance = opts.createUtterance(text);
  utterance.lang = 'vi-VN';
  utterance.voice = voice;
  synth.cancel();
  synth.speak(utterance);
  return { status: 'spoken', voice };
}
