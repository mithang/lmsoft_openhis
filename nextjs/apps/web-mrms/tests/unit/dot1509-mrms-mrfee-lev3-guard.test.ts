import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  mrfeeCode2WithoutCode1,
  mrfeeLev3Demotion,
  mrfeeLev3DemotionMessage,
  mrfeeOldLev3Signal,
} from '../../src/lib/mrfee-lev-guard';
import { prefillContextFromRow } from '../../src/lib/mrms-prefill-id';

// dot-1509: residual dot-1484 — sua ban ghi MrFee Lev3 ma code1 co +
// code2 trong thi backend ha Lev2 im lang. Goc: MrFee/Index.cshtml
// btn_edit :112-114 id3 -> keyValue=id3, index=3; MrFee/Form.cshtml
// :62-65 nap san code1+code2 cho Lev3, :22-24 dropdown code2 co option
// trong, AcceptClick :110-122 khong chan/canh bao khi xoa code2 (UI goc
// CHO PHEP ha cap im lang); MrFeeRepo.SubmitForm sua :104-108 code1 co
// + code2 null -> Lev=2, ParentCode=code1, :124-148 tinh lai px/Code.
// Next.js chi canh bao tuong minh trong confirm (khong chan cung,
// payload khong doi). Tin hieu Lev3 cu chac chan duy nhat: dong luoi da
// chon co id3 trung Id dien san + code2 cu; go tay keyValue khong co
// tin hieu thi khong doan (gioi han ghi trong note trang phi + report).
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const parity = read('src/components/MrmsParity.tsx');
const phi = read('src/app/danh-muc/phi/page.tsx');

const oldLev3 = { keyValue: 'ID3', oldCode2: '0102' };

describe('dot-1509 tin hieu ban ghi cu Lev3 tu dong luoi', () => {
  it('id3 trung Id dien san + code2 cu co -> tin hieu Lev3', () => {
    expect(mrfeeOldLev3Signal(
      { channel: 'mrms-phi', id: 'ID3', context: { id3: 'ID3', code2: '0102' } },
      'ID3',
    )).toEqual(oldLev3);
  });

  it('Id lay tu id2/id1 (context khong co id3) -> khong tin hieu', () => {
    expect(mrfeeOldLev3Signal(
      { channel: 'mrms-phi', id: 'ID2', context: { code2: '0102' } },
      'ID2',
    )).toBeNull();
    expect(mrfeeOldLev3Signal(
      { channel: 'mrms-phi', id: 'ID1', context: {} },
      'ID1',
    )).toBeNull();
  });

  it('id3 khac Id dien san / code2 cu trong / detail la -> khong doan', () => {
    expect(mrfeeOldLev3Signal(
      { id: 'ID2', context: { id3: 'ID3', code2: '0102' } }, 'ID2',
    )).toBeNull();
    expect(mrfeeOldLev3Signal(
      { id: 'ID3', context: { id3: 'ID3', code2: '  ' } }, 'ID3',
    )).toBeNull();
    expect(mrfeeOldLev3Signal({ id: 'ID3' }, 'ID3')).toBeNull();
    expect(mrfeeOldLev3Signal(null, 'ID3')).toBeNull();
    expect(mrfeeOldLev3Signal(
      { id: 'ID3', context: { id3: 3, code2: '0102' } }, 'ID3',
    )).toBeNull();
  });

  it('context chi lay key trang khai, bo gia tri trong, khong lo key khac', () => {
    expect(prefillContextFromRow(
      { id1: 'A', id2: 'B', id3: 'C', code2: '0102', name3: 'Ten cap 3' },
      ['id3', 'code2'],
    )).toEqual({ id3: 'C', code2: '0102' });
    expect(prefillContextFromRow(
      { id3: null, code2: '0102' }, ['id3', 'code2'],
    )).toEqual({ code2: '0102' });
    expect(prefillContextFromRow({ id3: null, code2: '' }, ['id3', 'code2'])).toBeUndefined();
    expect(prefillContextFromRow({ id3: 'C' }, undefined)).toBeUndefined();
    expect(prefillContextFromRow({ id3: 'C' }, [])).toBeUndefined();
  });
});

