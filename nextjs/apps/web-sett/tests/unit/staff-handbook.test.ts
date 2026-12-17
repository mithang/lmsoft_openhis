import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DEMO_EXAMPLE,
  HANDBOOK_INTERNAL_LINKS,
  HANDBOOK_PENDING_FIELDS,
  HANDBOOK_UPDATED,
  HANDBOOK_VERSION,
  PAGE_GUIDES,
  REGISTRATION_CHECKLIST,
  REGISTRATION_STEPS,
  STATUS_CODES,
  STATUS_CODES_UNSEEN,
  TWO_IDENTIFIER_RULES,
  handbookPendingField,
} from '@/lib/staff-handbook';

/**
 * Tính năng #29 (Sett dot-22) — sổ tay nhân viên, trang tĩnh.
 * Khóa chống bịa: bảng mã chỉ chứa các mã ĐÃ THẤY trong dữ liệu thật đã
 * probe (mjzbz 1, jiuzhenbz 1, zybz 3, brxzmc "Tu chi tra" + các giá trị thô
 * còn tiếng Trung); mã chưa gặp chỉ tồn tại dưới dạng "chưa có ví dụ";
 * nội dung riêng của bệnh viện (số leo thang, giờ làm việc, quy trình riêng)
 * chỉ tồn tại dưới dạng pending field, không có giá trị thật nào trong lib.
 * Link nội bộ phải trỏ tới route có thật trong apps/web-sett/src/app.
 */
