import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  cisWorkspaceColumns,
  isCisSensitiveField,
  stripCisSensitive,
} from '@/lib/cis-sensitive';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';

/**
 * dot-1336 — strip cột nhạy cảm/kỹ thuật CIS (preferred-scan §2).
 * Fixture dưới đây giữ đúng thứ tự khai báo property của VO gốc (kiểm độc
 * lập từ source .NET; serializer Newtonsoft không ContractResolver giữ
 * nguyên tên + thứ tự), nên `slice(0, 10)` cũ chắc chắn lộ cột nhạy cảm
 * ở cả 12 workspace — test chứng minh điều đó trước khi khóa hành vi mới:
 * BFF strip payload đệ quy + FE lọc denylist trước slice, cột nghiệp vụ
 * kế tiếp được lấp vào.
 */
const S = 'SENTINEL-NHAY-CAM';

interface Case {
  slug: string;
  service: string;
  method: string;
  /** Khóa theo đúng thứ tự property VO; giá trị cột nhạy cảm = sentinel. */
  row: Record<string, unknown>;
  sensitiveInSlice: string[];
  expectedCols: string[];
}

const clinicRow = {
  Id: '1', OrganizeId: S, sqsj: '2026-12-20', jzsj: null, ks: 'K01',
  ysgh: 'bs01', sqzt: 0, patid: 'p1', xm: 'BN A', xb: 'Nam', nl: '30',
  zjh: S, birth: '1996-01-01',
};
const wardRow = {
  OrganizeId: S, bqCode: 'BQ1', bqmc: 'Khu A', zyh: '01000', hzxm: 'BN A',
  sex: 'Nam', nl: '30', BedNo: 'G01', rqrq: null, cqrq: null,
  ryrq: '2026-12-19', birth: '1996-01-01',
};

