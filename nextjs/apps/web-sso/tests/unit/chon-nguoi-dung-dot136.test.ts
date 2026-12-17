import { describe, expect, it } from 'vitest';
import {
  CHON_NGUOI_DUNG_LIMIT_NOTE,
  CHON_NGUOI_DUNG_TARGET_HREF,
  CHON_NGUOI_DUNG_TARGET_LABEL,
  CHON_NGUOI_DUNG_TARGET_SOURCE,
} from '@/lib/chon-nguoi-dung';

describe('dot-136 #149 — cầu nối /quan-tri/nguoi-dung/chon → danh sách người dùng thật', () => {
  it('link trỏ đúng trang đã wire thật (dot-63 GetSysUserPage), không endpoint mới', () => {
    expect(CHON_NGUOI_DUNG_TARGET_HREF).toBe('/quan-tri/nguoi-dung');
    expect(CHON_NGUOI_DUNG_TARGET_SOURCE).toContain('danh sách người dùng từ hệ thống gốc');
    expect(CHON_NGUOI_DUNG_TARGET_LABEL).toContain('người dùng');
  });

  it('giới hạn trung thực: cây tổ chức chưa tải được vì thiếu dữ liệu mẫu', () => {
    expect(CHON_NGUOI_DUNG_LIMIT_NOTE).toContain('chưa tải được');
    expect(CHON_NGUOI_DUNG_LIMIT_NOTE).toContain('thiếu dữ liệu mẫu');
  });

  it('không chứa token/secret trong hằng số trang', () => {
    const text = JSON.stringify({ CHON_NGUOI_DUNG_TARGET_HREF, CHON_NGUOI_DUNG_LIMIT_NOTE, CHON_NGUOI_DUNG_TARGET_SOURCE });
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
