'use client';

import { bffCount, bffErrorText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BlockedPanel } from './BlockedPanel';
import { CsvExportButton } from './CsvExportButton';
import { buildCsvDocument, csvFileName, queueRowsToSection } from '@/lib/csv-export';
import {
  buildCallAnnouncement,
  createSpeakingFallback,
  pushRecentCall,
  speakAnnouncement,
} from '@/lib/call-number';
import type { CalledEntry } from '@/lib/call-number';
import { filterQueueRowsByDept } from '@/lib/dept-waiting';
import { distinctDoctors, doctorLabel, filterQueueRowsByDoctor } from '@/lib/doctor-queue';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';
import {
  formatSnapshotTimeVi,
  isQueueSnapshotData,
  loadOfflineSnapshot,
  QUEUE_SNAPSHOT_KEY,
  saveOfflineSnapshot,
} from '@/lib/offline-snapshot';
import {
  compareQueueByGhsj,
  compareQueueByQueno,
  deptLabel,
  filterQueueRows,
  groupQueueByDept,
  queueRowKey,
  sortQueueRows,
} from '@/lib/queue-board';
import type { QueueRow, QueueSortMode } from '@/lib/queue-board';
import { TV_AUTO_REFRESH_MS } from '@/lib/waiting-room';
import { maskPatientName } from '@/lib/kiosk';
import { QueueTicketButton } from './QueueTicketButton';

/**
 * Bảng hàng đợi khám ngoại trú — dữ liệu THẬT qua BFF /api/sett/registration
 * (Sett.API 7002 OutPatientRegistrationQuery, không cần JWT).
 * Pattern: FPT eHospital Smart Queue + Cerner Ambulatory Organizer + Oracle
 * Patient Queue — nhóm theo khoa, số thứ tự lớn, tự làm mới định kỳ,
 * tìm nhanh theo tên/mã, nút Refresh Now.
 *
 * "Gọi số" (#23, pattern LineQ/Waiter/BridgeERP): bấm "Gọi số" trên một ca
 * đang chờ -> bảng lớn hiện số được gọi (queno + tên + khoa/phòng) kèm chuông
 * chú ý (biểu tượng chuông + viền nhấp nháy; chuông âm thanh bằng WebAudio
 * oscillator, không file audio), trình duyệt đọc to câu gọi bằng giọng tiếng
 * Việt qua Web Speech API (cần 1 lần chạm "Bật âm thanh" trước — trình duyệt
 * chặn autoplay). Có nút gọi lại + tắt tiếng, danh sách "Vừa gọi" giữ tối đa
 * 5 lượt gần nhất. GIỚI HẠN THẬT (ghi rõ trên trang): trạng thái "đã gọi" CHỈ
 * là local state — không ghi DB, reload là mất, không đồng bộ 2 màn hình;
 * giọng TTS tiếng Việt phụ thuộc trình duyệt/máy (không có giọng vi-VN thì
 * dùng giọng mặc định + ghi chú). Đổi trạng thái check-in là ghi đăng ký mới,
 * BLOCKED-NO-API `sett-register` (OutpatientReg/mz_gh chỉ Sett Web 5221 ghi
 * được). Giá trị mjzbzValue có thể còn chữ Trung trong dữ liệu thật — hiển
 * thị nguyên, không tự dịch.
 *
 * Lọc theo khoa (tính năng #34, dot-28): prop initialDept từ ?khoa= của
 * /khoa-dang-kham — lọc client-side SAU khi fetch, cùng với lọc keyword
 * (không có khoa thì hành vi mặc định không đổi). CSV #28 chỉ xuất các
 * dòng đang hiển thị nên tự đúng khi lọc theo khoa.
 *
 * Lọc theo bác sĩ (tính năng #47, dot-42): dropdown "Bác sĩ" liệt kê các
 * bác sĩ đang có ca chờ (distinct ysxm từ chính các dòng đang hiển thị,
 * null -> "Chưa phân bác sĩ"), chọn một bác sĩ thì lọc client-side SAU khi
 * fetch, cùng với lọc keyword + lọc khoa. CSV #28 chỉ xuất các dòng đang
 * hiển thị nên tự đúng khi lọc theo bác sĩ. GIỚI HẠN THẬT: demo chỉ 1 ca
 * chờ, ysxm null -> dropdown demo chỉ có 1 mục "Chưa phân bác sĩ"; không
 * có danh bạ bác sĩ đầy đủ (Y003 chỉ trả 2 tài khoản admin, #17 vẫn loại).
 *
 * Sắp xếp theo thời gian chờ (tính năng #56, dot-51): dropdown "Sắp xếp"
 * — "Mặc định (theo số thứ tự)" (giữ thứ tự cũ theo queno) hoặc "Chờ lâu
 * nhất trước" (sắp theo ghsj tăng dần — ca đăng ký sớm nhất lên đầu).
 * Sắp xếp client-side SAU các lọc hiện có (keyword + khoa + bác sĩ), trước
 * khi nhóm theo khoa; CSV #28 chỉ xuất dòng đang hiển thị nên tự đúng.
 * GIỚI HẠN THẬT: demo chỉ 1 ca chờ nên thứ tự sắp xếp chỉ chứng minh được
 * tầm thường trên demo (1 dòng thì mọi thứ tự đều như nhau); giá trị chỉ
 * hiện ở bệnh viện thật có nhiều ca chờ. Không làm huy hiệu thời gian chờ
 * (đã loại — dữ liệu demo 2024 nên mọi huy hiệu đều đỏ vô nghĩa; sắp xếp
 * chỉ cần thứ tự tương đối của ghsj nên vẫn đúng).
 *
 * Chế độ TV phòng chờ #43 (dot-38): prop tv=true — bảng số lớn + tự làm
 * mới 60 giây (TV_AUTO_REFRESH_MS), ẨN ô tìm nhanh + nút Xuất CSV (màn hình
 * công khai), giữ nguyên panel "Gọi số bằng giọng nói" (khung "vừa gọi" +
 * TTS là phần (b) của màn hình TV) và nút "Gọi số" trên từng ca. Tên BN
 * hiện đầy đủ theo spec #43 (queno + tên + khoa) — như bảng chờ thường;
 * chỉ kiosk mới che tên (maskPatientName). Mặc định tv=false: hành vi
 * trang thường / kiosk không đổi.
 */
