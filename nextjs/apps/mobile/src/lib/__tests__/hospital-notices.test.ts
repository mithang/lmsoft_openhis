/**
 * Khóa nội dung tĩnh tab Thông báo #57 (bản mobile của #32):
 * đúng 2 tin mẫu, không số điện thoại / giờ thật / đầu số tổng đài trong
 * nội dung; badge mẫu đúng; latestNotices + pendingField + loadNotices +
 * shortSummary đúng. Quét DỮ LIỆU (không quét source file — comment trong
 * file có nhắc tên các mẫu cấm để giải thích, không phải nội dung hiển thị).
 */
import {
  HOSPITAL_NOTICES,
  NOTICES_LIMITS,
  NOTICES_PENDING_FIELDS,
  NOTICES_UPDATED,
  NOTICES_VERSION,
  SAMPLE_BADGE,
  latestNotices,
  loadNotices,
  pendingField,
  shortSummary,
} from '../hospital-notices';

/** Mọi chuỗi hiển thị được: tiêu đề, ngày, phân loại, nguồn, phạm vi, tóm tắt, nhãn hướng dẫn, field chờ, giới hạn. */
function allContentStrings(): string[] {
  const fromNotices = HOSPITAL_NOTICES.flatMap((n) => [
    n.id,
    n.title,
    n.dateLabel,
    n.category,
    n.source,
    n.scope,
    n.summary,
    n.guideLabel ?? '',
  ]);
  const fromPending = NOTICES_PENDING_FIELDS.flatMap((f) => [f.id, f.label, f.needed]);
  return [...fromNotices, ...fromPending, ...NOTICES_LIMITS, SAMPLE_BADGE, NOTICES_UPDATED, NOTICES_VERSION];
}

describe('hospital-notices (tab Thông báo #57)', () => {
  it('đúng 2 tin mẫu — không bịa tin thứ ba', () => {
    expect(HOSPITAL_NOTICES).toHaveLength(2);
    expect(HOSPITAL_NOTICES.map((n) => n.id)).toEqual(['lich-nghi-le', 'cong-tra-cuu-moi']);
    for (const notice of HOSPITAL_NOTICES) {
      expect(notice.title).toMatch(/thông báo mẫu/);
      expect(notice.dateLabel).toMatch(/Ngày đăng \(ví dụ\)/);
      expect(notice.source).toBe('Nội dung mẫu — chờ bệnh viện duyệt');
    }
  });

  it('không có tel: / giờ HH:MM / đầu số 1900-1800 trong nội dung hiển thị', () => {
    const content = allContentStrings().join('\n');
    expect(content).not.toContain('tel:');
    expect(content).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    expect(content).not.toMatch(/1900|1800/);
  });

  it('badge mẫu đúng — gắn trên mọi tin', () => {
    expect(SAMPLE_BADGE).toBe('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    expect(NOTICES_UPDATED).toBe('12/12/2026');
    expect(NOTICES_VERSION).toBe('1.0');
  });

  it('latestNotices(2) trả đúng 2 tin, mặc định cũng 2', () => {
    expect(latestNotices(2)).toHaveLength(2);
    expect(latestNotices()).toHaveLength(2);
    expect(latestNotices(1)).toHaveLength(1);
    expect(latestNotices(1)[0]?.id).toBe('lich-nghi-le');
  });

  it('pendingField tìm đúng field chờ bệnh viện điền, id lạ trả undefined', () => {
    const field = pendingField('gio-lam-viec');
    expect(field).toBeDefined();
    expect(field?.label).toBe('Giờ làm việc (giờ khám / giờ thăm bệnh)');
    expect(NOTICES_PENDING_FIELDS).toHaveLength(4);
    expect(pendingField('khong-co')).toBeUndefined();
  });

  it('giới hạn thật ghi rõ chưa có hệ thống quản trị tin và không gửi email/SMS', () => {
    expect(NOTICES_LIMITS).toHaveLength(5);
    expect(NOTICES_LIMITS.join('\n')).toMatch(/Chưa có hệ thống quản trị tin/);
    expect(NOTICES_LIMITS.join('\n')).toMatch(/email hay SMS/);
  });

  it('guideHref là route WEB (/huong-dan) — dữ liệu giữ nguyên, tab mobile không render thành link', () => {
    for (const notice of HOSPITAL_NOTICES) {
      expect(notice.guideHref).toBe('/huong-dan');
      expect(notice.guideLabel).not.toBe('');
    }
  });

  it('loadNotices: mặc định success 2 tin; [] → empty; null → error', () => {
    const ok = loadNotices();
    expect(ok.status).toBe('success');
    if (ok.status === 'success') {
      expect(ok.notices).toHaveLength(2);
    }
    expect(loadNotices([])).toEqual({ status: 'empty' });
    const err = loadNotices(null);
    expect(err.status).toBe('error');
    if (err.status === 'error') {
      expect(err.message).toMatch(/Không tải được/);
    }
    expect(loadNotices(undefined).status).toBe('success');
  });

  it('shortSummary: tin ngắn giữ nguyên, tin dài cắt ở ranh giới từ + "…"', () => {
    const [first, second] = HOSPITAL_NOTICES;
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (first === undefined || second === undefined) {
      throw new Error('thiếu tin mẫu');
    }
    const short = shortSummary(first);
    expect(short.endsWith('…')).toBe(true);
    expect(short.length).toBeLessThanOrEqual(121);
    expect(first.summary.startsWith(short.slice(0, 40))).toBe(true);
    // Tin thứ hai cũng dài hơn 120 ký tự nên cũng bị rút gọn.
    expect(shortSummary(second).endsWith('…')).toBe(true);
    // maxLength lớn hơn độ dài thì giữ nguyên toàn bộ.
    expect(shortSummary(first, 1000)).toBe(first.summary);
  });
});
