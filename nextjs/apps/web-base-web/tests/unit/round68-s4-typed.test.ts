import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';
import {
  BasePagedSchema,
  BaseRowsSchema,
  ClientsDataSchema,
  TreeSelectNodesSchema,
  parseBaseEnvelope,
} from '@/lib/base-api';
import {
  DutyStaffRowsSchema,
  NationSchema,
} from '@/lib/catalog';
import {
  MedicinePageSchema,
  MedicineSchema,
  SysOrgRowsSchema,
} from '@/lib/manage-api';

/**
 * Vòng 68 S4 web-base-web — typed fail-closed tiếp nối vòng 67
 * (khóa bí mật passthrough đã quét ở cả bốn client). Quy trình
 * 6 bước: Planning (rà họ rows/envelope còn lỏng: tập khóa bí
 * mật exact-match vòng 64–67 còn sót biến thể hậu tố như
 * accessKey ở baseapi/catalog, authToken/newPassword/
 * passwordHash/jwtSecret/userPwd/sessionId ở cả bốn file —
 * chính sách users.ts vòng 52 đã coi các hậu tố này nhạy cảm;
 * khóa __proto__/constructor/prototype passthrough chưa bị
 * chốt, __proto__ cấp object khai báo còn bị zod bỏ lặng
 * nên quét hậu kiểm theo Object.entries không thấy; mảng thưa lồng trong trường lạ
 * passthrough bị forEach bỏ qua lỗ rồi JSON thành null giả;
 * trùng id chỉ khác hoa-thường còn lọt ở cây chọn/cơ sở
 * Manage/ClientsData và trùng bộ cột DISTINCT chỉ khác
 * hoa-thường ở DutyStaff; envelope Paged còn nhận trang
 * trong tổng mà rỗng khi records > 0 và total vượt
 * ceil(records/số dòng trang)) → Review (spec đã đối chiếu
 * các vòng typed trước: entity/VO/Node các họ này không có
 * trường bí mật hay khóa prototype, cờ mustChangePassword là
 * trạng thái bool thật phải giữ; SQL Server so Id/mã không
 * phân biệt hoa-thường và bỏ khoảng trắng cuối nên trùng
 * khác hoa-thường là cùng danh tính; Paged() rows là đúng
 * một trang cắt với số dòng mỗi trang >= số dòng trả về nên
 * total <= ceil(records/rows.length) và trang <= total
 * không bao giờ rỗng khi records > 0) → Development (mở rộng
 * quét dùng chung ở bốn file: khóa bí mật theo hậu tố/chứa
 * như users.ts vòng 52, khóa prototype + prototype bị đổi +
 * lỗ mảng thưa mọi cấp đều fail; hạ thường khóa trùng cây
 * chọn/cơ sở/ClientsData/DutyStaff; thêm hai bất biến
 * total/trang vào factory Paged) → Testing (test này đỏ
 * trước, xanh sau + test vòng 64–67 + tsc phạm vi) → Review
 * (không đăng nhập/build nặng, tiếng Việt có dấu, []/0/null
 * thật giữ nguyên) → Publishing (commit nhánh riêng, không
 * merge/push; parent tích hợp).
 */

const menuRow = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quản lý hệ thống',
  enName: null,
  code: 'SYS',
  appId: 'BASE.BASE',
  icon: null,
  urlAddress: '/sys',
  target: null,
  px: 0,
  description: null,
  zt: '1',
};

const userRow = {
  id: 'u1',
  topOrganizeId: 'top-1',
  account: '000000',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: false,
  zt: '1',
  mustChangePassword: false,
  gh: '000000',
  name: 'Quản trị viên',
  departmentCode: 'KS01',
  departmentName: 'Khoa Nội',
  organizeId: 'org-1',
  organizeName: null,
};

