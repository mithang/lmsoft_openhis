import { describe, expect, it } from 'vitest';
import { parseApplicationOptions, parseAuthOrgNodes } from '@/lib/app-org-auth';
import { BaseApiRegAppRowsSchema } from '@/lib/baseapi';
import { orgRowsState } from '@/lib/orgs';
import { regAppRowsState } from '@/lib/reg-apps';

/**
 * Vòng 18 S1 web-base-web — chốt kiểu fail-closed cho dữ liệu cơ sở/ứng dụng.
 * Quy trình 6 bước: Planning (rà spec gốc SysOrgIndexVo/AuthAppVO/Node +
 * Application_GetGridJson mảng trần) → Review (đối chiếu guard hiện có
 * dot-2132/2352/3372, không đảo hợp đồng cũ) → Development (siết trùng
 * danh tính, mảng thưa, metadata tổng, trường Node, trần int32) →
 * Testing (test này đỏ trước, xanh sau + test cũ liên quan + tsc) →
 * Review (giữ []/0/null thật, không rỗng/tổng giả) → Publishing (commit
 * nhánh riêng, không merge/push; parent tích hợp).
 */

const app = {
  authId: 'a1',
  appId: 'MRQC',
  appName: 'Kiểm soát chất lượng',
  domain: '',
  host: '',
  authType: 2,
};

describe('vòng 18 S1 orgRowsState/regAppRowsState trùng danh tính + mảng thưa', () => {
  it('mảng rỗng thật và mã trống thật vẫn giữ nguyên', () => {
    expect(orgRowsState([])).toEqual([]);
    expect(regAppRowsState([])).toEqual([]);
    expect(
      orgRowsState([
        { organizeId: '', name: 'Bệnh viện A' },
        { organizeId: '', name: 'Bệnh viện B' },
      ]),
    ).toHaveLength(2);
  });

  it('cơ sở trùng organizeId (kể cả khác khoảng trắng bao) -> lỗi, không tổng giả', () => {
    expect(
      orgRowsState([
        { organizeId: ' org-1 ', name: 'Bệnh viện A' },
        { organizeId: 'org-1', name: 'Bệnh viện B' },
      ]),
    ).toBeNull();
  });

  it('ứng dụng trùng authId hoặc appId -> lỗi, không chọn nhầm chi tiết', () => {
    expect(regAppRowsState([app, { ...app, appId: 'CIS' }])).toBeNull();
    expect(
      regAppRowsState([app, { ...app, authId: 'a2', appId: ' MRQC ' }]),
    ).toBeNull();
    expect(regAppRowsState([app, { ...app, authId: 'a2', appId: 'CIS' }])).toHaveLength(2);
  });

  it('mảng thưa có lỗ -> lỗi, không lọc thành rỗng/thiếu dòng giả', () => {
    const sparseOrgs: unknown[] = [];
    sparseOrgs[1] = { organizeId: 'org-1', name: 'Bệnh viện A' };
    expect(orgRowsState(sparseOrgs)).toBeNull();
    const sparseApps: unknown[] = [];
    sparseApps[1] = app;
    expect(regAppRowsState(sparseApps)).toBeNull();
  });

  it('authType ngoài trần int32 của gốc thành không rõ, 0/null/biên int32 giữ nguyên', () => {
    expect(regAppRowsState([{ ...app, authType: 2147483648 }])?.[0].authType).toBeNull();
    expect(regAppRowsState([{ ...app, authType: -2147483649 }])?.[0].authType).toBeNull();
    expect(regAppRowsState([{ ...app, authType: 0 }])?.[0].authType).toBe(0);
    expect(regAppRowsState([{ ...app, authType: null }])?.[0].authType).toBeNull();
    expect(regAppRowsState([{ ...app, authType: -2147483648 }])?.[0].authType).toBe(
      -2147483648,
    );
  });
});

