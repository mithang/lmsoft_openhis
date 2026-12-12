import { describe, expect, it, vi } from 'vitest';
import {
  buildCallAnnouncement,
  pickVietnameseVoice,
  pushRecentCall,
  speakAnnouncement,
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
