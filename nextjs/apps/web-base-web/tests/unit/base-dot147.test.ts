import { describe, expect, it } from 'vitest';
import {
  buildBaseEnvelope,
  formatBaseTimestamp,
  baseTokenCacheValid,
  identityFromOperator,
  isBaseTokenInvalidError,
  BasePagedSchema,
  BASE_TOKEN_TYPE,
} from '@/lib/base-api';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from '@/lib/base-actions';

const identity = { userCode: '000000', userName: 'Quản trị' };

describe('base-api dot-147', () => {
  it('envelope: payload không ghi đè được identity/OrganizeId/Token, TokenType base.api', () => {
    const env = buildBaseEnvelope(
      { keyword: 'gạc', OrganizeId: 'fake', userCode: 'hacker', Token: 'x', entity: { Name: 'A' } },
      'tok', identity, 'org-1', new Date(Date.UTC(2026, 11, 15, 15, 0, 0)) /* dot-2050 ICT */,
    );
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');
    expect(env.userName).toBe('Quản trị');
    expect(env.Token).toBe('tok');
    expect(env.TokenType).toBe('base.api');
    expect(BASE_TOKEN_TYPE).toBe('base.api');
    expect(env.keyword).toBe('gạc');
    expect(env.Timestamp).toBe('2026-12-15T22:00:00');
  });

  it('timestamp + token cache + nhận diện lỗi token', () => {
    expect(formatBaseTimestamp(new Date(Date.UTC(2026, 0, 2, -4, 4, 5)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-01-02T03:04:05');
    expect(baseTokenCacheValid(0, 10 * 60 * 1000)).toBe(true);
    expect(baseTokenCacheValid(0, 30 * 1000)).toBe(false);
    expect(isBaseTokenInvalidError(new Error('Token không hợp lệ hoặc đã hết hạn'))).toBe(true);
    expect(isBaseTokenInvalidError(new Error('Không tìm thấy danh mục'))).toBe(false);
  });

  it('identity từ operator, thiếu trường để rỗng không bịa', () => {
    const id = identityFromOperator({ userCode: '000000' } as never);
    expect(id.userCode).toBe('000000');
    expect(id.userName).toBe('');
  });

  it('paged schema chuẩn hóa mảng thuần và object {rows,total,page,records}', () => {
    expect(BasePagedSchema.parse([{ a: 1 }]).records).toBe(1);
    // dot-2375: Paged() luôn đủ 4 trường; thiếu page/records lệch
    // spec fail-closed thay fallback records=total cũ.
    const p = BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 1, records: 41 });
    expect(p).toMatchObject({ total: 5, page: 1, records: 41 });
    expect(BasePagedSchema.safeParse({ rows: [{ a: 1 }], total: 5 }).success).toBe(false);
  });
});

describe('base-actions allowlist dot-147', () => {
  it('đủ nhóm chức năng đọc/ghi, không trùng tên đọc-ghi', () => {
    // Vòng 52 S1: sàn cũ 50/30 đã stale xa thực tế; khóa đúng
    // tồn kho hiện tại khớp khóa dot517 (79 đọc / 46 ghi).
    expect(Object.keys(BASE_READ_ACTIONS)).toHaveLength(79);
    expect(Object.keys(BASE_WRITE_ACTIONS)).toHaveLength(46);
    for (const a of Object.keys(BASE_WRITE_ACTIONS)) {
      expect(BASE_READ_ACTIONS[a]).toBeUndefined();
    }
    for (const a of ['SysMedicineUnit_GetGridJson', 'SysNation_GetGridJson', 'Organize_GetTreeGridJson', 'ItemsData_GetGridJson']) {
      expect(BASE_READ_ACTIONS[a]).toBeDefined();
    }
    for (const a of ['SysMedicineUnit_SubmitForm', 'SysNation_SubmitForm', 'Organize_SubmitForm', 'ItemsData_SubmitForm']) {
      expect(BASE_WRITE_ACTIONS[a]).toBeDefined();
    }
  });

  it('không khai action BHYT ngoài / GetAccessKey / upload file', () => {
    const all = { ...BASE_READ_ACTIONS, ...BASE_WRITE_ACTIONS };
    for (const a of [
      'SysMedicine_YibaoUploadApi', 'SysChargeItem_YibaoUploadApi', 'CommonLibrary_SyncYbyp',
      'Combination_SaveYpYb', 'GzybBaseInfo_SaveCodeConstrast',
      'Registor_GetAccessKey', 'Staff_FileUpLoad',
    ]) {
      expect(all[a]).toBeUndefined();
    }
  });

  it('dot-160 mở UI thật SaveYbblValue / UpdateYbUpload / OutpatientExport', () => {
    expect(BASE_WRITE_ACTIONS['SysChargeItem_SaveYbblValue']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Department_UpdateYbUpload']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Staff_OutpatientExport']).toBe('any');
  });

  it('sanitize bỏ trường identity/envelope kể cả trong entity, và ngày rỗng', () => {
    const out = sanitizeBasePayload({
      keyword: 'x', OrganizeId: 'fake', userCode: 'hacker', Token: 't',
      kssj: '', jssj: '2026-12-15', page: 1,
      entity: { Name: 'A', OrganizeId: 'fake2', CreatorCode: 'hacker', zt: '1' },
      items: [{ Name: 'B', OrganizeId: 'fake3', CreatorCode: 'hacker' }],
    });
    expect(out).toEqual({
      keyword: 'x', jssj: '2026-12-15', page: 1,
      entity: { Name: 'A', zt: '1' }, items: [{ Name: 'B' }],
    });
  });
});