const nationRow = {
  mzId: 0,
  mzCode: '01',
  mzmc: 'Kinh',
  py: null,
  zt: null,
  createTime: '0001-01-01T00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

const treeNode = {
  id: 'N1',
  text: 'Nút mẫu',
  value: 'N1',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

// Biến thể khóa bí mật exact-match vòng 64–67 chưa bắt.
const newSecretKeys = [
  'accessKey',
  'userAccessKey',
  'authToken',
  'x-access-token',
  'newPassword',
  'passwordHash',
  'jwtSecret',
  'mySecretKey',
  'userPwd',
  'sessionId',
  'session_id',
  'proxyAuthorization',
  'sessionCookie',
  ' access_token ',
];

describe('vòng 68 S4 — biến thể khóa bí mật mới fail-closed ở bốn client', () => {
  it('dữ liệu thật []/0/null, cờ mustChangePassword và khóa bí mật null giữ nguyên', () => {
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseRowsSchema.parse([])).toEqual([]);
    expect(SysOrgRowsSchema.parse([])).toEqual([]);
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    // Trang vượt cuối rỗng với records > 0 là thật.
    expect(BasePagedSchema.parse({ rows: [], total: 3, page: 9, records: 41 })).toEqual({
      rows: [],
      total: 3,
      page: 9,
      records: 41,
    });
    expect(SysUserVORowsSchema.parse([userRow])[0].mustChangePassword).toBe(false);
    for (const key of newSecretKeys) {
      expect(
        BaseApiMenuRowsSchema.safeParse([{ ...menuRow, [key]: null }]).success,
        `menu ${key} null`,
      ).toBe(true);
      expect(NationSchema.safeParse({ ...nationRow, [key]: null }).success, `catalog ${key} null`).toBe(true);
    }
  });

  it('khóa bí mật hậu tố non-null fail ở baseapi/catalog/base-api/manage-api', () => {
    for (const key of newSecretKeys) {
      expect(
        BaseApiMenuRowsSchema.safeParse([{ ...menuRow, [key]: 'bi-lo' }]).success,
        `baseapi ${key}`,
      ).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, [key]: 'bi-lo' }).success, `catalog ${key}`).toBe(false);
      expect(BaseRowsSchema.safeParse([{ id: '1', px: 0, [key]: 'bi-lo' }]).success, `base-api ${key}`).toBe(false);
      expect(
        MedicineSchema.safeParse({ ypId: 1, ypCode: 'YP01', ypmc: 'Thuốc mẫu', lsj: 0, [key]: 'bi-lo' }).success,
        `manage-api ${key}`,
      ).toBe(false);
      // Lồng trong trường lạ cũng fail, kể cả chuỗi rỗng/0/false.
      expect(
        BaseRowsSchema.safeParse([{ id: '1', truongLa: { nested: [{ [key]: '' }] } }]).success,
        `lồng ${key}`,
      ).toBe(false);
    }
  });
});

describe('vòng 68 S4 — khóa prototype và mảng thưa lồng fail-closed', () => {
  it('__proto__/constructor/prototype mọi cấp fail, không ô nhiễm prototype', () => {
    const protoRow = JSON.parse(
      '{"id":"1","px":0,"__proto__":{"polluted68":1}}',
    ) as Record<string, unknown>;
    expect(BaseRowsSchema.safeParse([protoRow]).success).toBe(false);
    // __proto__ ở object khai báo bị zod bỏ lặng nếu chỉ quét hậu kiểm.
    const menuProto = JSON.parse(
      `${JSON.stringify(menuRow).slice(0, -1)},"__proto__":{"polluted68":1}}`,
    ) as Record<string, unknown>;
    expect(BaseApiMenuRowsSchema.safeParse([menuProto]).success).toBe(false);
    const nationProto = JSON.parse(
      `${JSON.stringify(nationRow).slice(0, -1)},"__proto__":{"polluted68":1}}`,
    ) as Record<string, unknown>;
    expect(NationSchema.safeParse(nationProto).success).toBe(false);
    for (const key of ['constructor', 'prototype']) {
      expect(BaseRowsSchema.safeParse([{ id: '1', [key]: { polluted68: 1 } }]).success, key).toBe(false);
      expect(
        MedicineSchema.safeParse({ ypCode: 'YP01', truongLa: { [key]: { polluted68: 1 } } }).success,
        `lồng ${key}`,
      ).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, [key]: null }).success, `catalog ${key} null`).toBe(false);
    }
    expect(({} as Record<string, unknown>).polluted68).toBeUndefined();
    // Cổng production: envelope HOSP.API và trang thuốc Manage
    // quét input trước parse nên __proto__ cấp dòng khai báo
    // không bị zod bỏ lặng rồi nhận phần còn lại.
    expect(() =>
      parseBaseEnvelope(
        {
          code: 10000,
          data: [
            JSON.parse(
              `${JSON.stringify(treeNode).slice(0, -1)},"__proto__":{"polluted68":1}}`,
            ),
          ],
        },
        TreeSelectNodesSchema,
      ),
    ).toThrow('Dữ liệu trả về không đúng định dạng');
    expect(() =>
      parseBaseEnvelope(
        JSON.parse('{"code":10000,"data":[],"__proto__":{"polluted68":1}}'),
        BaseRowsSchema,
      ),
    ).toThrow('Dữ liệu trả về không đúng định dạng');
    expect(
      MedicinePageSchema.safeParse({
        rows: [JSON.parse('{"ypCode":"YP01","__proto__":{"polluted68":1}}')],
        total: 1,
      }).success,
    ).toBe(false);
    expect(MedicinePageSchema.parse({ rows: [], total: 0 }).total).toBe(0);
  });

  it('mảng thưa lồng trong trường lạ fail thay vì JSON thành null giả', () => {
    const sparse: unknown[] = [{ a: 1 }];
    sparse.length = 3;
    sparse[2] = { a: 3 };
    expect(BaseRowsSchema.safeParse([{ id: '1', truongLa: sparse }]).success).toBe(false);
    expect(NationSchema.safeParse({ ...nationRow, truongLa: sparse }).success).toBe(false);
    expect(
      MedicineSchema.safeParse({ ypCode: 'YP01', truongLa: [sparse] }).success,
    ).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([{ ...menuRow, truongLa: sparse }]).success).toBe(false);
    // Mảng đặc thật và [] lồng giữ nguyên.
    expect(BaseRowsSchema.safeParse([{ id: '1', truongLa: [{ a: 1 }, []] }]).success).toBe(true);
  });
});

