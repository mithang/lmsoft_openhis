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
    // dot-2002 prune: menu/orgs/users/user-info đã nối JWT dịch vụ — không còn chặn tĩnh.
    for (const id of ['menu', 'orgs', 'users', 'user-info']) {
      expect(findBlocked(id)).toBeUndefined();
    }
    expect(BLOCKED_INTEGRATIONS.some((x) => x.kind === 'BLOCKED-JWT')).toBe(false);
    // sett-register trước đây thiếu trong catalog dù UI tra cứu id này.
    expect(findBlocked('sett-register')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('sett-register')?.unlock).toContain('quyết mở khóa ghi');
    // unlock bed/reminder không còn mượn câu JWT sai ngữ cảnh.
    expect(findBlocked('bed-occupancy-pct')?.unlock).toContain('API đọc tổng số giường');
    expect(findBlocked('bed-occupancy-pct')?.unlock).not.toContain('mã truy cập dịch vụ');
    expect(findBlocked('sett-reminder')?.unlock).toContain('dịch vụ gửi tin');
    expect(findBlocked('sett-reminder')?.unlock).not.toContain('mã truy cập dịch vụ');
    // dot-2142: chuỗi hiển thị cho user không còn thuật ngữ 'endpoint'
    // (BlockedPanel render endpoint dưới nhãn 'Nguồn dữ liệu gốc:').
    expect(findBlocked('sett-reminder')?.endpoint).toContain('Không có API gửi tin nhắc hẹn');
    for (const b of BLOCKED_INTEGRATIONS) {
      expect(`${b.name} ${b.endpoint} ${b.unlock}`).not.toMatch(/\bendpoint\b/i);
    }
    // sett-write/sett-booking giữ nguyên chặn ghi.
    expect(findBlocked('sett-booking')?.kind).toBe('BLOCKED-NO-API');
    expect(findBlocked('sett-booking')?.unlock).toContain('ghi vẫn chặn');
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production', () => {
    // Không số KPI demo, không số khám / bệnh nhân / đơn thuốc giả ở bất kỳ integration nào.
    const text = JSON.stringify(BLOCKED_INTEGRATIONS);
    expect(text).not.toContain('8/12/2/6');
    expect(text).not.toContain('268');
  });
});
