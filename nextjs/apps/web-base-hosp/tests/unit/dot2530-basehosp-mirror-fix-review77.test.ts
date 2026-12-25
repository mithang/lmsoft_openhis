import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { validateOrganizeSubmit } from '@/lib/organize-submit';
import { validateSysDiagnosisRead } from '@/lib/sys-diagnosis-read';

/**
 * dot-2530 review vòng 77 slice 3 (X-31 residual, ma trận
 * mirror dot-2527): hai lệch thân mirror tự sửa được.
 *
 * 1) SysDiagnosis_GetGridJson/GetFormJson: Areas
 *    (pagination, keyword) đọc danh mục dùng chung
 *    GetCommonPagintionList; Controllers (pagination, keyword,
 *    organizeId) lọc theo tổ chức, không phải cơ sở y tế thì
 *    lưới rỗng. HOSP.API đã gộp đúng hai nhánh theo
 *    ScopeOrg/Org phiên (client không chọn tổ chức), nhưng BFF
 *    chưa có validator đọc cho hai action này (Surgery đã có
 *    dot-2509, SysTCMSyndrome dot-2502): gọi thẳng /api/base
 *    gửi organizeId/field lạ lên upstream, keyword alias lệch
 *    nhau ưu tiên lặng lẽ, page/rows rác ép thầm, GetFormJson
 *    thiếu/lệch khóa trả row null giả như không có bản ghi.
 *    Ép fail-closed chỉ giữ tham số gốc (+ orgScope BFF cấp).
 *
 * 2) Organize_SubmitForm: Areas chuẩn hóa ParentId "&nbsp;"
 *    (placeholder cây chọn cấp trên) thành null = tổ chức cấp
 *    cao nhất; bản gộp theo Controllers bắt buộc cơ sở cấp
 *    trên. BFF hiện nhận "&nbsp;" như mã cấp trên thật, API
 *    IsNullOrWhiteSpace cũng không chặn, ghi Sys_Organize với
 *    ParentId rác. Placeholder phải bị chặn như chưa chọn.
 */
