import { describe, expect, it } from 'vitest';
import { AuthOrgNodesSchema, baseRowsSchemaForAction } from '@/lib/base-api';

/**
 * Vòng 61 S1 web-base-web, nền V2.2 45e64ca5b — residual vòng
 * 58: parser phía giao diện (app-org-auth) đã so trùng mã cơ
 * sở/ứng dụng theo khóa hạ thường, nhưng AuthOrgNodesSchema
 * phía BFF vẫn so đúng từng ký tự. Hai dòng cơ sở chỉ khác
 * hoa-thường ('ORG-1'/'org-1') qua BFF thành hai cơ sở riêng
 * biệt rồi mới bị giao diện chặn, trong khi phía gốc so Id
 * không phân biệt hoa-thường (SQL Server theo collation,
 * domain UpdateAuthOrganizeList đếm bằng Distinct
 * OrdinalIgnoreCase) và lưới ứng dụng phía BFF
 * (catalogGridRowsSchema) đã chặn trùng Id hạ thường.
 *
 * Quy trình: Planning (đối chiếu vòng 16/19/58, không lặp
 * việc) → Review (senior tự duyệt: chỉ khóa so trùng của
 * AuthOrgNodesSchema lệch đồng bộ) → Development (test đỏ
 * trước, sửa tối thiểu fail-closed, không gộp/làm mất dòng)
 * → Testing (targeted vitest + tsc, không build, không đăng
 * nhập thật) → Review (đọc lại diff, tiếng Việt đủ dấu) →
 * Publishing (chỉ commit branch slice, không merge/push).
 */

function authNode(id: string, checkstate: number) {
  return {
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
  };
}

describe('vòng 61 S1 — AuthOrgNodesSchema khóa hạ thường đồng bộ vòng 58', () => {
  it('trùng mã cơ sở chỉ khác hoa-thường -> fail-closed, không gộp thành một', () => {
    expect(
      AuthOrgNodesSchema.safeParse([authNode('ORG-1', 1), authNode('org-1', 0)])
        .success,
    ).toBe(false);
    expect(
      AuthOrgNodesSchema.safeParse([authNode('org-1', 0), authNode('Org-1', 1)])
        .success,
    ).toBe(false);
    // Khác cả khoảng trắng bao lẫn hoa-thường vẫn là một danh tính.
    expect(
      AuthOrgNodesSchema.safeParse([authNode('ORG-1', 1), authNode(' org-1 ', 0)])
        .success,
    ).toBe(false);
  });

  it('mã khác nhau thật giữ nguyên văn, checkstate 0 và trường null thật không mất', () => {
    const nodes = [authNode('ORG-1', 1), authNode('org-2', 0)];
    const parsed = AuthOrgNodesSchema.safeParse(nodes);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual(nodes);
      expect(parsed.data[1].checkstate).toBe(0);
      expect(parsed.data[1].value).toBeNull();
      expect(parsed.data[1].text).toBe('Cơ sở org-2');
    }
  });

  it('rỗng thật giữ nguyên và action ủy quyền vẫn chọn đúng schema', () => {
    expect(AuthOrgNodesSchema.parse([])).toEqual([]);
    expect(baseRowsSchemaForAction('Organize_GetAuthOrganizeList')).toBe(
      AuthOrgNodesSchema,
    );
  });

  it('chốt cũ vẫn kín: trùng đúng ký tự, mã trắng, dấu *, Infinity/NaN', () => {
    expect(
      AuthOrgNodesSchema.safeParse([authNode('ORG-1', 1), authNode('ORG-1', 0)])
        .success,
    ).toBe(false);
    for (const bad of ['  ', '*', 'Infinity', '-Infinity', 'NaN']) {
      expect(AuthOrgNodesSchema.safeParse([authNode(bad, 0)]).success, bad).toBe(
        false,
      );
    }
  });
});