describe('vòng 18 S1 BaseApiRegAppRowsSchema danh tính ứng dụng', () => {
  it('mảng rỗng thật, authType 0/null thật và tên Infinity giữ nguyên', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(
      BaseApiRegAppRowsSchema.parse([{ ...app, appName: 'Infinity', authType: 0 }]),
    ).toHaveLength(1);
    expect(BaseApiRegAppRowsSchema.parse([{ ...app, authType: null }])).toHaveLength(1);
  });

  it('trùng authId (khóa chính) -> fail-closed thay vì số ứng dụng giả', () => {
    expect(
      BaseApiRegAppRowsSchema.safeParse([app, { ...app, authId: ' a1 ', appId: 'CIS' }])
        .success,
    ).toBe(false);
  });

  it('authId/appId dạng Infinity/NaN -> fail-closed, không chuẩn hóa thành mã trống', () => {
    for (const bad of ['Infinity', '-Infinity', '+NaN', ' NaN ']) {
      expect(BaseApiRegAppRowsSchema.safeParse([{ ...app, authId: bad }]).success).toBe(false);
      expect(BaseApiRegAppRowsSchema.safeParse([{ ...app, appId: bad }]).success).toBe(false);
    }
  });
});

describe('vòng 18 S1 parseApplicationOptions metadata tổng ứng dụng', () => {
  const row = { Id: 'app-1', Name: 'Cổng khám', Host: null, zt: '1' };

  it('rỗng thật tổng 0, mảng trần và metadata vắng mặt kiểu cũ giữ nguyên', () => {
    expect(parseApplicationOptions({ rows: [], total: 0, page: 1, records: 0 }, 0)).toEqual([]);
    expect(parseApplicationOptions([row], 1)).toHaveLength(1);
    expect(parseApplicationOptions({ rows: [row] }, 1)).toHaveLength(1);
    expect(parseApplicationOptions({ rows: [row], total: 1, page: 1, records: 1 }, 1)).toHaveLength(1);
  });

  it('tổng/records lớn hơn số dòng hoặc trang khác 1 -> lỗi, không danh sách thiếu giả', () => {
    for (const bad of [
      { rows: [row], total: 5, page: 1, records: 5 },
      { rows: [row], total: 5 },
      { rows: [row], records: 5 },
      { rows: [row], total: 1, page: 2, records: 1 },
      { rows: [], total: 3, page: 1, records: 3 },
    ]) {
      expect(parseApplicationOptions(bad, bad.rows.length)).toBeNull();
    }
  });
});

describe('vòng 18 S1 parseAuthOrgNodes trường Node cơ sở ủy quyền', () => {
  const node = {
    id: 'org-1',
    text: 'Bệnh viện A',
    value: 'BV01',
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

  it('Node đúng spec với checkstate 0 thật và hình cũ thiếu trường phụ giữ nguyên', () => {
    expect(parseAuthOrgNodes([node], 1)).toEqual([
      { id: 'org-1', name: 'Bệnh viện A', code: 'BV01', checked: false },
    ]);
    expect(
      parseAuthOrgNodes([{ id: 'org-1', text: 'Bệnh viện A', value: null, checkstate: 0 }], 1),
    ).toHaveLength(1);
    expect(parseAuthOrgNodes([], 0)).toEqual([]);
  });

  it('trường Node có mặt mà lệch spec -> lỗi tường minh', () => {
    for (const bad of [
      { ...node, isexpand: false },
      { ...node, isexpand: 'true' },
      { ...node, complete: false },
      { ...node, hasChildren: true },
      { ...node, img: 5 },
      { ...node, Ex1: {} },
      { ...node, Code: ['BV01'] },
      { ...node, Ex3: true },
    ]) {
      expect(parseAuthOrgNodes([bad], 1)).toBeNull();
    }
  });

  it('checkstate vượt trần int32 của gốc -> lỗi, biên int32 giữ nguyên', () => {
    expect(parseAuthOrgNodes([{ ...node, checkstate: 2147483648 }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, checkstate: 2147483647 }], 1)?.[0].checked).toBe(true);
  });
});