describe('staff-handbook.ts — sổ tay nhân viên (tính năng #29)', () => {
  it('quy trình đăng ký khám đúng 7 bước khung chung ở quầy, không bịa bộ 7 bước thứ hai mâu thuẫn BHYT', () => {
    expect(REGISTRATION_STEPS).toHaveLength(7);
    expect(REGISTRATION_STEPS[0].title).toContain('Tiếp nhận');
    expect(REGISTRATION_STEPS[1].title).toContain('2 định danh');
    expect(REGISTRATION_STEPS[2].title).toContain('Tra cứu');
    expect(REGISTRATION_STEPS[3].title).toContain('Đăng ký khám');
    expect(REGISTRATION_STEPS[4].title).toContain('Thu phí khám');
    expect(REGISTRATION_STEPS[5].title).toContain('Phát số thứ tự');
    expect(REGISTRATION_STEPS[6].title).toContain('Hướng dẫn bệnh nhân');
    for (const s of REGISTRATION_STEPS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.detail.length).toBeGreaterThan(0);
    }
    // Checklist trước khi BN rời quầy: đủ các điểm kiểm tra chính.
    expect(REGISTRATION_CHECKLIST.length).toBeGreaterThanOrEqual(6);
    const joined = REGISTRATION_CHECKLIST.join(' ');
    expect(joined).toContain('2 định danh');
    expect(joined).toContain('số thứ tự');
    expect(joined).toContain('phí khám');
    expect(joined).toContain('giấy tờ');
  });

  it('bảng mã trạng thái khớp đúng giá trị thật đã thấy (mjzbz 1, jiuzhenbz 1, zybz 3, brxzmc "Tu chi tra")', () => {
    const byField = new Map(STATUS_CODES.map((r) => [r.field, r]));
    const mjzbz = byField.get('mjzbz (loại khám ngoại trú)');
    expect(mjzbz?.rawValue).toBe('1 — Khám thường');
    expect(mjzbz?.seen).toBe(true);
    expect(mjzbz?.untranslated).toBe(true);
    const jiuzhenbz = byField.get('jiuzhenbz (trạng thái chờ khám)');
    expect(jiuzhenbz?.rawValue).toBe('1 — Chờ khám');
    expect(jiuzhenbz?.seen).toBe(true);
    expect(jiuzhenbz?.untranslated).toBe(true);
    const brxzmc = byField.get('brxzmc (đối tượng thanh toán)');
    expect(brxzmc?.rawValue).toBe('Tu chi tra');
    expect(brxzmc?.seen).toBe(true);
    const zybz = byField.get('zybz (trạng thái nội trú)');
    expect(zybz?.rawValue).toBe('3');
    expect(zybz?.meaning).toContain('Đã xuất viện (mã 3)');
    // API gốc còn nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt.
    const rawChinese = STATUS_CODES.filter((r) => r.untranslated);
    expect(rawChinese.length).toBeGreaterThanOrEqual(5);
    for (const r of rawChinese) {
      expect(r.meaning).toContain('tiếng Việt');
    }
    expect(byField.get('statusValue (trạng thái đăng ký)')?.rawValue).toBe('Đăng ký bình thường');
    expect(byField.get('sexValue (giới tính)')?.rawValue).toBe('Nam');
    expect(byField.get('zjlxValue (loại giấy tờ)')?.rawValue).toBe('Căn cước công dân');
    expect(byField.get('maritalStatusValue (tình trạng hôn nhân)')?.rawValue).toBe('Chưa rõ');
    // Mọi mã đã thấy đều có ví dụ thật.
    for (const r of STATUS_CODES) {
      expect(r.seen).toBe(true);
      expect(r.example).not.toBeNull();
      expect(r.example!.length).toBeGreaterThan(0);
    }
  });

  it('mã chưa gặp chỉ ghi "chưa có ví dụ", không đoán nghĩa', () => {
    expect(STATUS_CODES_UNSEEN).toHaveLength(4);
    const fields = STATUS_CODES_UNSEEN.map((u) => u.field);
    expect(fields).toEqual(
      expect.arrayContaining([
        'jiuzhenbz khác "1"',
        'brxzmc khác "Tu chi tra"',
        'zybz khác "3"',
        'mjzbz khác "1"',
      ]),
    );
    for (const u of STATUS_CODES_UNSEEN) {
      expect(u.note.toLowerCase()).toContain('chưa có ví dụ');
    }
    expect(STATUS_CODES_UNSEEN[0].note).toContain('jiuzhenbz=2 và =0');
  });

  it('ví dụ thật đúng dữ liệu demo đã probe (mzh, kh, A Binh, queno 3, py AB, ghf 0 / zlf 15)', () => {
    expect(DEMO_EXAMPLE.mzh).toBe('2410120860003');
    expect(DEMO_EXAMPLE.kh).toBe('10000');
    expect(DEMO_EXAMPLE.patientName).toBe('A Binh');
    expect(DEMO_EXAMPLE.department).toBe('Khoa Noi');
    expect(DEMO_EXAMPLE.queueNo).toBe(3);
    expect(DEMO_EXAMPLE.registrationDate).toBe('2024-10-12');
    expect(DEMO_EXAMPLE.pinyinCode).toBe('AB');
    expect(DEMO_EXAMPLE.examFeeGhf).toBe(0);
    expect(DEMO_EXAMPLE.examFeeZlf).toBe(15);
  });

  it('quy tắc 2 định danh + khóa màn hình đầy đủ, không bịa quy định bệnh viện', () => {
    expect(TWO_IDENTIFIER_RULES.length).toBeGreaterThanOrEqual(4);
    const joined = TWO_IDENTIFIER_RULES.map((r) => `${r.title} ${r.detail}`).join(' ');
    expect(joined).toContain('2 định danh');
    expect(joined).toContain('Khóa màn hình');
    expect(joined).toContain('Đăng xuất');
  });

  it('6 pending field sổ tay, id duy nhất, đủ số leo thang + giờ làm việc + quy trình riêng', () => {
    expect(HANDBOOK_PENDING_FIELDS).toHaveLength(6);
    const ids = HANDBOOK_PENDING_FIELDS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        'so-leo-thang',
        'gio-lam-viec',
        'quy-trinh-rieng',
        'sdt-tung-khoa',
        'phan-loai-lam-sang',
        'xu-ly-su-co',
      ]),
    );
    for (const f of HANDBOOK_PENDING_FIELDS) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.needed.length).toBeGreaterThan(0);
    }
    expect(handbookPendingField('so-leo-thang')?.label).toContain('leo thang');
    expect(handbookPendingField('khong-co')).toBeUndefined();
  });

  it('KHÔNG bịa số điện thoại / giờ làm việc / quy trình bệnh viện trong nội dung', () => {
    const text = JSON.stringify({
      PAGE_GUIDES,
      REGISTRATION_CHECKLIST,
      REGISTRATION_STEPS,
      STATUS_CODES,
      STATUS_CODES_UNSEEN,
      TWO_IDENTIFIER_RULES,
      HANDBOOK_PENDING_FIELDS,
    });
    // SĐT VN: 0 + 9 chữ số (dính hoặc có dấu tách).
    expect(text).not.toMatch(/\b0\d[\s.-]?\d{3}[\s.-]?\d{4}\b/);
    // Giờ cụ thể HH:MM — không được xuất hiện (giờ làm việc là pending).
    expect(text).not.toMatch(/\b\d{1,2}:\d{2}\b/);
    // Không số hotline/tổng đài giả.
    expect(text).not.toMatch(/1900|1800/);
  });

  it('mọi link nội bộ trong sổ tay trỏ tới route có thật trong src/app', () => {
    const appDir = fileURLToPath(new URL('../../src/app', import.meta.url));
    const routes = new Set(readdirSync(appDir));
    const hrefs = [
      ...HANDBOOK_INTERNAL_LINKS,
      ...PAGE_GUIDES.map((g) => g.href),
    ];
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      const base = href.split('#')[0];
      // Route gốc '/' hoặc route con — phải có thư mục tương ứng trong src/app.
      if (base === '/') continue;
      const segment = base.replace(/^\//, '').split('/')[0];
      expect(routes.has(segment)).toBe(true);
      expect(existsSync(join(appDir, segment, 'page.tsx'))).toBe(true);
    }
    // Các trang được hướng dẫn cách dùng phải nằm trong danh sách link.
    expect(PAGE_GUIDES.map((g) => g.href)).toEqual(
      expect.arrayContaining(['/hang-doi-kham', '/tra-cuu-cach-dung-thuoc', '/sao-ke-vien-phi']),
    );
  });

  it('ghi ngày cập nhật + phiên bản sổ tay', () => {
    expect(HANDBOOK_UPDATED).toBe('12/12/2026');
    expect(HANDBOOK_VERSION).toBe('1.0');
  });
});
