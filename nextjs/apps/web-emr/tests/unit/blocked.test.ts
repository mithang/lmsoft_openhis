import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, blockKindExplainer, blockKindLabel, findBlocked } from '@/lib/blocked';

describe('blocked.ts — trạng thái chặn tích hợp EMR', () => {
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

  it('findBlocked tìm đúng integration EMR chính', () => {
    // dot-145: bệnh nhân/trang bìa/ghi chép/điều dưỡng đã nối EMR.API — gỡ khỏi blocked.
    expect(findBlocked('emr-patients')).toBeUndefined();
    expect(findBlocked('emr-homepage')).toBeUndefined();
    expect(findBlocked('emr-record')).toBeUndefined();
    expect(findBlocked('emr-nursing')).toBeUndefined();
    expect(findBlocked('emr-structure')).toBeUndefined();
    expect(findBlocked('emr-rules')).toBeUndefined();
    expect(findBlocked('emr-mgmt')).toBeUndefined();
    expect(findBlocked('emr-outpatient')).toBeUndefined();
    expect(findBlocked('emr-report')).toBeUndefined();
    // Còn chặn thật sau dot-145.
    // dot-160: phí/BHYT đã nối EMR.API GetPatientFeeDetail/GetPatientInsuranceFee.
    expect(findBlocked('emr-fee')).toBeUndefined();
    // dot-162: cấu hình/SysStaff/nhật ký/print-data/điểm QC đã nối thật.
    expect(findBlocked('emr-mrqc')).toBeUndefined();
    expect(findBlocked('emr-config')).toBeUndefined();
    expect(findBlocked('emr-log')).toBeUndefined();
    expect(findBlocked('emr-staff')).toBeUndefined();
    expect(findBlocked('emr-orders')).toBeUndefined();
    expect(findBlocked('emr-template')?.kind).toBe('HARD-BAN');
    expect(findBlocked('emr-dcsoft')?.kind).toBe('HARD-BAN');
    expect(findBlocked('emr-default')?.kind).toBe('HARD-BAN');
    expect(findBlocked('emr-tocs')?.kind).toBe('HARD-BAN');
    // dot-2013: menu/orgs/departments/users/user-info đã prune (BFF nối thật).
    for (const id of ['menu', 'orgs', 'departments', 'users', 'user-info']) {
      expect(findBlocked(id), id).toBeUndefined();
    }
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['emr-template', 'emr-dcsoft', 'emr-default', 'emr-tocs']);
    expect(findBlocked('khong-co')).toBeUndefined();
  });

  it('không có integration nào bịa dữ liệu production (không chứa số KPI demo)', () => {
    // Home/Default .NET là biểu đồ random của vendor — chỉ được nhắc tới trong
    // mục HARD-BAN để giải thích vì sao KHÔNG copy, và không được xuất hiện
    // như số liệu thật ở bất kỳ integration nào khác.
    const nonBan = BLOCKED_INTEGRATIONS.filter((b) => b.id !== 'emr-default');
    const nonBanText = JSON.stringify(nonBan);
    expect(nonBanText).not.toContain('268');
    expect(nonBanText).not.toContain('8/12/2/6');
  });

  it('template + DCSoft đều HARD-BAN, không phải BLOCKED-NO-API', () => {
    // 8 template items là HARD-BAN (LOOP-1000) — không được xếp vào nhóm
    // “chờ mở khóa bằng endpoint”, vì không có endpoint nào mở được DCWriter.
    for (const id of ['emr-template', 'emr-dcsoft']) {
      const b = findBlocked(id);
      expect(b?.kind).toBe('HARD-BAN');
      expect(b?.unlock).toContain('Không mở được');
    }
  });
});