const AUTO_REFRESH_MS = 30_000;

/** Chuông chú ý 2 nốt (ding-dong) bằng WebAudio oscillator — không file audio. */
function playAttentionChime(ctx: AudioContext) {
  const now = ctx.currentTime;
  [880, 659.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t0 = now + i * 0.35;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.55);
  });
}

export function QueueBoard({
  initialDept = '',
  kiosk = false,
  tv = false,
}: {
  initialDept?: string;
  kiosk?: boolean;
  /** Màn hình phòng chờ #43: số lớn + tự làm mới 60 giây, ẩn tìm/CSV. */
  tv?: boolean;
}) {
  const [rows, setRows] = useState<QueueRow[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  // Lọc theo bác sĩ #47: '' = tất cả bác sĩ (mặc định, không lọc).
  const [doctor, setDoctor] = useState('');
  // Sắp xếp #56: 'queno' = mặc định theo số thứ tự (giữ thứ tự cũ).
  const [sort, setSort] = useState<QueueSortMode>('queno');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [called, setCalled] = useState<Record<string, string>>({});
  // Gọi số #23 — toàn bộ là local state (không ghi DB, reload là mất).
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsSupported, setTtsSupported] = useState<boolean | null>(null);
  const [ttsNote, setTtsNote] = useState<string | null>(null);
  const [currentCall, setCurrentCall] = useState<{
    row: QueueRow;
    entry: CalledEntry;
    text: string;
  } | null>(null);
  const [recentCalls, setRecentCalls] = useState<CalledEntry[]>([]);
  const seqRef = useRef(0); // dot-1664: auto-refresh/tìm kiếm chồng load, bản cũ không ghi đè
  const audioCtxRef = useRef<AudioContext | null>(null);
  // Fallback "Đang đọc…" (dot-32): 1 instance cho cả component, arm lại mỗi
  // lần đọc mới (arm hủy hẹn cũ), cancel khi onend/onerror hoặc unmount.
  const speakingFallbackRef = useRef<ReturnType<typeof createSpeakingFallback> | null>(null);
  // dot-1720: token lượt đọc — onend/onerror của utterance cũ (bị
  // synth.cancel() khi gọi số mới / tắt tiếng) không được hủy fallback
  // hay tắt "Đang đọc…" của lượt mới.
  const speechSeqRef = useRef(0);

  // Unmount: hủy hẹn fallback + dừng đọc to (điều hướng SPA sang trang
  // khác mà speechSynthesis vẫn đọc tên BN của bảng cũ là lộ thông tin).
  useEffect(() => {
    return () => {
      speechSeqRef.current++;
      speakingFallbackRef.current?.cancel();
      speakingFallbackRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      // dot-1728: đóng AudioContext chuông — không đóng thì mỗi lần vào
      // lại bảng là 1 context mới, trình duyệt giới hạn số context sống
      // nên chuông sẽ im lặng hỏng sau vài lần điều hướng SPA.
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    };
  }, []);

  // Phát hiện hỗ trợ TTS sau khi mount (tránh lệch SSR).
  useEffect(() => {
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
  }, []);
  const keywordRef = useRef('');
  keywordRef.current = appliedKeyword;
  // Snapshot offline #30: giờ lưu snapshot đang hiển thị (null = dữ liệu tươi).
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [showingSnapshot, setShowingSnapshot] = useState(false);

  /**
   * Khôi phục snapshot hàng đợi đã lưu (chỉ dữ liệu công khai: queno + tên +
   * khoa — đã hiện trên bảng chờ). Trả true khi có snapshot hợp lệ.
   */
  const restoreSnapshot = useCallback((): boolean => {
    const snap = loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData);
    if (!snap) return false;
    setRows(snap.data.rows);
    // dot-2108: snapshot total nhỏ hơn số dòng thật là tổng giả.
    setTotal(Math.max(snap.data.total, snap.data.rows.length));
    setSnapshotAt(snap.savedAt);
    setShowingSnapshot(true);
    setError(null);
    return true;
  }, []);

  const load = useCallback(async (q: string) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ q, rows: '50', page: '1' });
      const res = await fetch(`/api/sett/registration?${qs.toString()}`);
      // dot-1754: type đúng runtime chưa tin cậy (ok/error/list/records
      // đều unknown, narrowing bằng guard dưới) thay cast thẳng QueueRow[].
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown; // dot-1796: data/pagination qua bffObject duoi
      } | null;
      if (seq !== seqRef.current) return;
      const data = bffObject(json?.data);
      if (json?.ok !== true || !data || !Array.isArray(data.list)) {
        // BFF trả lỗi (máy chủ còn trả lời): KHÔNG dùng snapshot — snapshot
        // chỉ dành cho mất mạng (fetch throw), không che lỗi server.
        // dot-1747: rows đã xóa thì banner snapshot cũ cũng phải tắt,
        // không treo câu "ngoại tuyến — hiển thị dữ liệu đã tải trước đó"
        // cạnh panel lỗi khi chẳng còn dòng snapshot nào đang hiện.
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        setRows(null);
        setTotal(null); // dot-1754: header không ghi tổng cũ cạnh panel lỗi
        setShowingSnapshot(false);
        setSnapshotAt(null);
        return;
      }
      const list = bffObjectRows<QueueRow>(data.list);
      const total = bffCount(bffObject(data.pagination)?.records, list.length);
      setRows(list);
      setTotal(total);
      setLastRefresh(new Date());
      // Lưu snapshot mỗi lần tải tươi thành công (ghi đè bản cũ).
      saveOfflineSnapshot(QUEUE_SNAPSHOT_KEY, { rows: list, total });
      setSnapshotAt(null);
      setShowingSnapshot(false);
    } catch {
      if (seq !== seqRef.current) return;
      // Mất mạng / không tới được BFF: hiện snapshot đã tải gần nhất (kèm giờ).
      if (!restoreSnapshot()) {
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        setRows(null);
        setTotal(null); // dot-1754: như nhánh BFF lỗi, không tổng cũ cạnh panel lỗi
        // dot-1747: snapshot hết hạn/hỏng giữa chừng, không khôi phục
        // được thì banner snapshot cũ cũng không còn đúng nữa.
        setShowingSnapshot(false);
        setSnapshotAt(null);
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [restoreSnapshot]);

  useEffect(() => {
    void load('');
  }, [load]);

  // Chế độ TV #43: tự làm mới mỗi 60 giây (wall mode, như #11); thường 30 giây.
  const refreshMs = tv ? TV_AUTO_REFRESH_MS : AUTO_REFRESH_MS;

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void load(keywordRef.current);
    }, refreshMs);
    return () => clearInterval(id);
  }, [autoRefresh, load, refreshMs]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    // dot-1819: appliedKeyword trang thanh thong bao tu khoa gia va
    // auto-refresh load(keywordRef) gui q trang; trim mot lan o day.
    setAppliedKeyword(keyword.trim());
    void load(keyword.trim());
  }

  /** 1 lần chạm mở khóa âm thanh (trình duyệt chặn autoplay). */
  function unlockAudio() {
    try {
      if (!audioCtxRef.current) {
        const AC =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) audioCtxRef.current = new AC();
      }
      void audioCtxRef.current?.resume();
    } catch {
      // Không có WebAudio: vẫn mở khóa phần đọc to, chuông âm thanh bỏ qua.
    }
    setAudioUnlocked(true);
    setTtsNote('Đã bật âm thanh — bấm “Gọi số” để gọi một ca đang chờ.');
  }

  /** Đọc to câu gọi qua Web Speech API; trả ghi chú trạng thái để hiển thị.
   *  Fallback (dot-32): khi đọc thật, hẹn 20s tắt chỉ báo "Đang đọc…" phòng
   *  trình duyệt không kích hoạt onend/onerror (Firefox headless không có
   *  giọng vi-VN); onend/onerror hủy hẹn, gọi số mới arm lại (hủy hẹn cũ). */
  function speakText(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsNote('Trình duyệt này không hỗ trợ đọc to (không có Web Speech API) — chỉ hiện bảng gọi số.');
      setSpeaking(false);
      return;
    }
    const speechSeq = ++speechSeqRef.current;
    const res = speakAnnouncement(window.speechSynthesis, text, {
      audioUnlocked,
      muted,
      createUtterance: (t) => {
        const u = new SpeechSynthesisUtterance(t);
        u.onend = () => {
          if (speechSeq !== speechSeqRef.current) return;
          speakingFallbackRef.current?.cancel();
          setSpeaking(false);
        };
        u.onerror = () => {
          if (speechSeq !== speechSeqRef.current) return;
          speakingFallbackRef.current?.cancel();
          setSpeaking(false);
        };
        return u;
      },
    });
    if (res.status === 'spoken') {
      setSpeaking(true);
      if (!speakingFallbackRef.current) {
        speakingFallbackRef.current = createSpeakingFallback(() => {
          setSpeaking(false);
          setTtsNote(
            'Không nhận được tín hiệu kết thúc đọc từ trình duyệt — đã tự tắt chỉ báo sau 20 giây.',
          );
        });
      }
      speakingFallbackRef.current.arm();
      setTtsNote(
        res.voice
          ? `Đang đọc bằng giọng tiếng Việt: ${typeof res.voice.name === 'string' ? res.voice.name : ''} (${typeof res.voice.lang === 'string' && res.voice.lang.trim() !== '' ? res.voice.lang : 'vi-VN'}).`
          : 'Không tìm thấy giọng tiếng Việt trên máy này — đang đọc bằng giọng mặc định của trình duyệt.',
      );
    } else if (res.status === 'locked') {
      setTtsNote('Chưa bật âm thanh — bấm “Bật âm thanh” trước rồi gọi số, trình duyệt chặn tự phát tiếng.');
    } else if (res.status === 'muted') {
      setTtsNote('Đang tắt tiếng — bấm “Bật tiếng” để đọc lại.');
    } else {
      setTtsNote('Trình duyệt này không hỗ trợ đọc to (không có Web Speech API) — chỉ hiện bảng gọi số.');
    }
  }

  /** Chuông chú ý (chỉ sau khi đã mở khóa âm thanh và không tắt tiếng). */
  function chime() {
    const ctx = audioCtxRef.current;
    if (!audioUnlocked || muted || !ctx) return;
    try {
      playAttentionChime(ctx);
    } catch {
      // Chuông lỗi thì bỏ qua, vẫn đọc to / hiện bảng.
    }
  }

  /** Tắt tiếng phải dừng lượt đang đọc ngay, không chỉ chặn lượt sau. */
  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (next) {
      speechSeqRef.current++;
      speakingFallbackRef.current?.cancel();
      setSpeaking(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  function callNumber(row: QueueRow) {
    const key = queueRowKey(row);
    const now = new Date().toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' });
    // dot-1930: row dong tho bffObjectRows/snapshot khong lop trim
    // upstream, entry luot goi (brxm/ksmc/ysxm) giu dem quanh CHAR
    // lech queueRowKey/buildCallAnnouncement/formatTextValue da trim
    // (render qua formatTextValue chi che dem, entry van dem) ->
    // trim hai dau tai goc nhu anh em, blank/object/so nhu cu.
    const textOrNull = (v: unknown): string | null =>
      typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null;
    const entry: CalledEntry = {
      key,
      queno: typeof row.queno === 'number' && Number.isFinite(row.queno) ? row.queno : null,
      brxm: textOrNull(row.brxm),
      ksmc: textOrNull(row.ksmc),
      ysxm: textOrNull(row.ysxm),
      calledAt: now,
    };
    const text = buildCallAnnouncement(row);
    setCalled((prev) => ({ ...prev, [key]: now }));
    setCurrentCall({ row: { queno: entry.queno, brxm: entry.brxm, ksmc: entry.ksmc, ysxm: entry.ysxm }, entry, text });
    setRecentCalls((prev) => pushRecentCall(prev, entry, 5));
    chime();
    speakText(text);
  }

  /** Gọi lại ca đang hiển thị trên bảng lớn (đọc lại, dồn 1 dòng trong "Vừa gọi"). */
  function recallCurrent() {
    if (!currentCall) return;
    recallEntry(currentCall.entry);
  }

  /** Gọi lại một lượt trong danh sách "Vừa gọi" (ghép câu từ dữ liệu lượt đó). */
  function recallEntry(entry: CalledEntry) {
    const now = new Date().toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' });
    const next: CalledEntry = { ...entry, calledAt: now };
    const text = buildCallAnnouncement({
      queno: entry.queno,
      brxm: entry.brxm,
      ksmc: entry.ksmc,
    });
    setCalled((prev) => ({ ...prev, [entry.key]: now }));
    // dot-32: dựng lại row KÈM ysxm từ entry (entry giữ ysxm qua spread) để
    // bảng lớn vẫn hiện dòng "BS …" sau khi gọi lại từ "Vừa gọi".
    setCurrentCall({ row: { queno: entry.queno, brxm: entry.brxm, ksmc: entry.ksmc, ysxm: entry.ysxm ?? null }, entry: next, text });
    setRecentCalls((prev) => pushRecentCall(prev, next, 5));
    chime();
    speakText(text);
  }

  // Sắp xếp #56: SAU các lọc hiện có (keyword + khoa + bác sĩ), trước khi
  // nhóm theo khoa; comparator tương ứng truyền vào groupQueueByDept để
  // thứ tự trong khoa khớp thứ tự đã sắp.
  // Bác sĩ đang có ca chờ — tính từ danh sách đã tải (trước khi lọc bác sĩ).
  const doctors = rows ? distinctDoctors(rows) : [];
  // dot-1728: bác sĩ đã chọn hết ca sau auto-refresh/tra mới thì option
  // biến khỏi select (trình duyệt hiện "Tất cả bác sĩ") nhưng state cũ vẫn
  // lọc rỗng — lọc + hiển thị theo bác sĩ còn trong danh sách; bác sĩ có
  // ca lại thì lọc cũ tự áp lại, không mất lựa chọn vì 1 lần tải transient.
  const effectiveDoctor = doctors.includes(doctor) ? doctor : '';
  const visibleRows = rows
    ? sortQueueRows(
        filterQueueRowsByDoctor(
          filterQueueRowsByDept(filterQueueRows(rows, appliedKeyword), initialDept),
          effectiveDoctor,
        ),
        sort,
      )
    : [];
  const doctorCounts = new Map<string, number>();
  for (const r of rows ?? []) {
    if (typeof r !== 'object' || r === null) continue;
    const d = doctorLabel(r.ysxm);
    doctorCounts.set(d, (doctorCounts.get(d) ?? 0) + 1);
  }
  const groups = groupQueueByDept(
    visibleRows,
    sort === 'ghsj' ? compareQueueByGhsj : compareQueueByQueno,
  );
  const deptFilter = initialDept.trim();
  const deptFilterActive = deptFilter !== '';
  const doctorFilter = effectiveDoctor.trim();
  const doctorFilterActive = doctorFilter !== '';

  return (
    <div data-testid="queue-board" data-mode={tv ? 'tv' : undefined} className="mt-4">
      {/* Lọc theo khoa #34: banner rõ ràng + xóa lọc + về danh sách khoa. */}
      {deptFilterActive ? (
        <div
          data-testid="queue-dept-filter-banner"
          role="status"
          className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-teal-300 bg-teal-50 p-4"
        >
          <p className="text-sm font-semibold text-teal-900">
            Đang lọc theo khoa: {deptFilter} — {visibleRows.length} ca
          </p>
          <Link prefetch={false}
            href={kiosk ? '/kiosk/hang-doi' : '/hang-doi-kham'}
            className="inline-block min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
          >
            Xóa lọc
          </Link>
          {kiosk ? null : (
            <Link prefetch={false} href="/khoa-dang-kham" className="text-sm font-medium text-teal-700 hover:underline">
              ← Về danh sách khoa
            </Link>
          )}
        </div>
      ) : null}
      {/* Chế độ TV #43: ẨN form tìm kiếm — màn hình treo tường không gõ
          tên; chỉ còn dải trạng thái gọn (giờ cập nhật + tổng ca + làm mới).
          Chế độ kiosk: ẨN ô tìm nhanh theo tên — gõ tên người khác sẽ lộ
          danh sách BN chung trên màn hình công khai. Chỉ còn lọc ?khoa= (nếu có). */}
      {tv ? (
        <div
          data-testid="queue-tv-status"
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white p-4"
        >
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(keywordRef.current)}
            className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            Làm mới ngay
          </button>
          <p className="text-sm text-slate-600">
            {lastRefresh
              ? `Cập nhật lần cuối: ${lastRefresh.toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' })}`
              : 'Chưa cập nhật.'}
            {total !== null ? ` · Tổng ${total} ca chờ khám (dữ liệu thật từ Sett.API).` : ''}
            {` · Tự làm mới mỗi 60 giây.`}
          </p>
        </div>
      ) : (
      <form
        onSubmit={onSearch}
        role={kiosk ? undefined : 'search'}
        className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4"
      >
        {kiosk ? null : (
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Tìm nhanh theo tên / số khám bệnh / số bệnh án / mã vần
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Ví dụ: A Binh, AB (mã), 2410120860003…"
              aria-label="Tìm nhanh theo tên, số khám bệnh, số bệnh án hoặc mã vần"
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {kiosk ? null : (
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? 'Đang tải…' : 'Tìm'}
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(keywordRef.current)}
            className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            Làm mới ngay
          </button>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-5 w-5 accent-teal-700"
            />
            Tự làm mới mỗi 30 giây
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-800">
            Bác sĩ
            <select
              value={effectiveDoctor}
              onChange={(e) => setDoctor(e.target.value)}
              data-testid="queue-doctor-filter"
              aria-label="Lọc theo bác sĩ"
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Tất cả bác sĩ</option>
              {doctors.map((d) => (
                <option key={d} value={d}>
                  {d} ({doctorCounts.get(d) ?? 0} ca)
                </option>
              ))}
            </select>
          </label>
          {doctorFilterActive ? (
            <button
              type="button"
              onClick={() => setDoctor('')}
              className="min-h-[44px] rounded-md border border-teal-700 px-3 text-sm font-semibold text-teal-800"
            >
              Xóa lọc bác sĩ
            </button>
          ) : null}
          <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-800">
            Sắp xếp
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as QueueSortMode)}
              data-testid="queue-sort-select"
              aria-label="Sắp xếp bảng hàng đợi"
              className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="queno">Mặc định (theo số thứ tự)</option>
              <option value="ghsj">Chờ lâu nhất trước</option>
            </select>
          </label>
        </div>
        <p className="text-sm text-slate-600">
          Chỉ liệt kê bác sĩ đang có ca chờ trong danh sách này — chưa có danh bạ bác sĩ đầy đủ.
        </p>
        <p className="text-sm text-slate-600">
          Sắp xếp “Chờ lâu nhất trước” đưa ca đăng ký sớm nhất lên đầu — mẫu chỉ có 1 ca chờ nên
          thứ tự sắp xếp chỉ chứng minh được tầm thường trên mẫu (1 dòng thì mọi thứ tự đều như
          nhau); giá trị chỉ hiện ở bệnh viện thật có nhiều ca chờ.
        </p>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' })}`
            : 'Chưa cập nhật.'}
          {total !== null ? ` · Tổng ${total} ca chờ khám (dữ liệu thật từ Sett.API).` : ''}
        </p>
      </form>
      )}

      {/* Snapshot offline #30: mất mạng thì hiện dữ liệu đã tải gần nhất, KÈM RÕ GIỜ — không bao giờ hiện dữ liệu cũ mà không ghi giờ. */}
      {showingSnapshot && snapshotAt ? (
        <div
          data-testid="queue-offline-banner"
          role="status"
          className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4"
        >
          <p className="font-semibold text-amber-900">
            Bạn đang ngoại tuyến — hiển thị dữ liệu đã tải trước đó
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Dữ liệu lúc {formatSnapshotTimeVi(snapshotAt)}, chưa cập nhật — kiểm tra lại khi có mạng.
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Chỉ số thứ tự + tên + khoa đã hiện công khai trên bảng chờ mới được lưu — không lưu dữ liệu
            tra cứu cá nhân. Bấm “Làm mới ngay” để thử tải lại khi có mạng.
          </p>
        </div>
      ) : null}

      {/* Xuất CSV — tính năng #28: chỉ các dòng ĐANG HIỂN THỊ (đã lọc theo từ khóa).
          Chế độ kiosk / TV: ẨN — file CSV chứa tên BN đầy đủ, không xuất từ màn hình công khai. */}
      {kiosk || tv ? null : (
        <CsvExportButton
          csv={buildCsvDocument({
            source: 'Bảng hàng đợi khám ngoại trú (/hang-doi-kham)',
            sections: [queueRowsToSection(visibleRows)],
          })}
          fileName={csvFileName('hang-doi-kham')}
          hasData={visibleRows.length > 0}
          loading={loading}
          error={error !== null}
        />
      )}

      {/* Gọi số #23 — chế độ màn hình phòng chờ (pattern LineQ/BridgeERP).
          Chế độ kiosk: ẨN toàn bộ panel — gọi số là thao tác nhân viên. */}
      {kiosk ? null : (
      <section
        data-testid="call-number-panel"
        aria-label="Gọi số bằng giọng nói"
        className="mt-4 rounded-md border border-slate-200 bg-white p-4"
      >
        <h2 className="text-lg font-bold text-slate-900">Gọi số bằng giọng nói tiếng Việt</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!audioUnlocked ? (
            <button
              type="button"
              onClick={unlockAudio}
              className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white"
            >
              Bật âm thanh
            </button>
          ) : (
            <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-800">
              Đã bật âm thanh
            </span>
          )}
          <button
            type="button"
            onClick={toggleMute}
            aria-pressed={muted}
            className="min-h-[44px] rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-800"
          >
            {muted ? 'Bật tiếng' : 'Tắt tiếng'}
          </button>
          {currentCall ? (
            <button
              type="button"
              onClick={recallCurrent}
              className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800"
            >
              Gọi lại
            </button>
          ) : null}
          {speaking ? (
            <span role="status" className="text-sm font-semibold text-teal-800">
              Đang đọc…
            </span>
          ) : null}
        </div>
        <p role="status" className="mt-2 text-sm text-slate-600">
          {ttsSupported === false
            ? 'Trình duyệt này không hỗ trợ đọc to (không có Web Speech API) — chỉ hiện bảng gọi số.'
            : ttsNote ??
              (audioUnlocked
                ? 'Đã bật âm thanh — bấm “Gọi số” trên một ca đang chờ.'
                : 'Trình duyệt chặn tự phát tiếng — bấm “Bật âm thanh” một lần trước rồi mới gọi số.')}
        </p>

        {/* Bảng lớn hiện số được gọi — aria-live để screen reader đọc khi đổi số. */}
        <div
          data-testid="call-display"
          aria-live="polite"
          className={`mt-3 rounded-md border-2 p-4 text-center ${
            currentCall ? 'animate-pulse border-amber-500 bg-amber-50' : 'border-slate-200 bg-slate-50'
          }`}
        >
          {currentCall ? (
            <>
              <span aria-hidden="true" className="block text-4xl leading-none">
                <svg
                  className="mx-auto h-10 w-10 text-amber-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              </span>
              <span className="sr-only">Chuông chú ý — đang gọi số: </span>
              <p className="mt-2 text-sm font-semibold uppercase tracking-wide text-amber-800">
                Mời số
              </p>
              <p className="mt-1 text-7xl font-bold leading-none text-slate-900">
                {formatCountValue(currentCall.entry.queno)}
              </p>
              <p className="mt-3 break-words text-2xl font-bold text-slate-900">
                {formatTextValue(currentCall.entry.brxm)}
              </p>
              <p className="mt-1 break-words text-lg text-slate-700">
                {formatTextValue(currentCall.entry.ksmc) !== '—' ? `Vào phòng khám ${formatTextValue(currentCall.entry.ksmc)}` : ''}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Đã gọi lúc {currentCall.entry.calledAt}
                {formatTextValue(currentCall.row.ysxm) !== '—' ? ` · BS ${formatTextValue(currentCall.row.ysxm)}` : ''}
              </p>
            </>
          ) : (
            <p data-testid="now-calling-empty" className="py-6 text-base text-slate-500">
              Chưa gọi ca nào — bấm “Gọi số” trên một ca đang chờ bên dưới.
            </p>
          )}
        </div>

        <div className="mt-4">
          <h3 className="text-base font-bold text-slate-900">Vừa gọi</h3>
          {recentCalls.length === 0 ? (
            <p data-testid="recent-calls-empty" className="mt-1 text-sm text-slate-600">
              Chưa có lượt gọi nào trong phiên này.
            </p>
          ) : (
            <ul data-testid="recent-calls" className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
              {recentCalls.map((e) => (
                <li
                  key={e.key}
                  data-testid="recent-call"
                  className="flex min-w-0 flex-wrap items-center gap-2 px-3 py-2"
                >
                  <span className="w-10 shrink-0 text-center text-2xl font-bold text-teal-800">
                    {formatCountValue(e.queno)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold text-slate-900">
                      {formatTextValue(e.brxm)}
                    </span>
                    <span className="block break-words text-xs text-slate-600">
                      {formatTextValue(e.ksmc) !== '—' ? formatTextValue(e.ksmc) : ''} · Đã gọi {e.calledAt}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => recallEntry(e)}
                    className="min-h-[40px] shrink-0 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-800"
                  >
                    Gọi lại
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Giới hạn thật: trạng thái “đã gọi” CHỈ là trạng thái hiển thị trên màn hình này — không ghi
          vào cơ sở dữ liệu, tải lại trang là mất, không đồng bộ với màn hình chờ khác. Giọng đọc
          tiếng Việt phụ thuộc trình duyệt/máy (không có giọng vi-VN thì dùng giọng mặc định). Cần
          bấm “Bật âm thanh” một lần trước khi gọi số.
        </p>
      </section>
      )}

      {error ? (
        <div className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được bảng hàng đợi"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; nếu cơ sở dữ liệu Sett trống thì bảng rỗng là kết quả đúng."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading && rows === null ? (
        <p data-testid="queue-loading" role="status" className="mt-4 text-sm text-slate-600">
          Đang tải bảng hàng đợi…
        </p>
      ) : null}

      {!loading && rows !== null && visibleRows.length === 0 ? (
        <div data-testid="queue-empty" role="status" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-900">Không có ca chờ khám</p>
          <p className="mt-1 text-sm text-slate-600">
            {deptFilterActive
              ? `Không có ca chờ ở khoa ${deptFilter} lúc này — danh sách rỗng là kết quả đúng, không phải lỗi.`
              : doctorFilterActive
                ? `Không có ca chờ của ${doctorFilter} lúc này — danh sách rỗng là kết quả đúng, không phải lỗi.`
                : appliedKeyword
                  ? `Không có ca nào khớp từ khóa “${appliedKeyword}”.`
                  : 'Danh sách rỗng là kết quả đúng khi không có ca chờ khám — không phải lỗi.'}
          </p>
          {deptFilterActive ? (
            <p className="mt-3">
              <Link prefetch={false}
                href={kiosk ? '/kiosk/hang-doi' : '/hang-doi-kham'}
                className="inline-block min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
              >
                Xóa lọc
              </Link>
            </p>
          ) : null}
          {doctorFilterActive ? (
            <p className="mt-3">
              <button
                type="button"
                onClick={() => setDoctor('')}
                className="min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
              >
                Xóa lọc bác sĩ
              </button>
            </p>
          ) : null}
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div
          className={`mt-4 grid grid-cols-1 gap-4 ${
            tv ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {groups.map((g) => (
            <section
              key={g.dept}
              data-testid="queue-group"
              data-dept={g.dept}
              aria-label={`Hàng đợi ${g.dept}`}
              className="min-w-0 rounded-md border border-slate-200 bg-white"
            >
              <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 bg-teal-50 px-4 py-3">
                <h2
                  className={`min-w-0 break-words font-bold text-slate-900 ${
                    tv ? 'text-2xl' : 'text-lg'
                  }`}
                >
                  {deptLabel(g.dept)}
                </h2>
                <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                  {g.rows.length} ca chờ
                </span>
              </header>
              <ul className="divide-y divide-slate-100">
                {g.rows.map((r, i) => {
                  const key = queueRowKey(r);
                  const calledAt = called[key];
                  return (
                    <li
                      // dot-1839: React key kem index nhu DrugUsage dot-1832 —
                      // dong trung mzh/fallback giong het khong trung key;
                      // trang thai da goi van tra theo key nghiep vu o tren.
                      key={`${key}-${i}`}
                      data-testid="queue-row"
                      className={`flex min-w-0 items-start gap-3 ${
                        tv ? 'px-5 py-5' : 'px-4 py-3'
                      }`}
                    >
                      <span
                        className={`w-12 shrink-0 text-center font-bold leading-none text-teal-800 ${
                          tv ? 'text-7xl' : 'text-4xl'
                        }`}
                      >
                        <span className="sr-only">Số thứ tự: </span>
                        {formatCountValue(r.queno)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block break-words font-semibold text-slate-900 ${
                            tv ? 'text-2xl' : 'text-base'
                          }`}
                        >
                          {kiosk ? maskPatientName(r.brxm) : formatTextValue(r.brxm)}
                        </span>
                        <span className="mt-0.5 block break-words text-sm text-slate-600">
                          {formatTextValue(r.ysxm) !== '—' ? `BS ${formatTextValue(r.ysxm)}` : 'Chưa phân bác sĩ'} · {formatDateTimeVi(r.ghsj)}
                        </span>
                        <span className="mt-0.5 block break-words text-sm text-slate-600">
                          {formatTextValue(r.mzh) !== '—' ? `Số khám: ${formatTextValue(r.mzh)}` : ''}{' '}
                          {formatTextValue(r.mjzbzValue) !== '—' ? `· ${formatTextValue(r.mjzbzValue)}` : ''}
                          {formatTextValue(r.brxzmc) !== '—' ? ` · ${formatTextValue(r.brxzmc)}` : ''}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        {calledAt ? (
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                            Đã gọi {calledAt}
                          </span>
                        ) : null}
                        {kiosk ? (
                          <QueueTicketButton
                            ticket={{
                              queno: r.queno,
                              ksmc: r.ksmc,
                              ysxm: r.ysxm,
                              ghsj: r.ghsj,
                              code: r.mzh,
                            }}
                            testId="queue-ticket-button"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => callNumber(r)}
                            aria-label={`Gọi số ${formatCountValue(r.queno)} bệnh nhân ${formatTextValue(r.brxm) !== '—' ? formatTextValue(r.brxm) : ''}`}
                            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-800"
                          >
                            Gọi số
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {kiosk ? null : (
        <p className="mt-4 text-xs text-slate-500">
          Nút “Gọi số” chỉ hiển thị lượt gọi trên màn hình này, không ghi vào cơ sở dữ liệu — đổi trạng thái
          tiếp đón cần ghi đăng ký mới (chưa có điểm cuối API, chỉ bản gốc làm được).
        </p>
      )}
    </div>
  );
}
