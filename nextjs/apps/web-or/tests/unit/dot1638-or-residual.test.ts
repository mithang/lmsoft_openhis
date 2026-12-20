import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { djztLabel, registrationListDjztLabel } from '@/lib/or-enum-labels';

/**
 * dot-1638 OR residual chắc chắn (stacked dot-1634 ca79dd6bb): grid
 * GetPagintionListForRegistration hiện sai hệ trạng thái so gốc .NET.
 * OPRegisterDmnService.GetPagintionList trả cả a.sqzt
 * (OR_Arrangement.sqzt in (2,4), EnumSSzt) lẫn b.sqzt as djzt
 * (OR_Registration.sqzt, EnumSSdjzt, left join nên chưa đăng ký thì
 * null; filter djzt='1' gồm cả b.sqzt null). View gốc
 * OpRegister/Index chỉ hiện cột djzt "Trạng thái đăng ký"
 * (formatter 1/2/3, else "Chờ đăng ký"), cột sqzt bị comment.
 * Grid Next.js cũ (bao-cao/phi-mo/ca-mo dang-ky-sau-mo) hiện
 * sqzt/ssztLabel: lọc djzt Hủy đăng ký vẫn thấy "Đã xếp lịch"
 * (arrangement quay về 2), lọc Chờ đăng ký thấy "Đã xếp lịch" thay
 * vì "Chờ đăng ký". Nay cột djzt + registrationListDjztLabel
 * (rỗng/null/toàn khoảng trắng = chưa đăng ký -> "Chờ đăng ký" như
 * gốc; mã lạ không rỗng giữ chưa xác minh). Chỉ hiển thị;
 * payload/filter/key không đổi. Không or-api.ts/Shell/backend/
 * allowlist mới. Kèm sửa drift test dot-1482: organizeName đã qua
 * text()/plainCellText từ dot-1551, assertion cũ còn kỳ vọng
 * `r.organizeName ?? '—'`.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1638 djzt grid đăng ký theo gốc .NET', () => {
  it('registrationListDjztLabel: rỗng là chờ đăng ký, mã thật giữ nhãn, mã lạ chưa xác minh', () => {
    expect(registrationListDjztLabel(null)).toBe('Chờ đăng ký');
    expect(registrationListDjztLabel(undefined)).toBe('Chờ đăng ký');
    expect(registrationListDjztLabel('')).toBe('Chờ đăng ký');
    expect(registrationListDjztLabel('   ')).toBe('Chờ đăng ký');
    expect(registrationListDjztLabel('1')).toBe('Chờ đăng ký');
    expect(registrationListDjztLabel(2)).toBe('Đã đăng ký');
    expect(registrationListDjztLabel('3')).toBe('Hủy đăng ký');
    expect(registrationListDjztLabel('4')).toContain('chưa xác minh');
    expect(registrationListDjztLabel('9')).toContain('chưa xác minh');
    // djztLabel thường không đổi: dòng đăng ký thật rỗng vẫn '—'.
    expect(djztLabel(null)).toBe('—');
    expect(djztLabel('')).toBe('—');
  });

  it('3 grid GetPagintionListForRegistration hiện cột djzt, không còn sqzt/sszt ở grid đăng ký', () => {
    // dot-1649: thêm formatEmpty kẻo guard ô rỗng dot-1424 chặn
    // nhánh djzt rỗng = Chờ đăng ký trước formatter.
    const col =
      "{key:'djzt',label:'Trạng thái đăng ký',format:registrationListDjztLabel,formatEmpty:true}";
    for (const f of [
      'src/app/bao-cao/Client.tsx',
      'src/app/phi-mo/Client.tsx',
      'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
    ]) {
      const src = read(f);
      expect(src, f).toContain('endpoint="/api/OpRegister/GetPagintionListForRegistration"');
      expect(src, f).toContain(col);
      expect(src, f).not.toContain(
        "{key:'ssxh',label:'Số đăng ký'},{key:'sqzt'",
      );
    }
    // bao-cao/dang-ky-sau-mo không còn ssztLabel; phi-mo giữ nhãn
    // sqzt cho grid lịch xếp GetGridList (dot-1649: arrangeListSsztLabel
    // + formatEmpty vì b.sqzt left join null = chờ xếp lịch).
    expect(read('src/app/bao-cao/Client.tsx')).not.toContain('ssztLabel');
    expect(read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx')).not.toContain('ssztLabel');
    const phi = read('src/app/phi-mo/Client.tsx');
    expect(phi).toContain("{key:'sqzt',label:'Trạng thái',format:arrangeListSsztLabel,formatEmpty:true}");
    expect(phi).toContain('endpoint="/api/OpArrangement/GetGridList"');
  });

  it('filter djzt giữ nguyên ở bao-cao/dang-ky-sau-mo (payload không đổi)', () => {
    for (const f of [
      'src/app/bao-cao/Client.tsx',
      'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
    ]) {
      const src = read(f);
      expect(src, f).toContain("name:'djzt',label:'Trạng thái đăng ký',type:'select'");
      expect(src, f).toContain("{value:'3',label:'Hủy đăng ký'}");
    }
  });

  it('drift dot-1482: organizeName qua text(), hết assertion ?? cũ', () => {
    const t = read('tests/unit/dot1482-or-raw-labels.test.ts');
    expect(t).toContain("expect(users).toContain('text(r.organizeName)');");
    expect(t).not.toContain('expect(users).toContain("r.organizeName ??');
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain('text(r.organizeName)');
  });
});