const CASES: Case[] = [
  {
    slug: 'he-thong', service: 'ISysUserDmnService', method: 'GetStaffListByOrg',
    // SysStaffEntity: zjh nhân viên prop 6; MobilePhone/Email/WeChat ngoài slice nhưng trong payload
    row: {
      Id: '1', OrganizeId: S, TopOrganizeId: S, gh: 'bs01', zjlx: '1', zjh: S,
      Name: 'BS A', py: 'BSA', DepartmentCode: 'K01', zc: 'BS', HeadIcon: null,
      Gender: true, Birthday: '1990-01-01', MobilePhone: S, Email: S, WeChat: S,
    },
    sensitiveInSlice: ['OrganizeId', 'TopOrganizeId', 'zjh'],
    expectedCols: ['Id', 'gh', 'zjlx', 'Name', 'py', 'DepartmentCode', 'zc', 'HeadIcon', 'Gender', 'Birthday'],
  },
  {
    slug: 'don-thuoc-dien-tu', service: 'IElectronicPrescriptionDmnService', method: 'GetGridJson',
    // ElectronicPrescriptionVO: zjh bệnh nhân prop 6
    row: {
      cfId: '1', cfh: 'CF1', mzh: 'M1', xm: 'BN A', zjlx: '1', zjh: S,
      shzt: '0', qyzt: '0', cfzt: '0', ghks: 'K01', kdks: 'K01', ghsj: '2026-12-20',
    },
    sensitiveInSlice: ['zjh'],
    expectedCols: ['cfId', 'cfh', 'mzh', 'xm', 'zjlx', 'shzt', 'qyzt', 'cfzt', 'ghks', 'kdks'],
  },
  {
    slug: 'hang-doi', service: 'IQueueDmnService', method: 'GetQueue',
    row: {
      Id: '1', OrganizeId: S, ScheduId: 1, pbId: 'pb1', ywbz: '0', ywlx: '1',
      patid: 7, ywlsh: 'LS1', xm: 'BN A', xb: 'Nam', brxz: 'BHYT', brly: 'Ngoại trú',
    },
    sensitiveInSlice: ['OrganizeId'],
    // dot-1392: ScheduId/pbId/patid ID nội bộ không consumer — strip, cột nghiệp vụ lấp vào
    expectedCols: ['Id', 'ywbz', 'ywlx', 'ywlsh', 'xm', 'xb', 'brxz', 'brly'],
  },
  {
    slug: 'hoi-chan', service: 'IClinicDmnService', method: 'GetClinicApplyGridJson',
    row: clinicRow, // zjh prop 12 ngoài slice nhưng trong payload
    sensitiveInSlice: ['OrganizeId'],
    // dot-1392: patid strip — birth lấp vào cột cuối
    expectedCols: ['Id', 'sqsj', 'jzsj', 'ks', 'ysgh', 'sqzt', 'xm', 'xb', 'nl', 'birth'],
  },
  {
    slug: 'lich-hen-phong-kham', service: 'IClinicDmnService', method: 'GetClinicApplyGridJson',
    row: clinicRow,
    sensitiveInSlice: ['OrganizeId'],
    // dot-1392: patid strip — birth lấp vào cột cuối
    expectedCols: ['Id', 'sqsj', 'jzsj', 'ks', 'ysgh', 'sqzt', 'xm', 'xb', 'nl', 'birth'],
  },
  {
    slug: 'duyet-y-lenh', service: 'IOrderAuditDmnService', method: 'GetWardTree',
    row: wardRow, // InpWardPatTreeVO: OrganizeId prop 1
    sensitiveInSlice: ['OrganizeId'],
    expectedCols: ['bqCode', 'bqmc', 'zyh', 'hzxm', 'sex', 'nl', 'BedNo', 'rqrq', 'cqrq', 'ryrq'],
  },
  {
    slug: 'thuc-hien-y-lenh', service: 'IOrderExecutionDmnService', method: 'GetWardTree',
    row: wardRow,
    sensitiveInSlice: ['OrganizeId'],
    expectedCols: ['bqCode', 'bqmc', 'zyh', 'hzxm', 'sex', 'nl', 'BedNo', 'rqrq', 'cqrq', 'ryrq'],
  },
  {
    slug: 'in-an', service: 'IExceReportPrintDmnService', method: 'GetPatTree',
    row: wardRow,
    sensitiveInSlice: ['OrganizeId'],
    expectedCols: ['bqCode', 'bqmc', 'zyh', 'hzxm', 'sex', 'nl', 'BedNo', 'rqrq', 'cqrq', 'ryrq'],
  },
  {
    slug: 'tra-thuoc-noi-tru', service: 'IInpatientMedReturnDmnService', method: 'GetPatTree',
    row: wardRow,
    sensitiveInSlice: ['OrganizeId'],
    expectedCols: ['bqCode', 'bqmc', 'zyh', 'hzxm', 'sex', 'nl', 'BedNo', 'rqrq', 'cqrq', 'ryrq'],
  },
  {
    slug: 'bao-cao', service: 'IReportDmnService', method: 'ReportList',
    // ReportConfigVO: cấu hình report server; Paralist lồng orgId cũng phải strip
    row: {
      Id: '1', OrganizeId: S, AppId: S, RptName: 'Báo cáo A', RptHost: S,
      RptUrl: S, RptSource: 'src', Paras: null, Tools: null,
      CreateTime: '2026-12-20', CreatorCode: 'admin',
      Paralist: [{ p: 'zyh', orgId: S }],
    },
    sensitiveInSlice: ['OrganizeId', 'AppId', 'RptHost', 'RptUrl'],
    expectedCols: ['Id', 'RptName', 'RptSource', 'Paras', 'Tools', 'CreateTime', 'CreatorCode', 'Paralist'],
  },
  {
    slug: 'tu-van-dinh-duong', service: 'IInpatientDietBaseRepo', method: 'GetGridList',
    row: {
      Id: '1', OrganizeId: S, Name: 'Chế độ ăn A', DietType: '1', DietGroup: 'G1',
      py: 'CDA', ParentId: null, bdsfxm: false, CreateTime: '2026-12-20', CreatorCode: 'admin',
    },
    sensitiveInSlice: ['OrganizeId'],
    // dot-1392: ParentId strip (menu giữ riêng qua keep)
    expectedCols: ['Id', 'Name', 'DietType', 'DietGroup', 'py', 'bdsfxm', 'CreateTime', 'CreatorCode'],
  },
  {
    slug: 'sinh-hieu', service: 'IInpatientVitalSignsRepo', method: 'GetPaginationList',
    // InpatientVitalSignsDto (6 prop) : InpatientVitalSignsEntity (Id, OrganizeId, zyh, ...)
    row: {
      xm: 'BN A', hljb: '1', hlysname: 'ĐD A', brfoodname: 'Ăn thường',
      pfqkname: null, gdhlname: null, Id: '1', OrganizeId: S, zyh: '01000',
      rq: '2026-12-20', sj: 8,
    },
    sensitiveInSlice: ['OrganizeId'],
    expectedCols: ['xm', 'hljb', 'hlysname', 'brfoodname', 'pfqkname', 'gdhlname', 'Id', 'zyh', 'rq', 'sj'],
  },
];

function allKeys(value: unknown, acc: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => allKeys(v, acc));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) { acc.push(k); allKeys(v, acc); }
  }
  return acc;
}

