import { describe, expect, it } from 'vitest';
import {
  authCheckstateMatches,
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
  savedAuthCount,
  type AuthOrgNode,
} from '@/lib/app-org-auth';

/**
 * Vòng 58 S1b web-base-web, nền V2.2 0e6de25e3 — rà soát
 * session/auth, phạm vi lib/session.ts, lib/app-org-auth.ts và
 * middleware.ts (không merge/push, parent tích hợp).
 *
 * Quy trình: (1) Planning — đọc ba file trong phạm vi, đối
 * chiếu test khóa các vòng 14/16/18/19 (ủy quyền cơ sở) và
 * vòng 54–57 (session/CSRF) để không lặp việc; (2) Review —
 * senior tự duyệt: ký cookie/trần tuyệt đối/CSRF/redirect đã
 * kín các vòng trước, khuyết thật còn ở cách nhận diện trùng
 * mã danh tính trong ủy quyền cơ sở; (3) Development — test
 * đỏ trước, sửa tối thiểu fail-closed; (4) Testing — targeted
 * + hồi quy ủy quyền cơ sở + tsc targeted, không build, không
 * đăng nhập thật; (5) Review — đọc lại diff, tiếng Việt có
 * dấu; (6) Publishing — chỉ commit branch slice, không
 * merge/push.
 *
 * Khuyết thật: mã ứng dụng/cơ sở phía gốc được so không phân
 * biệt hoa-thường — SQL Server đối chiếu Id theo collation
 * không phân biệt hoa-thường, domain
 * SysApplicationDmnService.UpdateAuthOrganizeList tự đếm số
 * cơ sở yêu cầu bằng Distinct(OrdinalIgnoreCase), và schema
 * lưới phía BFF (catalogGridRowsSchema, vòng 53–55) cũng chặn
 * trùng khóa chính theo khóa đã cắt khoảng trắng + hạ thường.
 * Nhưng parser phía giao diện (app-org-auth) vẫn so trùng
 * đúng từng ký tự: hai dòng Id chỉ khác hoa-thường
 * ('APP-1'/'app-1', 'ORG-1'/'org-1') qua thành hai ứng
 * dụng/cơ sở riêng biệt để chọn và tích, payload lưu gửi cả
 * hai mã của cùng một cơ sở xuống backend, số đếm "đã ủy
 * quyền" đếm một cơ sở thành hai, và đối chiếu checkstate
 * sau ghi coi biến thể hoa-thường của cùng cơ sở là hai mã
 * khác nhau. Nay mọi chốt trùng mã trong file này dùng khóa
 * danh tính đã hạ thường như phía gốc/BFF: trùng biến thể
 * hoa-thường là dữ liệu lệch -> null/false fail-closed, mã
 * khác nhau thật và hình dạng hợp lệ cũ giữ nguyên.
 */

const orgNode = (id: string, checked: boolean): AuthOrgNode => ({
  id,
  name: `Cơ sở ${id}`,
  code: null,
  checked,
});

describe('vòng 58 S1b — trùng mã ứng dụng/cơ sở khác hoa-thường là một danh tính', () => {
  it('danh sách ứng dụng trùng Id chỉ khác hoa-thường -> null, không hiện hai ứng dụng giả', () => {
    expect(
      parseApplicationOptions(
        {
          rows: [
            { Id: 'APP-1', Name: 'Ứng dụng một', Host: null, zt: '1' },
            { Id: 'app-1', Name: 'Ứng dụng một (biến thể)', Host: null, zt: '1' },
          ],
          total: 2,
          page: 1,
          records: 2,
        },
        2,
      ),
    ).toBeNull();
    // Mã khác nhau thật vẫn qua như cũ.
    expect(
      parseApplicationOptions(
        [
          { Id: 'APP-1', Name: 'Ứng dụng một', Host: null, zt: '1' },
          { Id: 'APP-2', Name: 'Ứng dụng hai', Host: null, zt: '1' },
        ],
        2,
      )?.map((a) => a.id),
    ).toEqual(['APP-1', 'APP-2']);
  });

  it('cây cơ sở trùng Id chỉ khác hoa-thường -> null, không tích một cơ sở thành hai', () => {
    const node = (id: string, checkstate: number) => ({
      id,
      text: `Cơ sở ${id}`,
      value: null,
      parentId: null,
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    });
    expect(parseAuthOrgNodes([node('ORG-1', 1), node('org-1', 0)], 2)).toBeNull();
    expect(parseAuthOrgNodes([node('ORG-1', 1), node('ORG-2', 0)], 2)).toEqual([
      { id: 'ORG-1', name: 'Cơ sở ORG-1', code: null, checked: true },
      { id: 'ORG-2', name: 'Cơ sở ORG-2', code: null, checked: false },
    ]);
  });

  it('payload lưu chứa hai biến thể hoa-thường của cùng cơ sở -> null, không gửi trùng xuống backend', () => {
    expect(buildUpdateAuthPayload('app-1', ['ORG-1', 'org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', [' ORG-1 ', 'org-2'])).toEqual({
      keyValue: 'app-1',
      orgList: ['ORG-1', 'org-2'],
    });
  });

  it('số đếm đã ủy quyền đếm mỗi cơ sở một lần, mã xấu không thành cơ sở đã ủy quyền', () => {
    expect(
      savedAuthCount([
        orgNode('ORG-1', true),
        orgNode('org-1', true),
        orgNode('ORG-2', true),
        orgNode('ORG-3', false),
        orgNode('*', true),
      ]),
    ).toBe(2);
    expect(savedAuthCount([])).toBe(0);
  });

  it('đối chiếu checkstate: node/orgList trùng biến thể hoa-thường -> lệch; cùng cơ sở khác hoa-thường vẫn khớp', () => {
    const nodes = [orgNode('org-1', true), orgNode('org-2', false)];
    // Backend đọc lại cùng cơ sở với hoa-thường khác vẫn là khớp thật.
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, ['ORG-1']),
    ).toBe(true);
    // Hai node cùng một cơ sở (khác hoa-thường) là dữ liệu đọc lại lệch.
    expect(
      authCheckstateMatches('Application_AuthAllOrganize', [
        orgNode('ORG-1', true),
        orgNode('org-1', true),
      ]),
    ).toBe(false);
    // Danh sách đã gửi chứa hai biến thể của cùng cơ sở là lệch,
    // không khớp giả theo số lượng.
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, [
        'org-1',
        'ORG-1',
      ]),
    ).toBe(false);
    // Hành vi cũ giữ nguyên.
    expect(authCheckstateMatches('Application_AuthAllOrganize', nodes)).toBe(false);
    expect(
      authCheckstateMatches('Application_AuthCancelAllOrganize', [
        orgNode('org-1', false),
      ]),
    ).toBe(true);
  });
});