describe('dot-1509 canh bao ha Lev3 -> Lev2', () => {
  it('sua dung ban ghi Lev3, code1 co + code2 trong -> canh bao', () => {
    expect(mrfeeLev3Demotion(
      { keyValue: 'ID3', code1: '01', code2: '' }, oldLev3,
    )).toBe(true);
    expect(mrfeeLev3Demotion(
      { keyValue: ' ID3 ', code1: '01', code2: '   ' }, oldLev3,
    )).toBe(true);
  });

  it('to hop hop le khac khong canh bao dot-1509', () => {
    // Giu Lev3: code2 con (ke ca doi nhom cha cap 2).
    expect(mrfeeLev3Demotion(
      { keyValue: 'ID3', code1: '01', code2: '0102' }, oldLev3,
    )).toBe(false);
    // Ca hai trong: canh bao dot-1404 ha Lev1, khong phai dot-1509.
    expect(mrfeeLev3Demotion(
      { keyValue: 'ID3', code1: '', code2: '' }, oldLev3,
    )).toBe(false);
    // code1 trong + code2 co: guard chan dot-1484 giu nguyen.
    const blocked = { keyValue: 'ID3', code1: '', code2: '0102' };
    expect(mrfeeLev3Demotion(blocked, oldLev3)).toBe(false);
    expect(mrfeeCode2WithoutCode1(blocked)).toBe(true);
    // Them moi / keyValue khac Id da chon / khong tin hieu (go tay):
    // khong biet cap cu -> khong canh bao, khong doan.
    expect(mrfeeLev3Demotion(
      { keyValue: '', code1: '01', code2: '' }, oldLev3,
    )).toBe(false);
    expect(mrfeeLev3Demotion(
      { keyValue: 'ID-KHAC', code1: '01', code2: '' }, oldLev3,
    )).toBe(false);
    expect(mrfeeLev3Demotion(
      { keyValue: 'ID3', code1: '01', code2: '' }, null,
    )).toBe(false);
  });

  it('message noi ro ha cap 2, ma cap 2 cu, tinh lai ma, cach giu cap 3', () => {
    const msg = mrfeeLev3DemotionMessage('0102');
    expect(msg).toContain('loại phí cấp 3');
    expect(msg).toContain('0102');
    expect(msg).toContain('hạ xuống cấp 2');
    expect(msg).toContain('tính lại mã');
    expect(msg).toContain('Điền lại Nhóm thu phí cấp 2 nếu muốn giữ cấp 3');
  });
});

describe('dot-1509 wiring ParityWriteForm + trang phi', () => {
  it('luoi phi khai context id3/code2, note ghi gioi han go tay', () => {
    expect(phi).toContain("prefillContextKeys={['id3', 'code2']}");
    expect(phi).toContain('cảnh báo hạ xuống cấp 2 trước khi lưu');
    expect(phi).toContain('gõ tay Mã bản ghi mà không chọn dòng thì hệ thống không biết cấp cũ');
  });

  it('canh bao trong confirm truoc khi gui, khong chan cung setError', () => {
    expect(parity).toContain("props.wrapKind === 'mrfee' && mrfeeLev3Demotion(values, mrfeeOldLev3)");
    expect(parity).toContain('mrfeeLev3DemotionMessage(mrfeeOldLev3.oldCode2)');
    expect(parity.indexOf('mrfeeLev3Demotion(values, mrfeeOldLev3)'))
      .toBeLessThan(parity.indexOf('window.confirm(confirmMsg)'));
    expect(parity).not.toContain('setError(mrfeeLev3DemotionMessage');
    // Chon dong cap 1/2 reset tin hieu; gui thanh cong xoa tin hieu.
    expect(parity).toContain("if (wrapKind === 'mrfee') setMrfeeOldLev3(mrfeeOldLev3Signal(detail, id));");
    expect(parity.indexOf('setMrfeeOldLev3(null);'))
      .toBeGreaterThan(parity.indexOf('await callParity(props.endpoint, params)'));
  });

  it('payload mrfee + guard dot-1484 + canh bao dot-1404 giu nguyen', () => {
    expect(parity).toContain('entity: { code1: v.code1 || null, code2: v.code2 || null, name: v.Name, ShortCode: v.ShortCode || null }');
    expect(parity).toContain("props.wrapKind === 'mrfee' && mrfeeCode2WithoutCode1(values)");
    expect(parity).toContain('setError(MRFEE_CODE2_WITHOUT_CODE1_MESSAGE); return;');
    expect(parity).toContain('chuyển thành nhóm cấp 1 và được tính lại mã');
    expect(phi).toContain('để trống cấp 1 mà có cấp 2 sẽ bị chặn');
    expect(phi).toContain('để trống cả hai sẽ chuyển loại phí thành nhóm cấp 1');
  });
});
