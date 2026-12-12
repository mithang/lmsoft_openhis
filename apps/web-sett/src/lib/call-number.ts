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
import type { QueueRow } from './queue-board';

/** Ghép câu gọi số từ queno + brxm + ksmc; thiếu field thì bỏ phần đó. */
export function buildCallAnnouncement(row: QueueRow): string {
  const parts: string[] = [];
  if (row.queno !== null && row.queno !== undefined) parts.push(`Mời số ${row.queno}`);
  const name = (row.brxm ?? '').trim();
  if (name !== '') parts.push(`bệnh nhân ${name}`);
  const dept = (row.ksmc ?? '').trim();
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
  for (const v of voices) {
    if ((v.lang ?? '').toLowerCase().startsWith('vi')) return v;
  }
  return null;
}

/** Một lượt đã gọi trong danh sách "Vừa gọi" (local state). */
export interface CalledEntry {
  key: string;
  queno: number | null;
  brxm: string | null;
  ksmc: string | null;
  calledAt: string;
}

/** Thêm lượt gọi mới lên đầu, tối đa `max` lượt (mặc định 5); gọi lại cùng ca thì dồn về 1 dòng. */
export function pushRecentCall(
  list: readonly CalledEntry[],
  entry: CalledEntry,
  max = 5,
): CalledEntry[] {
  return [entry, ...list.filter((e) => e.key !== entry.key)].slice(0, max);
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
