import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyInfoSqztLabel, djztLabel, sqztLabel } from '@/lib/or-enum-labels';

/**
 * dot-1657 OR residual chắc chắn (stacked dot-1649 8d4f54758): cột
 * chết/sai ngữ nghĩa do payload gốc, chứng minh từ .NET:
 * - GetApplyInfoByKey: controller gốc (OR Web + OR.API) đổi
 *   entity.sqzt = ((EnumSqzt)int.Parse(sqzt)).GetDescription() rồi mới
 *   gán ApplyVO.sqzt -> payload là text Chờ duyệt/Đã duyệt/Đã hủy đơn,
 *   cột sap-xep/chi-tiet cũ qua sqztLabel (map mã) hiện
 *   "Mã Chờ duyệt (chưa xác minh ý nghĩa)".
 * - ORPatList (GetPatOpRegistList): SQL select [sqzt] + lọc djzt theo
 *   OR_Registration.sqzt nhưng RegistrationListVO thiếu property sqzt
 *   nên payload không có sqzt, cột Trạng thái luôn '—'; xm không có
 *   trong SQL lẫn bảng OR_Registration (entity không có xm) nên cột
 *   Họ tên luôn '—'. Nay VO thêm sqzt (repo ghi hardcode sqzt 2/3,
 *   không đọc client), FE thay xm bằng applyno Số đơn có thật.
 * - GetFormJson (GetOpApplybyApplyNo): DTO bqmc/bedcode/zdmc không
 *   cùng tên entity bq/ch/zd, MapperTo same-name bỏ qua -> 3 trường
 *   luôn null, dòng Khu bệnh/Số giường/Chẩn đoán chi tiết đơn không
 *   bao giờ hiện. Backend điền bqmc=ety.bq (MÃ WardCode, writer
 *   ety.bq=pat.WardCode) + bedcode=ety.ch + zdmc=ety.zd
 *   (ety.zd=pat.zdmc); FE join tên khu qua Getbqlist allowlist sẵn có.
 * Chỉ hiển thị + transport trường đã có trong DB/SQL; payload ghi/
 * filter/key không đổi. Không or-api.ts/Shell/allowlist mới, không
 * probe GetNewFieldUniqueValueDB.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';

describe('dot-1657 sqzt GetApplyInfoByKey là text Description, không phải mã', () => {
  it('applyInfoSqztLabel: text giữ nguyên, mã map nhãn, lạ chưa xác minh, rỗng —', () => {
    expect(applyInfoSqztLabel('Chờ duyệt')).toBe('Chờ duyệt');
    expect(applyInfoSqztLabel('Đã duyệt')).toBe('Đã duyệt');
    expect(applyInfoSqztLabel('Đã hủy đơn')).toBe('Đã hủy đơn');
    expect(applyInfoSqztLabel('  Chờ duyệt  ')).toBe('Chờ duyệt');
    // Phòng backend thôi đổi text: mã 1/2/3 vẫn ra nhãn đúng.
    expect(applyInfoSqztLabel('1')).toBe('Chờ duyệt');
    expect(applyInfoSqztLabel(2)).toBe('Đã duyệt');
    expect(applyInfoSqztLabel('3')).toBe('Đã hủy đơn');
    // Mã lạ: GetDescription trả chính số đó -> chưa xác minh.
    expect(applyInfoSqztLabel('4')).toContain('chưa xác minh');
    expect(applyInfoSqztLabel('')).toBe('—');
    expect(applyInfoSqztLabel(null)).toBe('—');
    expect(applyInfoSqztLabel('   ')).toBe('—');
    // sqztLabel mã thường không đổi cho GetGridListOP/GetFormJson.
    expect(sqztLabel('1')).toBe('Chờ duyệt');
    expect(sqztLabel('Chờ duyệt')).toContain('chưa xác minh');
  });

  it('provenance: controller gốc đổi sqzt sang Description, FE gắn đúng bề mặt', () => {
    for (const rel of [
      'Newtouch.HIS.OR/Newtouch.OR.API/Controllers/OpArrangementController.cs',
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Controllers/OpArrangementController.cs',
    ]) {
      expect(readRepo(rel), rel).toContain(
        'entity.sqzt = ((EnumSqzt)int.Parse(entity.sqzt)).GetDescription();',
      );
    }
    const chiTiet = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(chiTiet).toContain('endpoint="/api/OpArrangement/GetApplyInfoByKey"');
    expect(chiTiet).toContain("{key:'sqzt',label:'Trạng thái đơn',format:applyInfoSqztLabel}");
    expect(chiTiet).not.toContain("{key:'sqzt',label:'Trạng thái đơn',format:sqztLabel}");
    // Bề mặt mã giữ sqztLabel: grid đơn + chi tiết đơn GetFormJson.
    expect(read('src/app/lich-mo/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái',format:sqztLabel}",
    );
    expect(read('src/app/lich-mo/chi-tiet/Client.tsx')).toContain(
      "{key:'sqzt',label:'Trạng thái đơn',format:sqztLabel}",
    );
  });
});

describe('dot-1657 ORPatList cột xm/sqzt chết', () => {
  it('VO có sqzt, SQL select sqzt không xm, repo ghi hardcode sqzt', () => {
    const vo = readRepo(`${INFRA}/ValueObjects/RegistrationListVO.cs`);
    expect(vo).toContain('public string sqzt { get; set; }');
    const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    const at = svc.indexOf('GetPatOpRegistList');
    const sql = svc.slice(at, at + 700);
    expect(sql).toContain('[sqzt]');
    expect(sql).not.toContain('[xm]');
    expect(svc).toContain('and sqzt=@sqzt');
    const entity = readRepo(`${INFRA}/Entity/ORRegistrationEntity.cs`);
    expect(entity).toContain('public string sqzt { get; set; }');
    expect(entity).not.toContain('public string xm { get; set; }');
    // Thêm property VO không mở đường client ghi trạng thái.
    const repo = readRepo(`${INFRA}/ORRegistrationRepo.cs`);
    expect(repo).toContain('dbEntity.sqzt = "2";');
    expect(repo).toContain('regEntity.sqzt = "2";');
    expect(repo).not.toContain('entity.sqzt');
  });

  it('FE thay xm chết bằng applyno, giữ sqzt djztLabel + filter djzt', () => {
    const lich = read('src/app/lich-mo/Client.tsx');
    expect(lich).toContain('endpoint="/api/ORPatient/ORPatList"');
    expect(lich).toContain(
      "columns={[{key:'applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'sqzt',label:'Trạng thái',format:djztLabel}]}",
    );
    expect(djztLabel('2')).toBe('Đã đăng ký');
    expect(djztLabel('3')).toBe('Hủy đăng ký');
  });
});

describe('dot-1657 GetFormJson bqmc/bedcode/zdmc luôn null', () => {
  it('backend điền từ entity bq/ch/zd, writer gốc chứng minh semantics', () => {
    const svc = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    expect(svc).toContain('applyInfo.bqmc = ety.bq;');
    expect(svc).toContain('applyInfo.bedcode = ety.ch;');
    expect(svc).toContain('applyInfo.zdmc = ety.zd;');
    expect(svc).toContain('ety.bq = pat.WardCode;');
    expect(svc).toContain('ety.zd = pat.zdmc;');
    // MapperTo chỉ copy same-name nên 3 trường DTO khác tên bị bỏ.
    expect(readRepo(`${INFRA}/MapperExtensions.cs`)).toContain(
      'copies same-name properties',
    );
  });

  it('FE join tên khu từ mã bqmc qua Getbqlist, bedcode/zdmc nguyên văn', () => {
    const t = read('src/app/lich-mo/chi-tiet/Client.tsx');
    expect(t).toContain('endpoint="/api/OpApply/GetFormJson"');
    expect(t).toContain("useCatalogOptions('/api/Common/Getbqlist', parseBqList)");
    expect(t).toContain("{key:'bqmc',label:'Khu bệnh',format:(v)=>catalogNameLabel(v,bqOptions)}");
    expect(t).toContain("{key:'bedcode',label:'Số giường'}");
    expect(t).toContain("{key:'zdmc',label:'Chẩn đoán'}");
    // Allowlist sẵn có, không mở endpoint mới.
    expect(read('src/lib/or-parity-allowlist.ts')).toContain(
      "{ path: '/api/Common/Getbqlist' }",
    );
  });
});
