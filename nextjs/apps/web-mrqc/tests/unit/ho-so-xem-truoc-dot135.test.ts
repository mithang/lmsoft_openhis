import { describe, expect, it } from 'vitest';
import {
  XEM_TRUOC_DEFAULT_ZYH,
  XEM_TRUOC_FULL_PREVIEW_UNLOCK,
  XEM_TRUOC_LIMIT_NOTE,
  XEM_TRUOC_TREE_BFF,
  XEM_TRUOC_TREE_ENDPOINT,
  XEM_TRUOC_TREE_HREF,
} from '@/lib/ho-so-xem-truoc';

describe('dot-135 #148 — cầu nối /ho-so/xem-truoc → cây bệnh án thật', () => {
  it('link + BFF trỏ đúng trang/route đã wire thật (dot-60), không endpoint mới', () => {
    expect(XEM_TRUOC_TREE_HREF).toBe('/cay-benh-an');
    expect(XEM_TRUOC_TREE_BFF).toBe('/api/qc/cay-benh-an');
    expect(XEM_TRUOC_TREE_ENDPOINT).toContain('MedicalCenterBlwsTree');
    expect(XEM_TRUOC_DEFAULT_ZYH).toBe('01000');
  });

  it('giới hạn trung thực: cây văn bản, chưa phải xem-trước toàn văn', () => {
    expect(XEM_TRUOC_LIMIT_NOTE).toContain('cây văn bản bệnh án thật');
    expect(XEM_TRUOC_LIMIT_NOTE).toContain('chưa phải xem-trước toàn văn');
    expect(XEM_TRUOC_FULL_PREVIEW_UNLOCK).toContain('chưa có endpoint đọc');
  });

  it('không chứa token/secret trong hằng số trang', () => {
    const text = JSON.stringify({
      XEM_TRUOC_TREE_HREF,
      XEM_TRUOC_TREE_BFF,
      XEM_TRUOC_TREE_ENDPOINT,
      XEM_TRUOC_LIMIT_NOTE,
      XEM_TRUOC_FULL_PREVIEW_UNLOCK,
    });
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
