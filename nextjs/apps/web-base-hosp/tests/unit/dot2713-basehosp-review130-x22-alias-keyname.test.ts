import { describe, expect, it } from 'vitest';
import { hasFoldedAliasKey, isBadKeyText } from '@/lib/alias-guard';
import { validateAuthOrganizeWrite } from '@/lib/auth-organize-submit';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateConsultWrite } from '@/lib/consult-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateDeleteFormWrite } from '@/lib/delete-form-submit';

/**
 * dot-2713 review130 slice5 X-22/X-23: residual sau dot-2706.
 * dot-2706 mở rộng tập ký tự ẩn/bidi/fullwidth ở phía GIÁ TRỊ
 * khóa/FK (isBadKeyText) nhưng phía TÊN KHÓA (hasFoldedAliasKey
 * alias-guard + 2 bản sao core/catalog strict) vẫn chỉ gỡ
 * zero-width 200B-200D/FEFF khi gấp tên: 'key\u2060Value'/
 * 'key\u202eValue'/'key\u00adValue'/'zt\ufe0f'/'Creator\u2066Code'
 * không khớp matchingKeys, không bị coi alias mơ hồ, nên bị cắt
 * lặng lẽ khi rebuild allowlist — sửa thành tạo mới, zt/FK ý
 * định mất, audit/identity alias biến mất (đúng defect
 * dot-2656/2659 nhưng với tập ký tự ẩn còn lại).
 * Đồng thời isBadKeyText chưa chặn ký tự hỏng/không thể tồn tại
 * trong khóa/FK: lone surrogate (JSON "\ud800" không cặp — họ
 * notice dot-2686/2703 đã coi là ký tự hỏng), U+FFFD (dấu vết
 * giải mã lỗi), noncharacter FDD0-FDEF/FFFE/FFFF và cuối mỗi
 * mặt phẳng (*FFFE/*FFFF) — mã như vậy không khớp FK thật nào
 * trong SQL, tạo quan hệ mồ côi/khóa sửa trỏ bản ghi không tồn
 * tại.
 * Planning/Review (senior tự approve): gấp tên khóa gỡ đúng tập
 * ẩn/control/lone-surrogate/noncharacter như phía giá trị
 * dot-2706; isBadKeyText 3 bản thêm lone surrogate/FFFD/
 * noncharacter. Không chặn dấu tiếng Việt/CJK (kể cả cặp
 * surrogate astral thật)/'*'/'-_.' legacy, khóa lạ không trùng
 * tên đã biết giữ hành vi cắt cũ, xóa-chủ-đích ''/[] giữ nguyên.
 */

const KNOWN = new Set(['keyvalue', 'zt', 'creatorcode']);

describe('dot-2713 X-22 tên khóa alias ẩn + khóa hỏng', () => {
  it('isBadKeyText chặn lone surrogate/FFFD/noncharacter, giữ mã sạch', () => {
    for (const bad of [
      'KS\ud80001', // lone high surrogate
      'KS\udc0001', // lone low surrogate
      'KS\ufffd01', // replacement char
      'KS\ufdd001', // noncharacter FDD0
      'KS\ufffe01',
      'KS\uffff01',
      'KS\u{1fffe}01', // cuối mặt phẳng 1
      'KS\u{10ffff}01', // cuối mặt phẳng 16
    ]) {
      expect(isBadKeyText(bad)).toBe(true);
    }
    for (const ok of ['KS01', 'BV-01_2.3', '*', 'MÃ01', 'KS\u{20000}01']) {
      expect(isBadKeyText(ok)).toBe(false);
    }
  });

  it('hasFoldedAliasKey gấp đủ tập ẩn/control/hỏng, giữ alias thật', () => {
    for (const key of [
      'key\u2060Value', // word joiner
      'key\u202eValue', // bidi override
      'key\u2066Value', // bidi isolate
      'key\u00adValue', // soft hyphen
      'key\u034fValue', // combining grapheme joiner
      'key\u061cValue', // arabic letter mark
      'key\u180eValue',
      'key\ufe0fValue', // variation selector
      'key\u{e0041}Value', // tag astral
      'key\ud800Value', // lone surrogate
      'key\u0001Value', // control C0
      'key\u0085Value', // control C1
      '\u2060zt',
      'Creator\u2066Code',
    ]) {
      expect(hasFoldedAliasKey({ [key]: 'x' }, KNOWN)).toBe(true);
    }
    // Alias hoa/thường thật + khóa lạ không trùng tên đã biết: giữ cũ.
    for (const key of ['keyValue', 'KEYVALUE', 'zt', 'unknownField']) {
      expect(hasFoldedAliasKey({ [key]: 'x' }, KNOWN)).toBe(false);
    }
    expect(hasFoldedAliasKey({ 'key\u2060Unknown': 'x' }, KNOWN)).toBe(false);
  });

  it('core/catalog strict: tên khóa ẩn bị chặn, sửa hợp lệ giữ', () => {
    const moduleEntity = { ModuleId: 'mod1', Code: 'BTN01', Name: 'Nut' };
    expect(
      validateCoreSubmitStrict('ModuleButton_SubmitForm', {
        'key\u2060Value': 'btn1',
        entity: { ...moduleEntity },
      }),
    ).not.toBeNull();
    expect(
      validateCoreSubmitStrict('ModuleButton_SubmitForm', {
        keyValue: 'btn1',
        entity: { ...moduleEntity },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('ModuleButton_SubmitForm', {
        entity: { ...moduleEntity, ModuleId: 'mod\ud8001' },
      }),
    ).not.toBeNull();

    const diagEntity = { zdmc: 'Chan doan', icd10: 'A01' };
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        'key\u00adValue': 'd1',
        entity: { ...diagEntity },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { ...diagEntity },
      }),
    ).toBeNull();
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { ...diagEntity, icd10: 'A\ufffd01' },
      }),
    ).not.toBeNull();
  });

  it('alias-guard consumers: tên khóa ẩn chặn, xóa [] chủ đích giữ', () => {
    const update = 'ModuleButton_UpdateAuthOrganizeList';
    expect(
      validateAuthOrganizeWrite(update, {
        'key\u2060Value': 'btn-1',
        orgList: [],
      }),
    ).not.toBeNull();
    // Xóa hết ủy quyền chủ đích [] với khóa sạch vẫn qua như gốc.
    expect(
      validateAuthOrganizeWrite(update, { keyValue: 'btn-1', orgList: [] }),
    ).toBeNull();

    expect(
      validateDeleteFormWrite('Role_DeleteForm', {
        'key\u202eValue': 'role1',
      }),
    ).not.toBeNull();
    expect(
      validateDeleteFormWrite('Role_DeleteForm', { keyValue: 'role1' }),
    ).toBeNull();

    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        'ks\u2060Code': 'KS01',
        expert: 'gh1',
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS\udc0001',
        expert: 'gh1',
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: 'gh1,gh2',
      }),
    ).toBeNull();
  });
});
