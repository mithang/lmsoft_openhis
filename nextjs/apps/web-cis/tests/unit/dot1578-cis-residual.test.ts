import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cleanSearchFilters,
  displayText,
  firstNonBlank,
  resolveSafeNextPath,
} from '@/lib/text-normalize';
import { sessionOrgCode } from '@/lib/session-org';
import { svcOrganizeId } from '@/lib/baseapi';
import {
  cleanOperatorIdentity,
  operatorAccount,
  userTokenCacheKey,
} from '@/lib/operator-identity';
import { normalizeSessionOperator } from '@/lib/session';
import { normalizeOperator, resolveAdoptTarget } from '@/lib/sso-adopt';
import { orgStatusLabel } from '@/lib/menu';
import {
  buildPatientBanner,
  inpatientDetailUrl,
  treatmentDetailUrl,
  treatmentRowKey,
} from '@/lib/patient-360';
import type { InpatientBaseInfo, TreatmentInfo } from '@/lib/cis-api';
import { sortOutpReg } from '@/lib/outp-reg';
import type { OutpReg } from '@/lib/manage-api';
import { joinFormulationUsage } from '@/lib/drug-usage-dict';
import { adviceTime } from '@/components/DoctorAdviceSearch';
import { cellValue } from '@/components/LisPacsBrowser';
import { userDetailHref, userRowKey } from '@/app/nguoi-dung/UsersClient';

/**
 * dot-1578 residual chắc chắn (stacked dot-1563): trim/rỗng còn sót
 * sau dot-1535/1548/1563 ở org/identity phiên, filter tìm kiếm,
 * banner/link 360 và ô hiển thị.
 * 1) Org phiên: 17 route BFF còn `topOrganizeId ?? DEMO` — top trắng
 *    gửi nguyên văn, top đệm gửi đệm, top thiếu bỏ qua organizeId
 *    thật rơi về demo; svc/menu/token cùng họ `??`.
 * 2) Identity invoke/write + session/SSO normalize: mã trắng qua
 *    kiểm tra thiếu, đệm lan tới Shell/menu/token/upstream.
 * 3) Filter Encounter/Patient/CisWorkspace + route encounter/
 *    patients: `v !== ''` giữ filter trắng, mã đệm gửi nguyên văn;
 *    mzh trắng chọn nhầm nhánh SelectTreatmentEntitie.
 * 4) Banner/link 360: field nội trú trắng chặn fallback lượt khám,
 *    link chi tiết mang param trắng/đệm, khóa dòng trắng trùng.
 * 5) Ô hiển thị cell/text/cellValue + OutpReg/Rounding/WardBed/
 *    DrugUsage/trang chủ: trắng hiện ô trắng thay '—'; adviceTime
 *    đệm giữ .000; sortOutpReg ghrq đệm xếp cuối; join tên trắng
 *    ra đoạn ', ,'; account trắng link chết /nguoi-dung/%20%20.
 * 6) Login: username đệm gửi CheckPwd nguyên văn, next đẩy nguyên
 *    văn (URL tuyệt đối/trắng thành đích redirect).
 * KcApply wrong-portal giữ blocked không chạm, Shell không chạm,
 * payload/endpoint không đổi ngoài trim mã/filter đã có.
 * Simulation tĩnh logic cũ khác 36/42 case, 6 case chuẩn không đổi.
 */

describe('dot-1578 text-normalize dùng chung', () => {
  it('firstNonBlank/displayText/cleanSearchFilters: trắng = thiếu, 0 vẫn giữ', () => {
    expect(firstNonBlank('  ', ' ORG ', 'TOP')).toBe('ORG');
    expect(firstNonBlank(null, undefined, '')).toBe('');
    expect(displayText('   ')).toBe('—');
    expect(displayText(' Khoa Noi ')).toBe('Khoa Noi');
    expect(displayText(0)).toBe('0');
    expect(displayText(false)).toBe('Không');
    expect(cleanSearchFilters({ mzh: ' 01000 ', xm: '   ', sylx: '0' })).toEqual({
      mzh: '01000',
      sylx: '0',
    });
  });

  it('resolveSafeNextPath: path đệm nhận, tuyệt đối//evil/backslash/trắng về /', () => {
    expect(resolveSafeNextPath(' /dang-ky-kham ')).toBe('/dang-ky-kham');
    expect(resolveSafeNextPath('https://evil.example/')).toBe('/');
    expect(resolveSafeNextPath('//evil.example/')).toBe('/');
    expect(resolveSafeNextPath('/\\evil')).toBe('/');
    expect(resolveSafeNextPath('   ')).toBe('/');
    expect(resolveAdoptTarget(' /workspace ')).toBe('/workspace');
  });
});

