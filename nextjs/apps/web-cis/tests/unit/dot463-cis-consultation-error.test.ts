import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONSULTATION_STATUS_SCOPE,
  validateConsultationStatusArgs,
  verifyConsultationStatusResult,
} from '@/lib/cis-write';

// dot-463: Updatesqzt gốc void + no-op im lặng khi không thấy đơn, nhưng
// CisController vẫn trả {ok:true}; BFF phải đọc lại GetYczl mới báo thành công.
describe('dot-463 CIS consultation status error mapping', () => {
  it('kiểm Id/sqzt trước khi ghi, không đổi payload hợp lệ', () => {
    expect(validateConsultationStatusArgs({ Id: ' abc ', sqzt: 2 })).toEqual({ Id: 'abc', sqzt: 2 });
    expect(validateConsultationStatusArgs({ sqzt: 2 })).toHaveProperty('error');
    expect(validateConsultationStatusArgs({ Id: 'abc', sqzt: 0 })).toHaveProperty('error');
    expect(validateConsultationStatusArgs({ Id: 'abc', sqzt: 5 })).toHaveProperty('error');
    expect(validateConsultationStatusArgs({ Id: 'abc', sqzt: 2.5 })).toHaveProperty('error');
  });

  it('không thấy đơn hoặc sqzt không khớp thì là lỗi, không thành công giả', () => {
    expect(verifyConsultationStatusResult(2, null)).toContain('chưa được cập nhật');
    expect(verifyConsultationStatusResult(2, undefined)).toContain('chưa được cập nhật');
    expect(verifyConsultationStatusResult(2, { sqzt: 1 })).toContain('Chưa xác nhận được');
    expect(verifyConsultationStatusResult(2, {})).toContain('Chưa xác nhận được');
    expect(verifyConsultationStatusResult(2, { sqzt: 2 })).toBeNull();
  });

  it('BFF đọc lại GetYczl, không trả entity ra browser, ghi rõ phạm vi nội bộ', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/cis/write/route.ts'), 'utf8');
    expect(route).toContain("invokeCis('IClinicApplyRepo', 'GetYczl'");
    expect(route).toContain('verifyConsultationStatusResult(consultation.sqzt, readBack)');
    expect(route).toContain('CONSULTATION_STATUS_SCOPE');
    expect(route).not.toContain('data: readBack');
    expect(CONSULTATION_STATUS_SCOPE).toContain('chưa thông báo API phòng khám từ xa');
  });

  it('UI không báo thành công khi HTTP lỗi dù body ok:true', () => {
    const form = readFileSync(join(process.cwd(), 'src/components/CisWriteForm.tsx'), 'utf8');
    expect(form).toContain('if (!res.ok || json?.ok !== true)');
  });
});
