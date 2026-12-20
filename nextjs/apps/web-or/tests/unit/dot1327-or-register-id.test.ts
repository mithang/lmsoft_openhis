import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1327 (scan idfield W192 §OR/§4.1): khóa sửa/xóa OpRegister là
 * OR_Registration.Id (keyValue -> _registrationRepo.FindEntity), khóa tạo/tra
 * là OR_Arrangement.Id (arrangeId). List GetPagintionList cũ chỉ select a.[Id]
 * (lịch) nên không chép được mã đăng ký. Fix: VO + SQL thêm
 * a.[Id] as arrangeId, b.[Id] as registrationId (giữ Id cũ cho consumer khác;
 * KHÔNG alias b.Id thành Id/arrangeId), FE cột registrationId "Mã đăng ký" +
 * arrangeId "Mã lịch".
 *
 * Kèm nhãn OpArrangement (§2.3/§4.2, chỉ FE): GetArrangeList select a.Id
 * (OR_ApplyInfo.Id = keyValue xếp/hủy) + ApplyId (=b.ApplyId, null khi chưa
 * xếp, trùng Id khi đã xếp). Nhãn cũ Id "Mã lịch"/ApplyId "Mã đơn" hoán đổi;
 * sửa Id -> "Mã đơn", bỏ cột ApplyId thừa. Không đổi SQL Id vì view gốc .NET
 * OpArrangement/Index dùng row.Id làm ApplyId. (dot-1330 bổ sung cột
 * arrangeId "Mã lịch" thật b.Id; test dưới cập nhật theo trạng thái mới.)
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const segment = (t: string, from: string, to?: string) => {
  const start = t.indexOf(from);
  expect(start, `không thấy mốc "${from}"`).toBeGreaterThanOrEqual(0);
  const end = to ? t.indexOf(to, start) : t.length;
  expect(end, `không thấy mốc "${to}"`).toBeGreaterThan(start);
  return t.slice(start, end);
};

describe('dot-1327 khóa OpRegister registrationId/arrangeId', () => {
  it('VO có arrangeId + registrationId, giữ Id/Applyno', () => {
    const vo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/ArrangeRegVO.cs');
    expect(vo).toContain('public string arrangeId { get; set; }');
    expect(vo).toContain('public string registrationId { get; set; }');
    expect(vo).toContain('public string Id { get; set; }');
    expect(vo).toContain('public string Applyno { get; set; }');
  });

  it('SQL alias đúng nguồn: a.Id=arrangeId, b.Id=registrationId', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPRegisterDmnService.cs');
    const list = segment(svc, 'public IList<ArrangeRegVO> GetPagintionList', 'public IList<RegistrationListVO> GetPatOpRegistList');
    expect(list).toContain('a.[Id] as arrangeId');
    expect(list).toContain('b.[Id] as registrationId');
    expect(list).toContain('from [OR_Arrangement] a left join [OR_Registration] b on a.id = b.ArrangeId');
    // Không alias sai nguồn: b.Id không được thành Id/arrangeId, a.Id không thành registrationId.
    expect(list).not.toMatch(/b\.\[Id\]\s+as\s+(Id|arrangeId)\b/);
    expect(list).not.toMatch(/a\.\[Id\]\s+as\s+registrationId\b/);
  });

  it('FE grid đăng ký: cột registrationId/arrangeId đúng nhãn, không còn cột Id', () => {
    const t = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    const grid = segment(t, 'Danh sách đăng ký', 'Chi tiết đăng ký theo lịch');
    expect(grid).toContain('endpoint="/api/OpRegister/GetPagintionListForRegistration"');
    expect(grid).toContain("{key:'registrationId',label:'Mã đăng ký'}");
    expect(grid).toContain("{key:'arrangeId',label:'Mã lịch'}");
    expect(grid).not.toContain("{key:'Id'");
    expect(grid).toContain("{key:'Applyno',label:'Số đơn'}");
    // Form sửa/hủy vẫn nhận keyValue=mã đăng ký, arrangeId=mã lịch.
    const forms = segment(t, 'Chi tiết đăng ký theo lịch');
    expect(forms).toContain("{name:'keyValue',label:'Mã đăng ký khi sửa (trống khi tạo mới)'}");
    expect(forms).toContain("{name:'keyValue',label:'Mã đăng ký',required:true}");
    expect(forms).toContain("{name:'arrangeId',label:'Mã lịch',required:true}");
    expect(forms).toContain('arrangeId: v.arrangeId');
  });

  it('FE sap-xep: Id nhãn Mã đơn (ApplyInfo.Id=keyValue), bỏ ApplyId, arrangeId Mã lịch thật (dot-1330)', () => {
    const t = read('src/app/sap-xep/Client.tsx');
    const grid = segment(t, 'Lịch sắp xếp', 'Xếp lịch cho đơn');
    expect(grid).toContain('endpoint="/api/OpArrangement/GetGridList"');
    expect(grid).toContain("{key:'Id',label:'Mã đơn'}");
    expect(grid).not.toContain("{key:'ApplyId'");
    expect(grid).toContain("{key:'arrangeId',label:'Mã lịch'}");
    expect(grid).toContain("{key:'Applyno',label:'Số đơn'}");
    const forms = segment(t, 'Xếp lịch cho đơn');
    expect(forms).toContain("{name:'keyValue',label:'Mã đơn',required:true}");
  });
});
