import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parityErrorMessage } from '@/lib/mrms-api';

/**
 * dot-466 lock: record receive/return (updateRecordStu blzt 3/2) error
 * mapping — sub_msg nghiệp vụ không bị mất/thay bằng message chung;
 * sub_msg rỗng thì giữ sub_code; lỗi lồng {state:'error'} trong data
 * không được hiện thành thành công. (Chưa chạy trong vòng này — cổng
 * tài nguyên đóng, controller chạy queued.)
 */
describe('dot-466 MRMS parity error mapping', () => {
  it('giữ nguyên sub_msg nghiệp vụ của updateRecordStu', () => {
    expect(
      parityErrorMessage({ code: 40004, sub_code: '', sub_msg: 'Không tìm thấy thông tin bệnh nhân.' }),
    ).toBe('Không tìm thấy thông tin bệnh nhân.');
    expect(
      parityErrorMessage({ code: 40004, sub_code: null, sub_msg: 'Trạng thái bệnh án không hợp lệ.' }),
    ).toBe('Trạng thái bệnh án không hợp lệ.');
  });

  it('sub_msg trống/null thì giữ sub_code thay vì chỉ còn mã số', () => {
    expect(parityErrorMessage({ code: 40004, sub_code: 'TIMESTAMP_IS_REQUIRED', sub_msg: null })).toBe(
      'API gốc lỗi TIMESTAMP_IS_REQUIRED (mã 40004)',
    );
    expect(parityErrorMessage({ code: 40004, sub_code: 'RECORDID_IS_REQUIRED', sub_msg: '   ' })).toBe(
      'API gốc lỗi RECORDID_IS_REQUIRED (mã 40004)',
    );
  });

  it('msg dự phòng khi không có sub_msg; không gì cả thì mã/không rõ', () => {
    expect(parityErrorMessage({ code: 20000, sub_msg: null, msg: 'Lỗi hệ thống' })).toBe('Lỗi hệ thống');
    expect(parityErrorMessage({ code: 20000 })).toBe('API gốc lỗi mã 20000');
    expect(parityErrorMessage({})).toBe('API gốc lỗi mã không rõ');
    expect(parityErrorMessage({}, 'Không lấy được mã truy cập API gốc')).toBe(
      'Không lấy được mã truy cập API gốc',
    );
  });

  it('UI parity ném lỗi lồng state=error thay vì báo thành công', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/MrmsParity.tsx'), 'utf8');
    expect(src).toContain("d.state === 'error'");
    expect(src.indexOf("d.state === 'error'")).toBeLessThan(src.indexOf('return json.data;'));
  });
});
