import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isCisSensitiveField,
  stripCisSensitive,
  stripServerConfigArgs,
} from '@/lib/cis-sensitive';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';
import { CIS_WRITE_ACTIONS, pickCisWriteArgs } from '@/lib/cis-write';

/**
 * dot-1465: audit FE web-cis sau dot-1421 (CIS.API AppConfig.Init +
 * Bind ghi đè HospitalCode<-OrganizeCodeSd, HospitalName<-HospitalName)
 * và dot-1458 (GetBashData/GetDrgData đọc 2 key qua AppConfig.Get).
 *
 * Kết luận audit:
 * - FE không đọc AppConfig/env tên-mã bệnh viện, không bịa giá trị:
 *   tên cơ sở hiển thị (menu/chon-co-so) lấy từ OrgList (Sys_Organize
 *   trong DB), nguồn khác hẳn cấu hình HospitalName của backend —
 *   gốc CIS Web chỉ hiện HospitalName ở header in phiếu nhiệt độ
 *   (InpatientVitalSignsController.TemperatureChartIndex ->
 *   _TemperatureChartForCQ), tính năng FE chưa có (sinh-hieu chỉ là
 *   workspace + form ghi) nên không hiển thị sai/thay thế.
 * - 3 method mang 2 key (GetPriorReviewData/GetBashData/GetDrgData)
 *   không nằm trong allowlist invoke/write của FE.
 * - Hai điểm chưa nhất quán được sửa ở vòng này:
 *   (1) BFF /api/cis/invoke forward nguyên args client (write đã pick
 *       allowlist từ dot-1406) — client gọi thẳng BFF gửi kèm
 *       HospitalCode/HospitalName/OrganizeCodeSd/conflinktoOR vẫn lọt
 *       xuống backend; backend Bind ghi đè nên không khai thác được,
 *       nhưng FE không được forward param cấu hình server.
 *   (2) Denylist response strip yljgdm (mã cơ sở cấu hình) từ
 *       dot-1336 nhưng thiếu cặp tên yljgmc và YBJBJG_BM/YBJBJG_MC
 *       (DRGDIPDTO, backend điền từ cùng 2 key dot-1458) — payload
 *       tương lai chứa các cột này sẽ hiện generic trong workspace.
 *       Không strip hospitalname/hospital_name: tên bệnh viện là nội
 *       dung hiển thị hợp lệ khi phiếu nhiệt độ được chuyển đổi.
 */
const srcRoot = join(process.cwd(), 'src');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const srcFiles = walk(srcRoot).filter((p) => /\.(ts|tsx)$/.test(p));
const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');

describe('dot-1465 FE không đọc/bịa AppConfig HospitalName/OrganizeCodeSd', () => {
  it('src không chứa tên key cấu hình bệnh viện dạng PascalCase', () => {
    const hits = srcFiles.filter((p) =>
      /HospitalName|OrganizeCodeSd|AppConfig/.test(readFileSync(p, 'utf8')),
    );
    expect(hits).toEqual([]);
  });

  it('env FE không khai biến tên/mã bệnh viện', () => {
    expect(read('lib/env.ts')).not.toMatch(/HOSPITAL|ORGANIZE_CODE/i);
  });

  it('tên cơ sở hiển thị lấy từ OrgList (DB), không từ cấu hình', () => {
    expect(read('app/api/menu/route.ts')).toContain('getOrgList');
    expect(read('app/chon-co-so/page.tsx')).toContain('getOrgList');
    expect(read('components/RealMenu.tsx')).toContain('organizeName');
  });

  it('3 method mang 2 key không nằm trong allowlist invoke/write', () => {
    const methods = [
      ...Object.values(CIS_WORKSPACES).map((w) => w.method),
      ...Object.values(CIS_WRITE_ACTIONS).flat().map((a) => a.method),
    ];
    for (const m of ['GetPriorReviewData', 'GetBashData', 'GetBaShData', 'GetDrgData']) {
      expect(methods).not.toContain(m);
    }
  });

  it('không field form/workspace nào là param cấu hình server', () => {
    const fields = [
      ...Object.values(CIS_WORKSPACES).flatMap((w) => w.fields.map((f) => f.name)),
      ...Object.values(CIS_WRITE_ACTIONS).flat().flatMap((a) => a.fields.map((f) => f.name)),
    ].map((f) => f.toLowerCase());
    for (const f of ['hospitalcode', 'hospitalname', 'organizecodesd', 'conflinktoor']) {
      expect(fields).not.toContain(f);
    }
  });
});

describe('dot-1465 BFF invoke không forward param cấu hình server', () => {
  it('stripServerConfigArgs bỏ 4 param mọi case, giữ args nghiệp vụ', () => {
    const out = stripServerConfigArgs({
      zyh: '01000',
      keyword: 'k',
      HospitalCode: 'TIEM',
      hospitalname: 'TIEM',
      OrganizeCodeSd: 'TIEM',
      conflinktoOR: 'true',
    });
    expect(out).toEqual({ zyh: '01000', keyword: 'k' });
  });

  it('không mutate args gốc', () => {
    const args = { zyh: '01000', HospitalName: 'TIEM' };
    stripServerConfigArgs(args);
    expect(args).toEqual({ zyh: '01000', HospitalName: 'TIEM' });
  });

  it('route invoke dùng stripServerConfigArgs trước khi gọi backend', () => {
    const route = read('app/api/cis/invoke/route.ts');
    expect(route).toContain('stripServerConfigArgs');
    expect(route.indexOf('stripServerConfigArgs')).toBeLessThan(route.indexOf('invokeCis('));
  });

  it('write pick allowlist vẫn chặn param cấu hình (dot-1406)', () => {
    const cfg = Object.values(CIS_WRITE_ACTIONS).flat()[0];
    const out = pickCisWriteArgs(cfg, { HospitalCode: 'TIEM', HospitalName: 'TIEM' });
    expect(out).toEqual({});
  });
});

describe('dot-1465 denylist response đủ cặp mã/tên cơ sở cấu hình', () => {
  it.each(['yljgdm', 'yljgmc', 'YBJBJG_BM', 'ybjbjg_mc'])('%s bị strip', (f) => {
    expect(isCisSensitiveField(f)).toBe(true);
  });

  it('strip đệ quy bỏ cặp YBJBJG/yljgmc, giữ cột nghiệp vụ + tên hiển thị', () => {
    const out = stripCisSensitive([
      {
        zyh: '01000',
        YLJGDM: 'BV01',
        YLJGMC: 'Bệnh viện A',
        YBJBJG_BM: 'BV01',
        YBJBJG_MC: 'Bệnh viện A',
        organizeName: 'Cơ sở từ DB',
      },
    ]);
    expect(out).toEqual([{ zyh: '01000', organizeName: 'Cơ sở từ DB' }]);
  });
});
