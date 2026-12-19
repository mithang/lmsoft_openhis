/**
 * dot-1473 quét nhãn thô/tiếng Anh/vendor còn lại trên UI mobile hiển thị
 * (sau dot-1397/1409/1414/1469):
 * - Nhãn tĩnh: 0 tiếng Anh/vendor/CJK hiển thị (chỉ còn viết tắt nghiệp vụ
 *   BS/QC/BHYT, tên mô-đun CIS/PDS/..., tên sản phẩm và mã quyết F-API-01
 *   cố ý giữ; endpoint chỉ nằm trong props mapping, không render).
 * - Residual thật duy nhất: ô sao kê rỗng hiện trống và giá trị
 *   object/mảng hiện chuỗi máy thô "[object Object]" qua
 *   formatStatementValue (đường hiển thị duy nhất của màn Sao kê) —
 *   sửa về '—', chuỗi thường trim, mã tra cứu giữ nguyên.
 * Không chạm auth/token/F-API-01 strings dot-1455.
 */
import { formatStatementValue, statementLabel } from '../sett-api';

declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { recursive: boolean }) => string[];
};
declare const __dirname: string;

const fs = require('fs');
const read = (rel: string) => fs.readFileSync(`${__dirname}/${rel}`, 'utf8');

/** Bỏ comment để chỉ quét chuỗi có thể hiển thị (mapping/testID giữ nguyên). */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function shownSources(): { rel: string; src: string }[] {
  const root = `${__dirname}/../../..`;
  const out: { rel: string; src: string }[] = [];
  for (const dir of ['app', 'src/components', 'src/features']) {
    for (const name of fs.readdirSync(`${root}/${dir}`, { recursive: true })) {
      if (/\.(ts|tsx)$/.test(name) && !name.includes('__tests__')) {
        out.push({ rel: `${dir}/${name}`, src: stripComments(read(`../../../${dir}/${name}`)) });
      }
    }
  }
  for (const rel of ['blocked.ts', 'modules.ts', 'hospital-notices.ts', 'connection.ts']) {
    out.push({ rel: `src/lib/${rel}`, src: stripComments(read(`../${rel}`)) });
  }
  return out;
}

describe('dot-1473 nhãn thô còn lại mobile', () => {
  it('ô sao kê rỗng/toàn khoảng trắng -> —, không hiện trống', () => {
    expect(formatStatementValue('')).toBe('—');
    expect(formatStatementValue('   ')).toBe('—');
    expect(formatStatementValue(null)).toBe('—');
    expect(formatStatementValue(undefined)).toBe('—');
  });

  it('giá trị object/mảng -> —, không hiện chuỗi máy thô', () => {
    expect(formatStatementValue({})).toBe('—');
    expect(formatStatementValue({ OrderNo: 'ORD-1' })).toBe('—');
    expect(formatStatementValue([])).toBe('—');
    expect(formatStatementValue(['a', 'b'])).toBe('—');
    expect(formatStatementValue([1, 2])).toBe('—');
  });

  it('chuỗi thường trim; mã tra cứu/số/bool/ngày giữ hành vi cũ', () => {
    expect(formatStatementValue('  Tự chi trả  ')).toBe('Tự chi trả');
    expect(formatStatementValue('ORD-20241016-0001')).toBe('ORD-20241016-0001');
    expect(formatStatementValue('10000')).toBe('10000');
    expect(formatStatementValue(12500)).toBe('12.500');
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(false)).toBe('Không');
    expect(formatStatementValue('2024-10-16')).toBe('16/10/2024');
    expect(statementLabel('OrderNo')).toBe('Mã đơn');
    // Cột chưa biết nghĩa giữ tên gốc để đối chiếu (dot-1409), không đoán.
    expect(statementLabel('Extra')).toBe('Extra');
  });

  it('nhãn tĩnh hiển thị: 0 vendor/CJK/tiếng Anh làm nhãn', () => {
    for (const { rel, src } of shownSources()) {
      expect({ rel, hit: src.match(/Epic|Cerner|OpTime|SurgiNet|Newtouch|DCSoft/)?.[0] }).toEqual({
        rel,
        hit: undefined,
      });
      expect({ rel, hit: src.match(/[\u3400-\u9fff\uf900-\ufaff]/)?.[0] }).toEqual({ rel, hit: undefined });
      expect({
        rel,
        hit: src.match(
          /['">](Menu|Loading|Error|Success|Home|Profile|Settings|Search|Cancel|Save|Delete|Logout|Login)['"<]/,
        )?.[0],
      }).toEqual({ rel, hit: undefined });
    }
  });

  it('endpoint kỹ thuật chỉ là props mapping, không render ra UI', () => {
    const banner = stripComments(read('../../components/BlockedBanner.tsx'));
    expect(banner).not.toMatch(/\{\s*endpoint\s*\}/);
    const card = stripComments(read('../../components/StatusCard.tsx'));
    expect(card).not.toContain('probe.endpoint');
    // Consumer thật vẫn còn: nhãn chặn tiếng Việt + trạng thái probe.
    expect(banner).toContain('BLOCK_KIND_LABEL[kind]');
    expect(card).toContain('STATUS_TEXT[probe.status]');
  });
});
