import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUserInfoPayload } from '@/lib/baseapi';
import { sameDrgPatientIdentity } from '@/lib/drg-group';
import type { CenterPatient } from '@/lib/manage-api';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1727 GetUserInfo JSON hai lớp + envelope trạng thái', () => {
  it('chuỗi JSON mã hoá hai lớp rỗng ngữ nghĩa không phải danh tính', () => {
    // Cũ (sau dot-1713): tất cả các giá trị này đều true vì chỉ
    // parse chuỗi bắt đầu '['/'{', không xét '"..."'.
    for (const raw of [
      '"null"',
      '"false"',
      '"true"',
      '"0"',
      '"0.0"',
      '"[null]"',
      '"{\\"code\\":0,\\"msg\\":\\"ok\\"}"',
      '"\\"[null]\\""',
    ]) {
      expect(hasUserInfoPayload(raw), raw).toBe(false);
    }
  });

  it('object chỉ khóa trạng thái dạng khác không tự là danh tính', () => {
    // Cũ: status/state/errcode/... có nội dung nên true như
    // {code,msg} trước dot-1713.
    expect(hasUserInfoPayload({ status: 'ok' })).toBe(false);
    expect(hasUserInfoPayload({ status: 1, state: 'success' })).toBe(false);
    expect(hasUserInfoPayload({ errcode: 0, errmsg: 'ok' })).toBe(false);
    expect(
      hasUserInfoPayload({ errorCode: 0, errorMessage: 'ok' }),
    ).toBe(false);
    expect(hasUserInfoPayload({ isSuccess: 'true' })).toBe(false);
    expect(
      hasUserInfoPayload({ status: 1, data: null }),
    ).toBe(false);
  });

  it('payload user thật kèm trạng thái/hai lớp vẫn hiệu lực', () => {
    expect(hasUserInfoPayload('"000000"')).toBe(true);
    expect(hasUserInfoPayload('000000')).toBe(true);
    expect(hasUserInfoPayload({ zt: 1 })).toBe(true);
    expect(
      hasUserInfoPayload({ status: 1, userId: '000000' }),
    ).toBe(true);
    expect(
      hasUserInfoPayload({
        errcode: 0,
        errmsg: 'ok',
        data: { userId: '000000' },
      }),
    ).toBe(true);
    // Chuỗi có dấu ngoặc nhưng không phải JSON hợp lệ giữ là
    // chuỗi có nội dung như cũ.
    expect(hasUserInfoPayload('"Nguyen Van A')).toBe(true);
  });
});

describe('dot-1727 DRG trùng zyh Ryrq slash kèm giờ', () => {
  const base = {
    Age: '25',
    Sex: '1',
    DeptCode: 'KS01',
    Ryrq: '2024-10-16',
  } as CenterPatient;

  it('slash datetime cùng ngày dương lịch là cùng hồ sơ', () => {
    // Cũ: slash chỉ nhận date thuần nên các cặp này mơ hồ oan,
    // dù calcInHospitalDays đã đọc được.
    for (const ryrq of [
      '2024/10/16 08:30:00',
      '2024/10/16T08:30',
      '10/16/2024 08:30:00',
      '10/16/2024T08:30:00.000',
    ]) {
      expect(
        sameDrgPatientIdentity(base, { ...base, Ryrq: ryrq }),
        ryrq,
      ).toBe(true);
    }
  });

  it('khác ngày/giờ hỏng/ngày không tồn tại vẫn fail-closed', () => {
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024/10/17 08:30:00' }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024/10/16 25:99:00' }),
    ).toBe(false);
    expect(
      sameDrgPatientIdentity(
        { ...base, Ryrq: '2024/02/30' },
        { ...base, Ryrq: '2024/02/30 08:00:00' },
      ),
    ).toBe(false);
    // Hậu tố rác sau giờ không được chuẩn hoá.
    expect(
      sameDrgPatientIdentity(base, { ...base, Ryrq: '2024/10/16 08:30:00x' }),
    ).toBe(false);
  });
});

describe('dot-1727 trang chủ cảnh báo param khi danh sách lỗi tải', () => {
  it('chữ cảnh báo đổi theo filtered, không khẳng định danh sách dưới', () => {
    // Cũ (verify dot-1704 §3): cảnh báo q/page/yplx luôn nói
    // "danh sách dưới đây chưa lọc/đang hiển thị trang đầu" kể cả
    // khi filtered=null và dưới là ErrorState.
    const page = src('app/page.tsx');
    expect(page).toContain(
      'danh sách chưa tải được nên chưa áp dụng lọc theo loại.',
    );
    expect(page).toContain(
      'danh sách chưa tải được nên chưa áp dụng tìm kiếm/phân trang',
    );
    // Khi tải được, chữ cũ giữ nguyên.
    expect(page).toContain('danh sách dưới đây chưa lọc theo loại.');
    expect(page).toContain('danh sách dưới đây chưa lọc theo từ khóa');
    expect(page).toContain('đang hiển thị trang đầu');
  });
});
