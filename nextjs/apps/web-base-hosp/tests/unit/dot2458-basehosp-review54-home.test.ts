import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeVisitNum } from '@/lib/visit-num';
import { parseNoticeRecipients } from '@/lib/notice';

/**
 * dot-2458 review54 slice Home (A077/A079/A080/A081/A083):
 * - VisitNumBO spec: List<VO{int? num}> x2, SQL f_split 12 thang
 *   isnull(num,0); null BO duy nhat la root. Payload lech spec tung
 *   bi nuot thanh 0 gia / hasData gia tren bieu do trang chu.
 * - NoticeModel.user tach dau phay o backend (Split(','), FindUser
 *   khop nguyen van): " , ," / "000000,,0376" / "000000, 0376" tung
 *   qua BFF va backend tra SUCCESS du khong ai nhan duoc.
 * - UserOrgChoose: trang tung ghi cung "chi tra 1 co so, khong ma"
 *   (probe dot-124) — upstream doi thi trang noi sai; ghi chu phai
 *   theo du lieu that. Menu nhanh Default.cshtml 5 muc goc thieu han.
 */
const ok = { OutpatientList: [{ num: 3 }, { num: null }], InpatientList: [{ num: 1 }] };

describe('dot-2458 normalizeVisitNum fail-closed theo VisitNumBO', () => {
  it('hop le: dem 0 thang thieu, num null -> 0, tong dung', () => {
    const d = normalizeVisitNum(ok);
    expect(d.hasData).toBe(true);
    expect(d.months).toHaveLength(12);
    expect(d.outpatientTotal).toBe(3);
    expect(d.inpatientTotal).toBe(1);
  });
  it('null (root) -> hasData false; raw rac khac -> throw, khong gia root/0', () => {
    expect(normalizeVisitNum(null).hasData).toBe(false);
    for (const bad of [undefined, [], 'x', 5, true]) {
      expect(() => normalizeVisitNum(bad)).toThrow();
    }
  });
  it('list thieu/null/khong-phai-mang/>12 -> throw (SQL goc dung 12 dong)', () => {
    for (const bad of [
      {},
      { OutpatientList: [{ num: 1 }] },
      { OutpatientList: null, InpatientList: [] },
      { OutpatientList: 'x', InpatientList: [] },
      { OutpatientList: Array.from({ length: 13 }, () => ({ num: 1 })), InpatientList: [] },
      // Pascal co mat nhung hong thi khong lui camel tot de che loi
      { OutpatientList: 'x', outpatientList: [{ num: 9 }], InpatientList: [] },
    ]) {
      expect(() => normalizeVisitNum(bad)).toThrow();
    }
  });
  it('item/num lech int? -> throw: null item, so tran, chuoi, le, am, bool, thieu num', () => {
    for (const item of [null, 5, 'x', [1], {}, { num: '12' }, { num: 1.5 }, { num: -1 }, { num: true }, { num: Number.NaN }, { num: 2147483648 }]) {
      expect(() => normalizeVisitNum({ OutpatientList: [item], InpatientList: [] })).toThrow();
    }
  });
  it('camelCase khi Pascal vang mat van nhan', () => {
    const d = normalizeVisitNum({ outpatientList: [{ num: 2 }], inpatientList: [] });
    expect(d.outpatientTotal).toBe(2);
  });
});

describe('dot-2458 parseNoticeRecipients (NoticeModel.user Split phay)', () => {
  it('chuan hoa: trim tung ma, bo trung, noi phay', () => {
    expect(parseNoticeRecipients('000000')).toBe('000000');
    expect(parseNoticeRecipients(' 000000 , 0376 ')).toBe('000000,0376');
    expect(parseNoticeRecipients('000000,000000')).toBe('000000');
  });
  it('rong/segment rong/sai kieu -> null (khong gui thanh cong gia)', () => {
    for (const bad of ['', '   ', ',', ' , , ', '000000,,0376', ',000000', '000000,', null, undefined, 5, ['000000'], {}]) {
      expect(parseNoticeRecipients(bad)).toBeNull();
    }
  });
  it('route dung helper + msgid sai kieu -> 400, khong bo lang', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/hosp/notice/route.ts'), 'utf8');
    expect(route).toContain('parseNoticeRecipients(body?.user)');
    expect(route).toContain("body.msgid !== undefined && typeof body.msgid !== 'string'");
  });
});

describe('dot-2458 Home/Default + UserOrgChoose nhan/layout goc', () => {
  it('trang chu co Menu nhanh 5 muc goc, khong link gia', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    for (const label of ['Menu nhanh', 'Ghi nợ ngoại trú', 'Hoàn phí ngoại trú', 'Ghi nợ nội trú', 'Thực hiện ghi nợ nội trú', 'Hoàn phí nội trú']) {
      expect(page).toContain(label);
    }
    expect(page).toContain('data-testid="home-quick-menu"');
  });
  it('chon-co-so khong ghi cung 1 co so/khong ma; ghi chu theo du lieu that o client', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/chon-co-so/page.tsx'), 'utf8');
    expect(page).not.toContain('chỉ trả 1 cơ sở');
    const client = readFileSync(join(process.cwd(), 'src/components/OrgsClient.tsx'), 'utf8');
    expect(client).toContain('data-testid="orgs-switch-note"');
    expect(client).toContain('orgs.some((o) => !o.organizeId)');
    // key dong trung ten/ma rong khong con trung nhau
    expect(client).toContain('getRowKey={(r: Org, i: number)');
  });
});
