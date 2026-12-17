import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp Sett', () => {
  it('mọi integration đều có kind hợp lệ + endpoint + cách mở khóa', () => {
    expect(BLOCKED_INTEGRATIONS.length).toBeGreaterThan(0);
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(['BLOCKED-JWT', 'BLOCKED-NO-API', 'HARD-BAN']).toContain(b.kind);
      expect(b.endpoint.length).toBeGreaterThan(0);
      expect(b.unlock.length).toBeGreaterThan(0);
    }
  });

  it('nhãn BLOCKED-JWT nêu rõ kiểm tra mã truy cập dịch vụ', () => {
    expect(blockKindLabel('BLOCKED-JWT')).toContain('Chưa kết nối được');
    expect(blockKindLabel('BLOCKED-JWT')).not.toContain('BLOCKED-JWT');
    expect(blockKindLabel('BLOCKED-JWT')).toContain('mã truy cập dịch vụ');
    expect(blockKindLabel('BLOCKED-NO-API')).not.toContain('BLOCKED-NO-API');
    expect(blockKindLabel('HARD-BAN')).toContain('Không hỗ trợ');
  });

  it('giải thích BLOCKED-JWT nói rõ BFF không tự tạo mã truy cập', () => {
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('không tự tạo mã truy cập');
    expect(blockKindExplainer('BLOCKED-NO-API')).toContain('không ghi/đọc trực tiếp cơ sở dữ liệu');
  });

  it('findBlocked tìm đúng integration Sett chính', () => {
    // dot-162: mô-đun viện phí đã dữ liệu/ghi thật qua parity — không còn chặn.
    expect(findBlocked('sett-charge')).toBeUndefined();
    expect(findBlocked('sett-inhos')).toBeUndefined();
    expect(findBlocked('sett-report')).toBeUndefined();
    // DRG/ví chỉ còn phần ghi stub của gốc; engine thanh toán chưa port.
    expect(findBlocked('sett-drg')?.endpoint.length).toBeGreaterThan(0);
    expect(findBlocked('sett-pay')?.endpoint.length).toBeGreaterThan(0);
    expect(findBlocked('sett-write')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('sett-write')?.name).toContain('bộ xử lý Sett');
    expect(findBlocked('sett-write')?.unlock.length).toBeGreaterThan(0);
    expect(findBlocked('sett-unique')?.kind).toBe('HARD-BAN');
    expect(findBlocked('sett-example')?.kind).toBe('HARD-BAN');
    expect(findBlocked('sett-samples')?.kind).toBe('HARD-BAN');
    expect(findBlocked('menu')?.kind).toBe('BLOCKED-JWT');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production', () => {
    // Không số KPI demo, không số khám / bệnh nhân / đơn thuốc giả ở bất kỳ integration nào.
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('8/12/2/6');
    expect(text).not.toContain('268');
  });
});
