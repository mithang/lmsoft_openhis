import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-456: sqzt của getRegistrationInfo nhận text djzt đã format như view gốc
 * OpRegister/Index.cshtml (formatter 1→Chờ đăng ký, 2→Đã đăng ký, 3→Hủy đăng ký;
 * registrationDetail gửi jqGridRowValue().djzt vào tham số sqzt).
 * OPRegisterDmnService.getRegistrationInfo chỉ rẽ nhánh đăng ký khi
 * sqzt === "4" || sqzt === "Đã đăng ký", còn lại là nhánh đã xếp lịch.
 * Vì vậy options phải là text gốc, không phải mã EnumSqzt/EnumSSdjzt 1/2/3.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-456 sqzt options đăng ký sau mổ', () => {
  it('sqzt là select text gốc, payload giữ nguyên', () => {
    const t = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    const lookup = t.slice(t.indexOf('getRegistrationInfo'), t.indexOf('Ghi đăng ký sau mổ'));
    expect(lookup).toContain("name:'sqzt',label:'Trạng thái đăng ký',type:'select'");
    expect(lookup).toContain("{value:'',label:'Vui lòng chọn'}");
    expect(lookup).toContain("{value:'Chờ đăng ký',label:'Chờ đăng ký'}");
    expect(lookup).toContain("{value:'Đã đăng ký',label:'Đã đăng ký'}");
    expect(lookup).toContain("{value:'Hủy đăng ký',label:'Hủy đăng ký'}");
    // Không dùng mã số cho sqzt (1/2/3 thuộc djzt filter, 4 không phải giá trị view gốc gửi)
    expect(lookup).not.toContain("{value:'1'");
    expect(lookup).not.toContain("{value:'2'");
    expect(lookup).not.toContain("{value:'3'");
    expect(lookup).not.toContain("{value:'4'");
    expect(t).toContain('sqzt: v.sqzt || null');
  });
});