describe('vòng 68 S4 — trùng id khác hoa-thường/nội dung fail-closed', () => {
  it('cây chọn, cơ sở Manage, ClientsData và DutyStaff DISTINCT', () => {
    expect(
      TreeSelectNodesSchema.safeParse([
        treeNode,
        { ...treeNode, id: 'n1', value: 'n1', text: 'Nút khác nội dung' },
      ]).success,
    ).toBe(false);
    expect(TreeSelectNodesSchema.parse([treeNode])).toHaveLength(1);
    expect(
      SysOrgRowsSchema.safeParse([
        { OrganizeId: 'ORG-1', Name: 'Bệnh viện một' },
        { OrganizeId: 'org-1 ', Name: 'Bệnh viện khác nội dung' },
      ]).success,
    ).toBe(false);
    // OrganizeId null/trắng thật giữ nguyên như vòng 19.
    expect(
      SysOrgRowsSchema.parse([
        { OrganizeId: null, Name: 'Dòng demo' },
        { OrganizeId: ' ', Name: 'Dòng trắng' },
      ]),
    ).toHaveLength(2);
    expect(
      ClientsDataSchema.safeParse({
        dataItems: {},
        topOrganize: [
          { Code: 'BV01', Id: 'ORG-1', Name: 'Bệnh viện một', ShortName: null, zt: '1' },
          { Code: 'BV02', Id: 'org-1 ', Name: 'Bệnh viện khác', ShortName: null, zt: '1' },
        ],
      }).success,
    ).toBe(false);
    const dutyStaff = {
      staffName: 'Nguyễn Văn A',
      staffPY: null,
      staffGh: '0001',
      ks: 'KS01',
      ksmc: 'Khoa Nội',
      kspy: null,
      dutyCode: null,
    };
    expect(
      DutyStaffRowsSchema.safeParse([
        dutyStaff,
        { ...dutyStaff, ks: 'ks01 ', ksmc: 'Khoa nội' },
      ]).success,
    ).toBe(false);
    expect(DutyStaffRowsSchema.parse([dutyStaff])).toHaveLength(1);
  });
});

describe('vòng 68 S4 — envelope Paged total/trang lệch rows fail-closed', () => {
  it('trang trong tổng mà rỗng khi records > 0 là rỗng giả', () => {
    for (const bad of [
      { rows: [], total: 3, page: 1, records: 41 },
      { rows: [], total: 3, page: 3, records: 41 },
      { rows: [], total: 1, page: 1, records: 1 },
    ]) {
      expect(BasePagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('total vượt ceil(records/số dòng trang) là tổng giả', () => {
    const rows10 = Array.from({ length: 10 }, (_, i) => ({ a: i + 1 }));
    // 10 dòng/trang, 50 bản ghi -> tối đa 5 trang, total 10 lệch spec.
    expect(
      BasePagedSchema.safeParse({ rows: rows10, total: 10, page: 1, records: 50 }).success,
    ).toBe(false);
    expect(
      BasePagedSchema.safeParse({ rows: rows10, total: 6, page: 5, records: 50 }).success,
    ).toBe(false);
    // Biên thật: đúng 5 trang và trang cuối 1 dòng/trang giữ nguyên.
    expect(
      BasePagedSchema.parse({ rows: rows10, total: 5, page: 5, records: 50 }).total,
    ).toBe(5);
    expect(
      BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }).records,
    ).toBe(41);
  });
});