describe('dot-1578 org/identity phiên — trắng lùi fallback, đệm trim', () => {
  it('sessionOrgCode/svcOrganizeId: top trắng lùi organize, thiếu cả hai mới demo', () => {
    expect(sessionOrgCode({ topOrganizeId: '  ', organizeId: ' ORG ' })).toBe('ORG');
    expect(sessionOrgCode({ topOrganizeId: ' TOP ', organizeId: 'ORG' })).toBe('TOP');
    expect(sessionOrgCode({})).toBe('');
    expect(svcOrganizeId({ topOrganizeId: ' ', organizeId: ' ORG ' })).toBe('ORG');
    expect(svcOrganizeId({})).toContain('-');
    expect(svcOrganizeId(null)).toBe(svcOrganizeId({}));
  });

  it('cleanOperatorIdentity giữ organize-trước-top, trắng thành undefined', () => {
    expect(
      cleanOperatorIdentity({
        userCode: ' 000000 ',
        userId: '  ',
        userName: ' Quan tri ',
        rygh: '',
        departmentCode: ' KS01 ',
        organizeId: ' ',
        topOrganizeId: ' TOP ',
      }),
    ).toEqual({
      account: '000000',
      userId: undefined,
      userName: 'Quan tri',
      rygh: undefined,
      departmentCode: 'KS01',
      organizeId: 'TOP',
    });
    expect(operatorAccount({ userCode: ' ', userName: ' svc ' })).toBe('svc');
    expect(userTokenCacheKey({ userId: ' ', userCode: ' 000000 ' }, ' ORG ')).toBe(
      '000000@ORG',
    );
  });

  it('normalizeSessionOperator/normalizeOperator: field đệm trim, trắng null, mảng mã sạch', () => {
    const op = normalizeSessionOperator({
      userId: ' id-1 ',
      userCode: '   ',
      topOrganizeId: ' ORG ',
      roleIdList: [' role-1 ', '  ', 'role-2'],
      isAdministrator: true,
    });
    expect(op.userId).toBe('id-1');
    expect(op.userCode).toBeNull();
    expect(op.topOrganizeId).toBe('ORG');
    expect(op.roleIdList).toEqual(['role-1', 'role-2']);
    const sso = normalizeOperator({
      UserId: '  ',
      UserCode: ' 000000 ',
      TopOrganizeId: ' ORG ',
      RoleIdList: [' role-1 ', ''],
    });
    expect(sso?.userId).toBeNull();
    expect(sso?.userCode).toBe('000000');
    expect(sso?.roleIdList).toEqual(['role-1']);
  });

  it('orgStatusLabel: tên trắng lùi mã cắt ngắn đã trim, trống cả hai —', () => {
    expect(orgStatusLabel('  ', ' 6d5752a7-234a ')).toBe('6d5752a7…');
    expect(orgStatusLabel(' Co so that ', '6d5752a7')).toBe('Co so that');
    expect(orgStatusLabel(' ', ' ')).toBe('—');
  });
});