describe('dot-2530 SysDiagnosis read (mirror GetGridJson/GetFormJson)', () => {
  it('lưới hợp lệ: giữ keyword/page/rows chuẩn hóa, bỏ field lạ + organizeId client', () => {
    const payload: Record<string, unknown> = {
      keyword: '  tim mach ',
      page: '2',
      rows: 20,
      organizeId: 'org-khac',
      OrganizeId: '*',
      sidx: 'id desc',
      zt: '1',
      orgScope: '*',
    };
    expect(
      validateSysDiagnosisRead('SysDiagnosis_GetGridJson', payload),
    ).toBeNull();
    expect(payload).toEqual({
      keyword: 'tim mach',
      page: 2,
      rows: 20,
      orgScope: '*',
    });
  });

  it('keyword alias nhất quán gộp một, lệch nhau/lệch dạng chặn', () => {
    const ok: Record<string, unknown> = { keyword: 'A00', key: ' A00 ' };
    expect(validateSysDiagnosisRead('SysDiagnosis_GetGridJson', ok)).toBeNull();
    expect(ok).toEqual({ keyword: 'A00' });

    expect(
      validateSysDiagnosisRead('SysDiagnosis_GetGridJson', {
        keyword: 'A00',
        keyWord: 'B00',
      }),
    ).toBe('Từ khóa tìm kiếm không hợp lệ');
    expect(
      validateSysDiagnosisRead('SysDiagnosis_GetGridJson', { keyword: ['A00'] }),
    ).toBe('Từ khóa tìm kiếm không hợp lệ');
    expect(
      validateSysDiagnosisRead('SysDiagnosis_GetGridJson', {
        keyword: 'x'.repeat(201),
      }),
    ).toBe('Từ khóa tìm kiếm không hợp lệ');
  });

  it('page/rows rác, ngoài khoảng, alias lệch chặn; vắng mặt qua nguyên', () => {
    expect(validateSysDiagnosisRead('SysDiagnosis_GetGridJson', {})).toBeNull();
    for (const bad of [
      { page: 0 },
      { page: 'x' },
      { page: 1.5 },
      { rows: 0 },
      { rows: 501 },
      { rows: [20] },
      { page: 1, Page: 2 },
    ]) {
      expect(
        validateSysDiagnosisRead('SysDiagnosis_GetGridJson', { ...bad }),
      ).toBe('Tham số phân trang không hợp lệ');
    }
  });

  it('form: khóa nguyên dương nhất quán gộp keyValue, thiếu/lệch/âm chặn', () => {
    const ok: Record<string, unknown> = { keyValue: '12', id: 12, foo: 1 };
    expect(
      validateSysDiagnosisRead('SysDiagnosis_GetFormJson', ok),
    ).toBeNull();
    expect(ok).toEqual({ keyValue: 12 });

    for (const bad of [
      {},
      { keyValue: '' },
      { keyValue: 0 },
      { keyValue: -3 },
      { keyValue: 'x' },
      { keyValue: 12, id: 13 },
      { keyValue: [12] },
    ]) {
      expect(
        validateSysDiagnosisRead('SysDiagnosis_GetFormJson', { ...bad }),
      ).toBe('Bản ghi chẩn đoán không hợp lệ');
    }
  });

  it('action khác không đụng payload', () => {
    const payload: Record<string, unknown> = { keyword: ['x'] };
    expect(
      validateSysDiagnosisRead('SysDiagnosis_SurgeryGetGridJson', payload),
    ).toBeNull();
    expect(payload).toEqual({ keyword: ['x'] });
  });

  it('BFF nối validator cho cả hai action', () => {
    const bff = readFileSync(join(process.cwd(), 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain("from './sys-diagnosis-read'");
    expect(bff).toContain("action === 'SysDiagnosis_GetGridJson'");
    expect(bff).toContain("action === 'SysDiagnosis_GetFormJson'");
    expect(bff).toContain('validateSysDiagnosisRead(action, payload)');
  });
});

describe('dot-2530 Organize_SubmitForm ParentId placeholder', () => {
  const baseEntity = {
    Name: 'Benh vien A',
    Code: 'BVA',
    CategoryCode: 'BV',
    TelePhone: '0900000000',
    Address: 'Dia chi',
  };

  it('ParentId "&nbsp;" (kể cả khoảng trắng bao quanh) bị chặn như chưa chọn cấp trên', () => {
    for (const parentId of ['&nbsp;', '  &nbsp;  ', '&NBSP;']) {
      expect(
        validateOrganizeSubmit({
          entity: { ...baseEntity, ParentId: parentId },
        }),
      ).toBe('Vui lòng chọn cơ sở cấp trên');
    }
  });

  it('ParentId thật qua nguyên, sửa vắng ParentId giữ overlay cũ', () => {
    const create: Record<string, unknown> = {
      entity: { ...baseEntity, ParentId: ' org-top ' },
    };
    expect(validateOrganizeSubmit(create)).toBeNull();
    expect(
      (create.entity as Record<string, unknown>).ParentId,
    ).toBe('org-top');

    expect(
      validateOrganizeSubmit({
        keyValue: 'org-1',
        entity: { Name: 'Ten moi' },
      }),
    ).toBeNull();
    // Sửa mà gửi placeholder tường minh cũng chặn, không ghi rác.
    expect(
      validateOrganizeSubmit({
        keyValue: 'org-1',
        entity: { ParentId: '&nbsp;' },
      }),
    ).toBe('Vui lòng chọn cơ sở cấp trên');
  });
});

describe('dot-2530 ma trận mirror cập nhật', () => {
  it('docs ghi nhận hai lệch đã xử lý ở vòng 77', () => {
    const doc = readFileSync(
      join(process.cwd(), 'docs/mirror-controllers-matrix.md'),
      'utf8',
    );
    expect(doc).toContain('dot-2530');
    expect(doc).toContain('SysDiagnosis_GetGridJson');
    expect(doc).toContain('&nbsp;');
  });
});
