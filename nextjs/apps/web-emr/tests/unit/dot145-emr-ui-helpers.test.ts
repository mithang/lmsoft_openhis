import { describe, expect, it } from 'vitest';
import {
  applyEntityEdits, fieldText, formatSegments, getField, htmlToText, parseSegments,
  pickColumns, rowKeyValue, sanitizeRecordHtml, scalarEntries, textToHtml,
} from '@/lib/emr-ui-helpers';

describe('dot-145 — helper UI EMR', () => {
  it('getField/fieldText không phân biệt hoa/thường, bỏ giá trị rỗng', () => {
    const row = { Zyh: '01000', Xm: '', xm2: 'An' };
    expect(getField(row, ['zyh'])).toBe('01000');
    expect(fieldText(row, ['xm', 'xm2'])).toBe('An');
    expect(fieldText(row, ['khong-co'])).toBe('');
    expect(rowKeyValue({ BlId: 'b1', Id: 'x' })).toBe('x');
    expect(rowKeyValue({ blid: 'b1' })).toBe('b1');
  });

  it('pickColumns ưu tiên cột khai trước, bỏ object lồng, giới hạn số cột', () => {
    const rows = [
      { zyh: '1', xm: 'An', nested: { a: 1 }, extra1: 'e', extra2: 'f' },
      { zyh: '2', xm: 'Bình', nested: { a: 2 }, extra1: 'g', extra2: 'h' },
    ];
    expect(pickColumns(rows, ['xm', 'zyh'], 3)).toEqual(['xm', 'zyh', 'extra1']);
    expect(pickColumns([], ['a', 'b'], 8)).toEqual(['a', 'b']);
  });

  it('scalarEntries chỉ lấy trường vô hướng', () => {
    expect(scalarEntries({ a: 1, b: null, c: { x: 1 }, d: [1], e: 's' })).toEqual([
      ['a', '1'], ['b', ''], ['e', 's'],
    ]);
  });

  it('applyEntityEdits giữ trường lồng, ép lại số/bool theo kiểu gốc', () => {
    const orig = { px: 1, zt: true, name: 'cũ', nested: { keep: 1 } };
    const out = applyEntityEdits(orig, { px: '5', zt: 'false', name: 'mới', added: 'x' });
    expect(out).toEqual({ px: 5, zt: false, name: 'mới', nested: { keep: 1 }, added: 'x' });
    expect(applyEntityEdits({ px: 1 }, { px: 'không-phải-số' }).px).toBe('không-phải-số');
    expect(applyEntityEdits({ px: 1 }, { px: '' })).toEqual({}); // dot-1446: xóa trắng số gốc -> bỏ field
  });

  it('parseSegments/formatSegments lượng vào/ra qua lại được (dot-1407: string[][] như DTO gốc)', () => {
    const text = 'Dịch truyền|500|ml|truyền tĩnh mạch\nNước uống|200|ml|uống';
    const segs = parseSegments(text);
    expect(segs).toEqual([
      ['Dịch truyền', '500', 'ml', 'truyền tĩnh mạch'],
      ['Nước uống', '200', 'ml', 'uống'],
    ]);
    // Dòng entity thật bl_hljl_srscl: mc|ml|dw|tj (vào) / ysxz (ra).
    expect(formatSegments([
      { mc: 'Dịch truyền', ml: '500', dw: 'ml', tj: 'truyền tĩnh mạch' },
      { mc: 'Nước tiểu', ml: '300', dw: 'ml', ysxz: 'vàng' },
    ])).toBe('Dịch truyền|500|ml|truyền tĩnh mạch\nNước tiểu|300|ml|vàng');
    expect(parseSegments('\n  \n')).toEqual([]);
  });

  it('sanitizeRecordHtml bỏ script/iframe/on*/javascript: nhưng giữ nội dung', () => {
    const dirty =
      '<p onclick="x()">Nội dung</p><script>alert(1)</script>' +
      '<iframe src="http://x"></iframe><a href="javascript:alert(1)">link</a>';
    const clean = sanitizeRecordHtml(dirty);
    expect(clean).toContain('Nội dung');
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('iframe');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
  });

  it('htmlToText/textToHtml qua lại, escape markup lạ', () => {
    expect(htmlToText('<p>Dòng 1<br/>Dòng 2</p><p>Đoạn 2</p>')).toBe('Dòng 1\nDòng 2\nĐoạn 2');
    expect(textToHtml('a < b\n\nc & d')).toBe('<p>a &lt; b</p><p>c &amp; d</p>');
  });
});
