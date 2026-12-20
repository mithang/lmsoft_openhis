import { describe, expect, it } from 'vitest';
import { PHI_MO_LIMIT_NOTE, PHI_MO_TARGET_HREF, PHI_MO_TARGET_LABEL, PHI_MO_TARGET_SOURCE } from '@/lib/phi-mo';

describe('dot-136 #149 — cầu nối /phi-mo → mẫu phí thật', () => {
  it('link trỏ đúng /mau-phi đã wire thật (dot-133 GetChargeItemPage), không link stub /bao-cao', () => {
    expect(PHI_MO_TARGET_HREF).toBe('/mau-phi');
    expect(PHI_MO_TARGET_HREF).not.toBe('/bao-cao');
    expect(PHI_MO_TARGET_SOURCE).toContain('Danh mục phí (hệ thống gốc, chỉ đọc)');
    expect(PHI_MO_TARGET_LABEL).toContain('phí');
  });

  it('giới hạn trung thực: chưa phải báo cáo phí theo ca mổ', () => {
    expect(PHI_MO_LIMIT_NOTE).toContain('Report Server chưa mở');
    expect(PHI_MO_LIMIT_NOTE).toContain('chưa phải báo cáo phí theo ca mổ');
  });

  it('không chứa token/secret trong hằng số trang', () => {
    const text = JSON.stringify({ PHI_MO_TARGET_HREF, PHI_MO_LIMIT_NOTE, PHI_MO_TARGET_SOURCE });
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
