import { describe, expect, it } from 'vitest';
import {
  LIEN_KET_PHI_LIMIT_NOTE,
  LIEN_KET_PHI_TARGET_HREF,
  LIEN_KET_PHI_TARGET_LABEL,
  LIEN_KET_PHI_TARGET_SOURCE,
} from '@/lib/lien-ket-phi';

describe('dot-136 #149 — cầu nối /danh-muc/lien-ket-phi → danh mục phí thật', () => {
  it('link trỏ đúng /danh-muc/phi đã wire thật (dot-118 GetChargeItemPage)', () => {
    expect(LIEN_KET_PHI_TARGET_HREF).toBe('/danh-muc/phi');
    expect(LIEN_KET_PHI_TARGET_SOURCE).toContain('danh mục phí từ hệ thống gốc');
    expect(LIEN_KET_PHI_TARGET_LABEL).toContain('phí');
  });

  it('giới hạn trung thực: chưa phải bảng liên kết MrFeeRel', () => {
    expect(LIEN_KET_PHI_LIMIT_NOTE).toContain('chưa kết nối được');
    expect(LIEN_KET_PHI_LIMIT_NOTE).toContain('chưa phải bảng liên kết MrFeeRel');
  });

  it('không chứa token/secret trong hằng số trang', () => {
    const text = JSON.stringify({ LIEN_KET_PHI_TARGET_HREF, LIEN_KET_PHI_LIMIT_NOTE, LIEN_KET_PHI_TARGET_SOURCE });
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
