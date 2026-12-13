import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildCallAnnouncement,
  createSpeakingFallback,
  pickVietnameseVoice,
  pushRecentCall,
  speakAnnouncement,
  SPEAKING_FALLBACK_MS,
} from '@/lib/call-number';
import type { CalledEntry, SpeechSynthLike, UtteranceLike } from '@/lib/call-number';

/** Dòng thật đã probe live (Sett.API 7002, mzh 2410120860003, queno 3). */
const REAL_ROW = {
  mzh: '2410120860003',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  queno: 3,
};

function entry(key: string, queno: number | null = 3): CalledEntry {
  return { key, queno, brxm: 'A Binh', ksmc: 'Khoa Noi', calledAt: '10:00:00' };
}

function fakeSynth(voices: { lang: string; name: string }[] = []): SpeechSynthLike & {
  spoken: UtteranceLike[];
} {
  const spoken: UtteranceLike[] = [];
  return {
    spoken,
    getVoices: () => voices,
    speak: (u) => {
      spoken.push(u);
    },
    cancel: () => {},
  };
}

const createUtterance = (text: string): UtteranceLike => ({ text, lang: '', voice: null });

describe('call-number.ts — ghép câu gọi số tiếng Việt (#23)', () => {
  it('đủ field: "Mời số 3, bệnh nhân A Binh, vào phòng khám Khoa Noi"', () => {
    expect(buildCallAnnouncement(REAL_ROW)).toBe(
      'Mời số 3, bệnh nhân A Binh, vào phòng khám Khoa Noi',
    );
  });

  it('thiếu field thì bỏ phần đó, không bịa: thiếu tên/khoa, thiếu queno', () => {
    expect(buildCallAnnouncement({ queno: 3, ksmc: 'Khoa Noi' })).toBe(
      'Mời số 3, vào phòng khám Khoa Noi',
    );
    expect(buildCallAnnouncement({ brxm: 'A Binh', ksmc: 'Khoa Noi' })).toBe(
      'bệnh nhân A Binh, vào phòng khám Khoa Noi',
    );
    expect(buildCallAnnouncement({ brxm: 'A Binh' })).toBe('bệnh nhân A Binh');
  });

  it('không có field nào thì câu chung, không bịa tên/số', () => {
    expect(buildCallAnnouncement({})).toBe('Mời bệnh nhân vào phòng khám');
    expect(buildCallAnnouncement({ queno: null, brxm: '  ', ksmc: null })).toBe(
      'Mời bệnh nhân vào phòng khám',
    );
  });
});

describe('call-number.ts — chọn giọng vi-VN', () => {
  it('ưu tiên giọng vi-VN đầu tiên; "vi_VN"/"VI-vn" cũng khớp', () => {
    const voices = [
      { lang: 'en-US', name: 'Google US English' },
      { lang: 'vi_VN', name: 'Vietnamese' },
      { lang: 'vi-VN', name: 'Linh' },
    ];
    expect(pickVietnameseVoice(voices)).toEqual({ lang: 'vi_VN', name: 'Vietnamese' });
    expect(pickVietnameseVoice([{ lang: 'VI-vn', name: 'An' }])).toEqual({
      lang: 'VI-vn',
      name: 'An',
    });
  });

  it('không có giọng Việt -> null (dùng giọng mặc định), danh sách rỗng -> null', () => {
    expect(pickVietnameseVoice([{ lang: 'en-US', name: 'English' }])).toBeNull();
    expect(pickVietnameseVoice([])).toBeNull();
  });
});

