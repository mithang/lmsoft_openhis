import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripSensitive } from '@/lib/or-api';

/**
 * dot-1395 (chồng dot-1384, residual Pat dot-1365): điều tra toàn repo
 * sfqj/gdxmzxrq (zy_brxxk -> PatListVO):
 * - Entity/VO (CIS InpatientPatientInfoEntity, EMR ZybrjbxxEntity,
 *   MRMS/OR PatListVO, PDS InpatientBaseInfoDo): doc-comment chỉ lặp
 *   tên trường, kiểu bool?/DateTime?, không nghĩa/nhãn.
 * - Không colModel/form/cshtml/js/tsx nào nhắc 2 trường (trừ base64
 *   logo dc_main.js trùng chuỗi ngẫu nhiên) -> không nhãn gốc.
 * - Ghi: duy nhất ety.sfqj=null (EMR ZybrjbxxDmnService đồng bộ từ
 *   HisPatinfo); CIS EntryRegistration gán cả hai đều comment-out
 *   (gdxmzxrq còn gán nhầm patInfoRes.zyh), EMR //ety.gdxmzxrq=null;
 *   còn lại copy nguyên trạng (ZybrjbxxRepo, MedicalRecordController).
 * - Đọc: SQL select nguyên cột (OR/MRMS/EMR PatList) hoặc cast sfqj
 *   thành brzt (CIS/EMR) — alias trạng thái điều dưỡng EnumHlbrzt,
 *   không chứng minh nghĩa sfqj.
 * Kết luận: trường chết/không nơi ghi thật -> không khai cột, không
 * bịa nhãn; strip khỏi payload BFF (DEAD_FIELDS trong or-api) để
 * LookupPanel/payload không mang field vô nghĩa. Test này khóa cả
 * strip lẫn bằng chứng chết; nếu vendor xác nhận nghĩa + nơi ghi,
 * test nguồn dưới đây sẽ đỏ và phải mở lại quyết định.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1395 OR sfqj/gdxmzxrq trường chết: strip BFF, không hiện', () => {
  it('strip cả hai trường mọi case, lồng nhau/mảng, giữ cột nghiệp vụ kề', () => {
    const out = stripSensitive({
      rows: [
        {
          zyh: 'ZY1',
          xm: 'Bệnh nhân',
          zybz: 1,
          sfqj: true,
          gdxmzxrq: '2026-01-01T00:00:00',
          rqrq: '2026-01-02T00:00:00',
          cqrq: null,
          DeptCode: 'KS01',
          WardCode: 'BQ01',
        },
        { zyh: 'ZY2', SFQJ: false, Gdxmzxrq: null, ryfs: '21', cyfs: '1' },
      ],
      total: 2,
    });
    expect(out).toEqual({
      rows: [
        {
          zyh: 'ZY1',
          xm: 'Bệnh nhân',
          zybz: 1,
          rqrq: '2026-01-02T00:00:00',
          cqrq: null,
          DeptCode: 'KS01',
          WardCode: 'BQ01',
        },
        { zyh: 'ZY2', ryfs: '21', cyfs: '1' },
      ],
      total: 2,
    });
  });

  it('panel GetPatInfo không khai cột sfqj/gdxmzxrq', () => {
    const src = read('src/app/lich-mo/dang-ky/Client.tsx');
    const at = src.indexOf('endpoint="/api/OpApply/GetPatInfo"');
    expect(at).toBeGreaterThanOrEqual(0);
    const m = src.slice(at).match(/columns=\{\[([\s\S]*?)\]\}/);
    expect(m).toBeTruthy();
    const keys = [...m![1].matchAll(/\{key:'([^']+)',label:'([^']+)'\}/g)].map(
      (x) => x[1],
    );
    expect(keys).not.toContain('sfqj');
    expect(keys).not.toContain('gdxmzxrq');
  });

  it('bằng chứng chết: VO không nhãn, ghi duy nhất null/comment-out', () => {
    const vo = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/PatListVO.cs',
    );
    expect(vo).toContain('public bool? sfqj { get; set; }');
    expect(vo).toContain('public DateTime? gdxmzxrq { get; set; }');

    const entry = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/EntryRegistrationDmnService.cs',
    );
    // Mọi gán trong EntryRegistration đều comment-out (2 nhánh).
    const assigns = entry
      .split('\n')
      .filter((l) => /\.(sfqj|gdxmzxrq)\s*=/.test(l));
    expect(assigns.length).toBeGreaterThanOrEqual(4);
    for (const line of assigns) expect(line.trim()).toMatch(/^\/\//);

    const emr = readRepo(
      'Newtouch.HIS.EMR/Newtouch.EMR.Infrastructure/DomainServices/DocumentManage/ZybrjbxxDmnService.cs',
    );
    expect(emr).toContain('ety.sfqj = null;');
    expect(emr).toContain('//ety.gdxmzxrq = null;');
  });
});
