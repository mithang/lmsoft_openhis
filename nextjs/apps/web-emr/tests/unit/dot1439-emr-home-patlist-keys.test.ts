import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cellText, sexLabel } from '@/lib/emr-record';

/**
 * dot-1439 — remainder dot-1312: home EMR đọc key sai xb/nl/bazt (không tồn
 * tại trên PatListVO) + bqmc bị SqlSugar bỏ vì VO thiếu property dù SQL
 * GetPatList đã select d.bqmc (join V_S_xt_bq theo WardCode=bqcode).
 * Căn cứ gốc: ZybrjbxxEntity sex/birth/RecordStu; Patientzbq/ycq/my DTO
 * sex + int age (công thức FLOOR(DATEDIFF(DY,birth,GETDATE())/365.25));
 * serializer EMR.API JsonConvert.SerializeObject mặc định = exact-case
 * (sex/age/bqmc/RecordStu). Fallback cũ ksmc (tên khoa) / blzt (trạng thái
 * ký văn bản, enum khác RecordStu) sai nghĩa nên bỏ hẳn.
 * Không đụng patient-scope bqcode (D1–D5 chờ user).
 */
const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');

/** Đọc file repo: working tree nếu có (full checkout), else git show (sparse). */
function readRepo(rel: string): string {
  const p = join(repoRoot, rel);
  if (existsSync(p)) return readFileSync(p, 'utf8');
  return execFileSync('git', ['-C', repoRoot, 'show', `HEAD:${rel}`], { encoding: 'utf8' });
}

const VO = 'Newtouch.HIS.EMR/Newtouch.EMR.Infrastructure/Domain/ValueObjects/DocumentManage/PatListVO.cs';
const SVC = 'Newtouch.HIS.EMR/Newtouch.EMR.Infrastructure/DomainServices/DocumentManage/ZybrjbxxDmnService.cs';

describe('dot-1439 — home PatList key thật + VO/SQL bqmc/age', () => {
  it('home đọc exact-case sex/age/bqmc/RecordStu, không xb/nl/bazt/ksmc/blzt', () => {
    const page = readFileSync(join(appRoot, 'src/app/page.tsx'), 'utf8');
    const home = page.slice(page.indexOf('data-testid="home-patients"'), page.indexOf('Tổng số:'));
    expect(home).toContain("key: 'sex'");
    expect(home).toContain('sexLabel(r.sex');
    expect(home).toContain("cellText(r.age, 'age')");
    expect(home).toContain("cellText(r.bqmc, 'bqmc')");
    expect(home).toContain("cellText(r.RecordStu, 'RecordStu')");
    for (const bad of ['r.xb', 'r.nl', 'r.bazt', 'r.Bazt', 'r.ksmc', 'r.blzt', "'xb'", "'nl'", "'bazt'"]) {
      expect(home).not.toContain(bad);
    }
  });

  it('nhãn sex/RecordStu theo gốc, age/bqmc nguyên văn, thiếu -> —', () => {
    expect(sexLabel('1')).toBe('Nam');
    expect(sexLabel('2')).toBe('Nữ');
    expect(sexLabel(null) || '—').toBe('—');
    expect(cellText(0, 'RecordStu')).toBe('0 — Chưa nộp');
    expect(cellText('3', 'RecordStu')).toBe('3 — Đã nhận');
    expect(cellText(42, 'age')).toBe('42');
    expect(cellText(null, 'age')).toBe('—');
    expect(cellText('Khu A', 'bqmc')).toBe('Khu A');
    expect(cellText(null, 'bqmc')).toBe('—');
  });

  it('PatListVO có bqmc + age exact-case (serializer Newtonsoft mặc định)', () => {
    const vo = readRepo(VO);
    expect(vo).toContain('public string bqmc { get; set; }');
    expect(vo).toContain('public int? age { get; set; }');
    expect(vo).not.toContain('public string Bqmc');
    expect(vo).not.toContain('public int? Age');
  });

  it('SQL GetPatList cả 2 nhánh select d.bqmc (join V_S_xt_bq) + age từ a.birth', () => {
    const svc = readRepo(SVC);
    const getPatList = svc.slice(svc.indexOf('public IList<PatListVO> GetPatList'), svc.indexOf('public IList<PatListVO> GetMyPatList'));
    expect(getPatList.match(/d\.bqmc/g)).toHaveLength(2);
    expect(getPatList.match(/V_S_xt_bq\s+d with\(nolock\) on a\.organizeid=d\.organizeid and a\.wardcode=d\.bqcode/g)).toHaveLength(2);
    expect(getPatList.match(/DATEDIFF\(DY, a\.birth, GETDATE\(\)\) \/ 365\.25/g)).toHaveLength(2);
    expect(getPatList.match(/\) age,/g)).toHaveLength(2);
    // Scope bqcode giữ nguyên (D1–D5 chờ user, không tự quyết):
    expect(getPatList).toContain('b.bqCode=a.WardCode');
    expect(getPatList).toContain('d.bqcode=@bq');
  });
});