describe('call-number.ts — danh sách "Vừa gọi" (tối đa 5, mới nhất lên đầu)', () => {
  it('thêm mới lên đầu, giữ tối đa 5 lượt, lượt cũ nhất rớt ra', () => {
    let list: CalledEntry[] = [];
    for (let i = 1; i <= 6; i++) list = pushRecentCall(list, entry(`k${i}`, i));
    expect(list).toHaveLength(5);
    expect(list.map((e) => e.key)).toEqual(['k6', 'k5', 'k4', 'k3', 'k2']);
  });

  it('gọi lại cùng ca thì dồn về 1 dòng mới nhất, không nhân đôi', () => {
    const list = pushRecentCall(
      pushRecentCall([entry('k1'), entry('k2')], entry('k1', 3)),
      entry('k1', 3),
    );
    expect(list.map((e) => e.key)).toEqual(['k1', 'k2']);
    expect(list).toHaveLength(2);
  });

  it('giới hạn max tùy chọn vẫn giữ mới nhất lên đầu', () => {
    const list = pushRecentCall(pushRecentCall([], entry('a')), entry('b'), 3);
    expect(list.map((e) => e.key)).toEqual(['b', 'a']);
  });
});

describe('call-number.ts — đọc to qua speechSynthesis (mock)', () => {
  const text = buildCallAnnouncement(REAL_ROW);

  it('đã bật âm thanh + không tắt tiếng: đọc, utterance lang vi-VN, gắn giọng vi-VN nếu có', () => {
    const synth = fakeSynth([{ lang: 'vi-VN', name: 'Linh' }]);
    const res = speakAnnouncement(synth, text, {
      audioUnlocked: true,
      muted: false,
      createUtterance,
    });
    expect(res.status).toBe('spoken');
    expect(synth.spoken).toHaveLength(1);
    expect(synth.spoken[0]?.text).toBe(text);
    expect(synth.spoken[0]?.lang).toBe('vi-VN');
    expect(synth.spoken[0]?.voice).toEqual({ lang: 'vi-VN', name: 'Linh' });
  });

  it('không có giọng vi-VN: vẫn đọc bằng giọng mặc định (voice null), không crash', () => {
    const synth = fakeSynth([{ lang: 'en-US', name: 'English' }]);
    const res = speakAnnouncement(synth, text, {
      audioUnlocked: true,
      muted: false,
      createUtterance,
    });
    expect(res.status).toBe('spoken');
    expect(synth.spoken[0]?.voice).toBeNull();
  });

  it('chưa bật âm thanh: KHÔNG đọc (locked), không gọi speak', () => {
    const synth = fakeSynth([{ lang: 'vi-VN', name: 'Linh' }]);
    const res = speakAnnouncement(synth, text, {
      audioUnlocked: false,
      muted: false,
      createUtterance,
    });
    expect(res).toEqual({ status: 'locked' });
    expect(synth.spoken).toHaveLength(0);
  });

  it('đang tắt tiếng: KHÔNG đọc (muted) dù đã bật âm thanh', () => {
    const synth = fakeSynth([{ lang: 'vi-VN', name: 'Linh' }]);
    const res = speakAnnouncement(synth, text, {
      audioUnlocked: true,
      muted: true,
      createUtterance,
    });
    expect(res).toEqual({ status: 'muted' });
    expect(synth.spoken).toHaveLength(0);
  });

  it('không có speechSynthesis (SSR): trả unsupported, không throw', () => {
    const res = speakAnnouncement(null, text, {
      audioUnlocked: true,
      muted: false,
      createUtterance,
    });
    expect(res).toEqual({ status: 'unsupported' });
    expect(() =>
      speakAnnouncement(undefined, text, { audioUnlocked: true, muted: false, createUtterance }),
    ).not.toThrow();
  });

  it('speak được gọi qua đúng hàm createUtterance (không tự new trong lib)', () => {
    const synth = fakeSynth([]);
    const factory = vi.fn((t: string): UtteranceLike => ({ text: t, lang: '', voice: null }));
    speakAnnouncement(synth, text, { audioUnlocked: true, muted: false, createUtterance: factory });
    expect(factory).toHaveBeenCalledTimes(1);
    expect(factory).toHaveBeenCalledWith(text);
  });
});

