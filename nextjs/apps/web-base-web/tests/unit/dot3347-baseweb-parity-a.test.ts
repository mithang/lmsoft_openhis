import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
} from '@/lib/app-org-auth';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-3347 parity nhóm A: Application/Organizes gốc (ủy quyền từng cơ
 * sở cho ứng dụng) trước đây thiếu ở /ung-dung/co-so — chỉ có cấp/thu
 * tất cả. Parser fail-closed theo spec Node/entity + count BFF.
 */
describe('dot-3347 parseApplicationOptions', () => {
  it('rows paged thật: trim Id, Name null -> chưa đặt tên, zt giữ nguyên', () => {
    expect(
      parseApplicationOptions(
        {
          rows: [
            { Id: ' app-1 ', Name: ' Cổng khám ', Host: 'https://a/', zt: '1' },
            { Id: 'app-2', Name: null, Host: null, zt: '0' },
          ],
          total: 2,
          page: 1,
          records: 2,
        },
        2,
      ),
    ).toEqual([
      { id: 'app-1', name: 'Cổng khám', host: 'https://a/', zt: '1' },
      { id: 'app-2', name: '(chưa đặt tên)', host: null, zt: '0' },
    ]);
    expect(parseApplicationOptions({ rows: [] }, 0)).toEqual([]);
  });

  it('lệch shape/count, thiếu Id, trùng Id, sai kiểu -> null, không rỗng giả', () => {
    expect(parseApplicationOptions(null, 0)).toBeNull();
    expect(parseApplicationOptions({}, 0)).toBeNull();
    expect(parseApplicationOptions({ rows: [{ Id: 'a', Name: 'A' }] }, 2)).toBeNull();
    expect(parseApplicationOptions({ rows: [{ Id: ' ', Name: 'A' }] }, 1)).toBeNull();
    expect(parseApplicationOptions({ rows: [{ Name: 'Thiếu Id' }] }, 1)).toBeNull();
    expect(
      parseApplicationOptions(
        { rows: [{ Id: 'a', Name: 'A' }, { Id: 'a', Name: 'Trùng' }] },
        2,
      ),
    ).toBeNull();
    expect(parseApplicationOptions({ rows: [{ Id: 'a', Name: 5 }] }, 1)).toBeNull();
    expect(parseApplicationOptions({ rows: [null] }, 1)).toBeNull();
  });
});

describe('dot-3347 parseAuthOrgNodes', () => {
  it('Node thật: checkstate>0 là đã ủy quyền, code/name nullable giữ', () => {
    expect(
      parseAuthOrgNodes(
        [
          { id: 'org-1', text: 'Bệnh viện A', value: 'BV01', parentId: null, checkstate: 1, showcheck: true },
          { id: 'org-2', text: null, value: null, parentId: null, checkstate: 0, showcheck: true },
          { id: 'org-3', text: 'Phòng khám B', value: 'PK02', parentId: null, checkstate: 2, showcheck: true },
        ],
        3,
      ),
    ).toEqual([
      { id: 'org-1', name: 'Bệnh viện A', code: 'BV01', checked: true },
      { id: 'org-2', name: '(chưa đặt tên)', code: null, checked: false },
      { id: 'org-3', name: 'Phòng khám B', code: 'PK02', checked: true },
    ]);
    expect(parseAuthOrgNodes([], 0)).toEqual([]);
  });

  it('checkstate chuỗi/bool/lẻ/âm, trùng id, count lệch -> null', () => {
    const node = { id: 'o1', text: 'A', value: 'A1', checkstate: 1 };
    expect(parseAuthOrgNodes([node], 2)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, checkstate: '1' }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, checkstate: true }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, checkstate: 0.5 }], 1)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, checkstate: -1 }], 1)).toBeNull();
    expect(parseAuthOrgNodes([node, { ...node, text: 'Trùng' }], 2)).toBeNull();
    expect(parseAuthOrgNodes([{ ...node, id: '' }], 1)).toBeNull();
    expect(parseAuthOrgNodes({ rows: [node] }, 1)).toBeNull();
    expect(parseAuthOrgNodes(null, 0)).toBeNull();
  });
});

describe('dot-3347 buildUpdateAuthPayload', () => {
  it('payload đúng contract backend PList(orgList) + keyValue', () => {
    expect(buildUpdateAuthPayload(' app-1 ', ['org-1', ' org-2 '])).toEqual({
      keyValue: 'app-1',
      orgList: ['org-1', 'org-2'],
    });
  });

  it('rỗng/thiếu ứng dụng/trùng Id -> null (domain gốc ném orgList rỗng)', () => {
    expect(buildUpdateAuthPayload('app-1', [])).toBeNull();
    expect(buildUpdateAuthPayload(' ', ['org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', ['org-1', 'org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', [' '])).toBeNull();
  });
});

describe('dot-3347 wiring trang Cơ sở của ứng dụng', () => {
  it('allowlist đủ 4 action gốc; trang gắn AppOrgAuthClient', () => {
    expect(BASE_READ_ACTIONS['Application_GetGridJson']).toBe('paged');
    expect(BASE_READ_ACTIONS['Organize_GetAuthOrganizeList']).toBe('rows');
    expect(BASE_WRITE_ACTIONS['Application_UpdateAuthOrganizeList']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Application_AuthAllOrganize']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Application_AuthCancelAllOrganize']).toBe('ack');
    const page = readFileSync('src/app/ung-dung/co-so/page.tsx', 'utf8');
    expect(page).toContain('AppOrgAuthClient');
    const client = readFileSync('src/components/AppOrgAuthClient.tsx', 'utf8');
    expect(client).toContain("bffGet('Organize_GetAuthOrganizeList', { appid: id })");
    expect(client).toContain("'Application_UpdateAuthOrganizeList'");
    expect(client).toContain('body?.ok !== true');
    expect(client).toContain('Hủy tất cả');
  });
});