describe('dot-1336 CIS strip — 12 workspace sai chắc chắn (scan §2.1)', () => {
  it('đủ 12 case, slug/service/method khớp CIS_WORKSPACES', () => {
    expect(CASES).toHaveLength(12);
    for (const c of CASES) {
      expect(CIS_WORKSPACES[c.slug]?.service, c.slug).toBe(c.service);
      expect(CIS_WORKSPACES[c.slug]?.method, c.slug).toBe(c.method);
    }
  });

  for (const c of CASES) {
    it(`${c.slug}: slice cũ lộ ${c.sensitiveInSlice.join('/')}; payload + cột mới sạch, cột nghiệp vụ lấp đủ`, () => {
      // Discriminating: hành vi cũ slice(0,10) không lọc chắc chắn lộ.
      const oldCols = Object.keys(c.row).slice(0, 10);
      for (const k of c.sensitiveInSlice) expect(oldCols, c.slug).toContain(k);

      // BFF: strip đệ quy toàn payload (kể cả ngoài slice + lồng nhau).
      const stripped = stripCisSensitive({ rows: [c.row], records: 1 });
      expect(allKeys(stripped).filter(isCisSensitiveField), c.slug).toEqual([]);
      expect(JSON.stringify(stripped), c.slug).not.toContain(S);
      expect(stripped.records).toBe(1);

      // FE: cột hiển thị đúng danh sách nghiệp vụ kỳ vọng, không cột nhạy cảm.
      expect(cisWorkspaceColumns([c.row]), c.slug).toEqual(c.expectedCols);
      expect(cisWorkspaceColumns(stripped.rows), c.slug).toEqual(c.expectedCols);
    });
  }

  it('sinh-hieu thứ tự base-trước (serializer xếp khác) vẫn strip OrganizeId', () => {
    const row = { Id: '1', OrganizeId: S, zyh: '01000', rq: '2026-12-20', sj: 8, xm: 'BN A' };
    expect(Object.keys(row).slice(0, 10)).toContain('OrganizeId');
    expect(stripCisSensitive(row)).toEqual({ Id: '1', zyh: '01000', rq: '2026-12-20', sj: 8, xm: 'BN A' });
    expect(cisWorkspaceColumns([row])).toEqual(['Id', 'zyh', 'rq', 'sj', 'xm']);
  });
});

describe('dot-1336 stripCisSensitive — case-insensitive, đệ quy, giữ nghiệp vụ', () => {
  it('mọi biến thể hoa/thường + mảng lồng mảng đều bị bỏ', () => {
    const out = stripCisSensitive({
      ORGANIZEID: S, TopOrganizeId: S, Zjh: S, SFZH: S, Sfz: S, sfzhm: S,
      CardNo: S, certno: S, JKKH: S, HealthCardNo: S, Lxrdh: S,
      MobilePhone: S, EMAIL: S, WeChat: S, AppId: S, RptHost: S, rpturl: S,
      nested: [{ orgId: S, xm: 'BN A' }, [{ zjh: S, zyh: '01000' }]],
    });
    expect(out).toEqual({ nested: [{ xm: 'BN A' }, [{ zyh: '01000' }]] });
  });

  it('__proto__ bị bỏ, không pollute prototype', () => {
    const payload = JSON.parse('{"xm":"BN A","__proto__":{"polluted":true}}') as Record<string, unknown>;
    expect(stripCisSensitive(payload)).toEqual({ xm: 'BN A' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('giữ cột nghiệp vụ hiển thị có chủ đích: kh/account/birth/csrq + null/0/false/rỗng', () => {
    // kh: danh sách lượt khám (scan §2.2 đúng); account: danh-muc bác sĩ ra
    // khám; birth/csrq: lâm sàng thường quy. Strip các khóa này là phá cột thật.
    const row = {
      kh: 'THE01', account: 'bs01', birth: '1996-01-01', csrq: '1996-01-01',
      xm: 'BN A', sqzt: 0, flag: false, note: null, remark: '',
    };
    expect(stripCisSensitive(row)).toEqual(row);
    expect(cisWorkspaceColumns([row])).toEqual(Object.keys(row));
  });

  it('không mutate input; nguyên thủy/mảng chuỗi (don-thuoc List<string>) giữ nguyên', () => {
    const row = { OrganizeId: S, xm: 'BN A' };
    stripCisSensitive(row);
    expect(row.OrganizeId).toBe(S);
    expect(stripCisSensitive(['dòng 1', 'dòng 2'])).toEqual(['dòng 1', 'dòng 2']);
    expect(stripCisSensitive(null)).toBeNull();
    expect(cisWorkspaceColumns([])).toEqual([]);
    expect(cisWorkspaceColumns(null)).toEqual([]);
  });
});

describe('dot-1336 khóa tĩnh 2 tầng BFF + FE', () => {
  it('invokeCis strip response trước khi trả (phủ invoke/encounter/patients/write)', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/cis-api.ts'), 'utf-8');
    expect(src).toContain('return stripCisSensitive(json.data)');
    expect(src).not.toContain('return json.data;');
  });

  it('CisWorkspace lọc denylist trước slice, hết slice-không-lọc cũ', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/CisWorkspace.tsx'), 'utf-8');
    expect(src).toContain('cisWorkspaceColumns(rows)');
    expect(src).not.toContain('Object.keys(rows[0]).slice(0, 10)');
  });
});