describe('dot-1578 banner/link 360 — trắng không chặn fallback', () => {
  const treatment = {
    xm: 'A Binh',
    ghksmc: 'Khoa Noi',
    ghsj: '2026-12-20 01:02:03',
    mzh: ' 2410221410001 ',
    jzId: '  ',
  } as TreatmentInfo;
  const inpatient = {
    xm: '   ',
    DeptCode: ' ',
    ryrq: '',
    zyh: ' ',
  } as InpatientBaseInfo;

  it('buildPatientBanner: nội trú trắng lùi lượt khám, chuẩn không đổi', () => {
    expect(buildPatientBanner(treatment, inpatient)).toEqual({
      name: 'A Binh',
      dept: 'Khoa Noi',
      date: '2026-12-20 01:02:03',
      source: 'both',
    });
    expect(
      buildPatientBanner(null, { xm: ' A Binh ', DeptCode: ' KS01 ', ryrq: ' 2026-12-19 ' } as InpatientBaseInfo),
    ).toEqual({ name: 'A Binh', dept: 'KS01', date: '2026-12-19', source: 'inpatient' });
  });

  it('link chi tiết/khóa dòng: param trắng lùi mã đã tra, đệm trim', () => {
    expect(treatmentDetailUrl({ mzh: '  ' }, '2410221410001')).toBe(
      '/tra-cuu-ngoai-tru/dieu-tri?mzh=2410221410001',
    );
    expect(treatmentDetailUrl(treatment, 'khac')).toBe(
      '/tra-cuu-ngoai-tru/dieu-tri?mzh=2410221410001',
    );
    expect(inpatientDetailUrl(inpatient, '01000', 'A Binh')).toBe(
      '/danh-sach-noi-tru/thong-tin-co-ban?zyh=01000&xm=A%20Binh',
    );
    expect(treatmentRowKey(treatment, 2)).toBe('2410221410001');
    expect(treatmentRowKey({ jzId: ' ', mzh: '' }, 3)).toBe('3');
  });
});

describe('dot-1578 ô/sort/join/account — trắng không hiện ô trắng/link chết', () => {
  it('adviceTime/cellValue: trắng —, đệm trim/cắt .000', () => {
    expect(adviceTime('   ')).toBe('—');
    expect(adviceTime(' 2026-12-20 01:02:03.000 ')).toBe('2026-12-20 01:02:03');
    expect(adviceTime('2026-12-20 01:02:03')).toBe('2026-12-20 01:02:03');
    expect(cellValue('  ')).toBe('—');
    expect(cellValue(' KS01 ')).toBe('KS01');
    expect(cellValue(true)).toBe('Có');
  });

  it('sortOutpReg: ghrq đệm mới nhất vẫn đầu, trắng cuối', () => {
    const rows = [
      { mzh: 'A', ghrq: '2026-12-18 01:00:00' },
      { mzh: 'B', ghrq: ' 2026-12-20 01:00:00 ' },
      { mzh: 'C', ghrq: '   ' },
    ] as OutpReg[];
    expect(sortOutpReg(rows).map((r) => r.mzh)).toEqual(['B', 'A', 'C']);
  });

  it('joinFormulationUsage: tên trắng thành null lùi mã, jxCode đệm trim', () => {
    const joined = joinFormulationUsage(
      [{ jxCode: ' 33 ', yfCode: '1,2', zt: '1' }],
      [
        { yfId: 'u1', yfCode: '1', yfmc: '   ', py: null, yplx: '2' },
        { yfId: 'u2', yfCode: '2', yfmc: ' Sac truoc ', py: null, yplx: '2' },
      ],
    );
    expect(joined[0]?.jxCode).toBe('33');
    expect(joined[0]?.yfNames).toEqual([null, 'Sac truoc']);
  });

  it('userDetailHref/userRowKey: account trắng không link, đệm trim', () => {
    expect(userDetailHref('  ')).toBeNull();
    expect(userDetailHref(' 000000 ')).toBe('/nguoi-dung/000000');
    expect(userRowKey({ account: ' ', id: ' id-1 ' }, 0)).toBe('id-1');
    expect(userRowKey({ account: '', id: null }, 4)).toBe('4');
  });
});

describe('dot-1578 guard tĩnh — route/component dùng helper chung', () => {
  const srcRoot = join(process.cwd(), 'src');
  const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );

  it('không còn topOrganizeId ?? DEMO / filter v !== "" / next nguyên văn', () => {
    const apiFiles = walk(join(srcRoot, 'app/api')).filter((f) => f.endsWith('.ts'));
    for (const f of apiFiles) {
      expect(readFileSync(f, 'utf8')).not.toContain('topOrganizeId ?? DEMO_ORGANIZE_ID');
    }
    for (const rel of [
      'components/EncounterSearch.tsx',
      'components/PatientSearch.tsx',
      'components/CisWorkspace.tsx',
    ]) {
      expect(read(rel)).toContain('cleanSearchFilters');
      expect(read(rel)).not.toContain("v !== ''");
    }
    expect(read('components/LoginForm.tsx')).toContain('resolveSafeNextPath');
    expect(read('app/api/cis/invoke/route.ts')).toContain('cleanOperatorIdentity');
    expect(read('app/api/cis/write/route.ts')).toContain('cleanOperatorIdentity');
  });
});
