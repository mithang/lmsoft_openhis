import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1305 (theo scan W131): grid POST /api/OpRegister/GetPagintionListForRegistration
 * trả ArrangeRegVO, trong đó `Id` là OR_Arrangement.Id (mã lịch xếp) và không có
 * property `arrangeId`. Nhãn cũ "Mã đăng ký" cho `Id` sai ngữ nghĩa (keyValue sửa/hủy
 * là khóa chính đăng ký, không phải Id của grid), còn cột `key:'arrangeId'` luôn trống.
 * Sửa (dot-1305): đổi nhãn `Id` thành "Mã lịch", bỏ cột arrangeId.
 * dot-1327 thay trạng thái tạm này: backend thêm arrangeId/registrationId thật,
 * grid dùng hai cột đó (xem dot1327-or-register-id.test.ts).
 *
 * Các field input `arrangeId`/`keyValue` ở LookupPanel/ActionForm dưới grid là tham số
 * API thật (ListRequest.arrangeId, RegistrationListVO.arrangeId) — phải giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const segment = (t: string, from: string, to?: string) => {
  const start = t.indexOf(from);
  expect(start, `không thấy mốc "${from}"`).toBeGreaterThanOrEqual(0);
  const end = to ? t.indexOf(to, start) : t.length;
  expect(end, `không thấy mốc "${to}"`).toBeGreaterThan(start);
  return t.slice(start, end);
};

describe('dot-1305 nhãn Mã lịch của grid đăng ký sau mổ', () => {
  const t = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
  const grid = segment(t, 'Danh sách đăng ký', 'Chi tiết đăng ký theo lịch');

  it('grid có cột registrationId/arrangeId đúng nhãn (dot-1327), không còn cột Id', () => {
    expect(grid).toContain('endpoint="/api/OpRegister/GetPagintionListForRegistration"');
    expect(grid).toContain("{key:'registrationId',label:'Mã đăng ký'}");
    expect(grid).toContain("{key:'arrangeId',label:'Mã lịch'}");
    expect(grid).not.toContain("{key:'Id'");
    // Không thêm ApplyId trong dot tối thiểu này; giữ sửa Applyno của dot-1303.
    expect(grid).not.toContain("key:'ApplyId'");
    expect(grid).toContain("{key:'Applyno',label:'Số đơn'}");
  });

  it('form dưới grid vẫn giữ input arrangeId/keyValue', () => {
    const forms = segment(t, 'Chi tiết đăng ký theo lịch');
    expect(forms).toContain("{name:'arrangeId',label:'Mã lịch',required:true}");
    expect(forms).toContain("{name:'arrangeId',label:'Mã lịch đã xếp',required:true}");
    expect(forms).toContain("{name:'keyValue',label:'Mã đăng ký',required:true}");
    expect(forms).toContain('arrangeId: v.arrangeId');
  });
});
