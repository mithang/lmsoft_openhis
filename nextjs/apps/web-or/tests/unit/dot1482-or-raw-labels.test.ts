import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  djztLabel,
  genderLabel,
  kffwLabel,
  mzzybzLabel,
  sqztLabel,
  ssjbLabel,
  ssztLabel,
  yesNoLabel,
  ztLabel,
} from '@/lib/or-enum-labels';

/**
 * dot-1482 OR raw-label sweep (mẫu MRQC dot-1415/SSO dot-1466): nhãn cột/
 * form/panel còn raw key/tiếng Anh/không dấu + GUID kỹ thuật + mã enum thô.
 * Chỉ đổi hiển thị; key/payload/BFF/allowlist giữ nguyên, không đụng
 * or-api.ts/Shell.tsx. Bằng chứng gốc .NET ghi ở lib/or-enum-labels.ts.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1482 nhãn enum OR theo gốc .NET', () => {
  it('sqzt đơn EnumSqzt / sqzt xếp EnumSSzt / sqzt đăng ký EnumSSdjzt không lẫn hệ', () => {
    expect(sqztLabel('1')).toBe('Chờ duyệt');
    expect(sqztLabel(2)).toBe('Đã duyệt');
    expect(sqztLabel('3')).toBe('Đã hủy đơn');
    expect(ssztLabel('1')).toBe('Chờ xếp lịch');
    expect(ssztLabel('2')).toBe('Đã xếp lịch');
    expect(ssztLabel('3')).toBe('Đã hủy bỏ');
    expect(ssztLabel('4')).toBe('Đã đăng ký');
    expect(djztLabel('1')).toBe('Chờ đăng ký');
    expect(djztLabel('3')).toBe('Hủy đăng ký');
    // Mã ngoài hệ (4 không thuộc EnumSqzt) giữ chưa xác minh, không mượn nhãn.
    expect(sqztLabel('4')).toContain('chưa xác minh');
    expect(ssztLabel('9')).toContain('chưa xác minh');
    expect(sqztLabel('')).toBe('—');
    expect(ssztLabel(null)).toBe('—');
  });

  it('ssjb/isgl-isjun/giới tính/mẫu phí theo formatter gốc', () => {
    expect(ssjbLabel('3')).toBe('Cấp III');
    expect(ssjbLabel('5')).toContain('chưa xác minh');
    expect(yesNoLabel('0')).toBe('Không');
    expect(yesNoLabel(1)).toBe('Có');
    expect(genderLabel('1')).toBe('Nam');
    expect(genderLabel(2)).toBe('Nữ');
    expect(genderLabel('9')).toBe('Không xác định');
    expect(mzzybzLabel('0')).toBe('Chung');
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('2')).toBe('Nội trú');
    expect(mzzybzLabel('9')).toContain('chưa xác minh');
    expect(ztLabel('1')).toBe('Hiệu lực');
    expect(ztLabel(true)).toBe('Hiệu lực');
    expect(ztLabel('0')).toBe('Không hiệu lực');
    expect(ztLabel(false)).toBe('Không hiệu lực');
    expect(kffwLabel('0')).toBe('Toàn viện');
    expect(kffwLabel('2')).toBe('Cá nhân');
  });

  it('cột sqzt/ssjb/xb/isgl/mẫu phí gắn đúng format theo nguồn endpoint', () => {
    // dot-1649: sqzt GetGridList left join null = chờ xếp lịch ->
    // arrangeListSsztLabel + formatEmpty (ssztLabel thường rỗng vẫn —).
    expect(read('src/app/sap-xep/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái',format:arrangeListSsztLabel,formatEmpty:true}",
    );
    expect(read('src/app/lich-mo/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái',format:sqztLabel}",
    );
    expect(read('src/app/lich-mo/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái',format:djztLabel}",
    );
    expect(read('src/app/lich-mo/chi-tiet/Client.tsx')).toContain('format:sqztLabel');
    expect(read('src/app/sap-xep/chi-tiet/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái phẫu thuật',format:arrangeListSsztLabel,formatEmpty:true}",
    );
    expect(read('src/app/ca-mo/Client.tsx')).toContain(
      "{key:'ssjb',label:'Cấp phẫu thuật',format:ssjbLabel}",
    );
    expect(read('src/app/ca-mo/Client.tsx')).toContain("{value:'3',label:'Cấp III'}");
    const mau = read('src/app/mau-phi/Client.tsx');
    expect(mau).toContain("label: 'Hiệu lực', format: ztLabel");
    expect(mau).toContain("label:'Hiệu lực',format:ztLabel");
    expect(mau).toContain("label: 'Danh sách hạng mục'");
    expect(mau).not.toContain('Sách hạng mục');
  });

  it('nhãn danh mục theo Form/Index gốc; Id giữ cột Mã bản ghi cho keyValue tay', () => {
    for (const rel of [
      'src/app/ca-mo/Client.tsx',
      'src/app/gay-me/page.tsx',
      'src/app/nhan-vien/page.tsx',
    ]) {
      expect(read(rel)).toContain("label:'Mã gợi nhớ'");
      expect(read(rel)).not.toContain('Mã tra nhanh');
    }
    expect(read('src/app/gay-me/page.tsx')).toContain("label:'Tên gây mê'");
    expect(read('src/app/phong-mo/page.tsx')).toContain("label:'Vị trí'");
    for (const rel of [
      'src/app/ca-mo/Client.tsx',
      'src/app/cap-bac/page.tsx',
      'src/app/gay-me/page.tsx',
      'src/app/phong-mo/page.tsx',
      'src/app/nhan-vien/page.tsx',
    ]) {
      expect(read(rel)).toContain("{key:'Id',label:'Mã bản ghi'}");
    }
    expect(read('src/app/lich-mo/Client.tsx')).toContain("{key:'Id',label:'Mã đơn'}");
    // Khóa nghiệp vụ cần nhập tay vẫn giữ (tiền lệ arrangeId dot-1305/1330).
    const reg = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(reg).toContain("{key:'registrationId',label:'Mã đăng ký'}");
    expect(reg).toContain("{key:'arrangeId',label:'Mã lịch'}");
  });

  it('không hiện GUID tổ chức/người dùng; panel kết nối không chữ API thô', () => {
    const org = read('src/app/chon-co-so/page.tsx');
    expect(org).not.toContain('Mã tổ chức:');
    expect(org).not.toContain('`OrgList`');
    expect(org).toContain('Tên cơ sở:');
    const users = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).not.toContain('shortOrgId');
    expect(users).not.toContain('title={r.organizeId');
    // dot-1638: drift dot-1551 — organizeName đã qua text()/plainCellText
    // (rỗng/toàn khoảng trắng -> '—'), không còn ?? chỉ chặn null.
    expect(users).toContain('text(r.organizeName)');
    const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).not.toContain('label="Mã tổ chức"');
    expect(detail).not.toContain('label="Mã người dùng"');
    expect(detail).not.toContain('label="Tổ chức cấp trên"');
    expect(detail).toContain('label="Tên tổ chức"');
    expect(detail).toContain('label="Mã nhân viên"');
    const home = read('src/app/page.tsx');
    expect(home).toContain("header: 'Nguồn dữ liệu'");
    expect(home).not.toContain('Điểm cuối API');
    expect(home).not.toContain('Dữ liệu thật qua API');
    expect(home).not.toContain('BaseAPI không trả dữ liệu');
  });
});