describe('call-number.ts — fallback tắt chỉ báo "Đang đọc…" sau 20s (dot-32)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('SPEAKING_FALLBACK_MS = 20_000', () => {
    expect(SPEAKING_FALLBACK_MS).toBe(20_000);
  });

  it('hẹn fallback: chưa tới 20s thì chưa chạy, tới 20s thì chạy đúng 1 lần', () => {
    const cb = vi.fn();
    const fb = createSpeakingFallback(cb);
    fb.arm();
    vi.advanceTimersByTime(19_999);
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(cb).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('hủy trước 20s (mô phỏng onend/onerror): callback KHÔNG chạy', () => {
    const cb = vi.fn();
    const fb = createSpeakingFallback(cb);
    fb.arm();
    vi.advanceTimersByTime(5_000);
    fb.cancel();
    vi.advanceTimersByTime(60_000);
    expect(cb).not.toHaveBeenCalled();
  });

  it('hẹn mới hủy hẹn cũ: arm lại sau 5s thì callback chỉ chạy ở mốc arm mới + 20s', () => {
    const cb = vi.fn();
    const fb = createSpeakingFallback(cb);
    fb.arm();
    vi.advanceTimersByTime(5_000);
    fb.arm(); // gọi số mới
    vi.advanceTimersByTime(19_999);
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('cancel nhiều lần vẫn an toàn; arm sau cancel hẹn lại bình thường', () => {
    const cb = vi.fn();
    const fb = createSpeakingFallback(cb);
    fb.cancel();
    fb.cancel();
    fb.arm();
    vi.advanceTimersByTime(20_000);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('timer inject được: dùng timer giả lập riêng + delay tùy chọn', () => {
    let saved: (() => void) | null = null;
    let cleared = false;
    const timer = {
      setTimeout: (fn: () => void) => {
        saved = fn;
        return 1 as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: () => {
        saved = null;
        cleared = true;
      },
    };
    const cb = vi.fn();
    const fb = createSpeakingFallback(cb, timer, 1_000);
    fb.arm();
    expect(saved).not.toBeNull();
    saved!();
    expect(cb).toHaveBeenCalledTimes(1);
    fb.arm();
    fb.cancel();
    expect(cleared).toBe(true);
    expect(saved).toBeNull();
  });
});

describe('call-number.ts — ysxm qua "Vừa gọi" / recall (dot-32)', () => {
  it('entry có ysxm giữ nguyên qua pushRecentCall, kể cả khi dồn dòng cùng ca', () => {
    const withDoctor: CalledEntry = {
      key: 'k1',
      queno: 3,
      brxm: 'A Binh',
      ksmc: 'Khoa Noi',
      ysxm: 'Nguyen Van A',
      calledAt: '10:00:00',
    };
    let list = pushRecentCall([], withDoctor);
    expect(list[0]?.ysxm).toBe('Nguyen Van A');
    // Gọi lại cùng ca: entry mới (spread từ entry cũ, như recallEntry) vẫn
    // giữ ysxm, dồn về 1 dòng mới nhất.
    const recalled: CalledEntry = { ...withDoctor, calledAt: '10:01:00' };
    list = pushRecentCall(list, recalled);
    expect(list).toHaveLength(1);
    expect(list[0]?.ysxm).toBe('Nguyen Van A');
    expect(list[0]?.calledAt).toBe('10:01:00');
  });

  it('entry không có ysxm vẫn hợp lệ (tương thích ngược): push + dồn không thêm field bịa', () => {
    const legacy = entry('k1'); // helper cũ không có ysxm
    const list = pushRecentCall(pushRecentCall([], legacy), {
      ...legacy,
      calledAt: '10:01:00',
    });
    expect(list).toHaveLength(1);
    expect(list[0]?.ysxm).toBeUndefined();
  });

  it('entry ysxm null (dữ liệu thật không phân bác sĩ) giữ null, không thành chuỗi rỗng', () => {
    const noDoctor: CalledEntry = {
      key: 'k1',
      queno: 3,
      brxm: 'A Binh',
      ksmc: 'Khoa Noi',
      ysxm: null,
      calledAt: '10:00:00',
    };
    const list = pushRecentCall([], noDoctor);
    expect(list[0]?.ysxm).toBeNull();
  });
});
