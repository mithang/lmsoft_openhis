import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isUnknownChangedSelect,
  staticSelectOptions,
  withCurrentStaticOption,
} from '@/lib/static-select';

/**
 * Vòng 42 S2 — rà form/selector còn lại chưa có guard chọn hợp
 * lệ trước submit (không phải cây, tránh S1). Kết quả rà:
 * - codeSelector (dot-1515), cây cấp cha (dot-1485), loại từ
 *   điển ItemId (dot-1444): đã có guard đổi-lạ + lựa chọn hiện
 *   tại của bản ghi.
 * - Panel checkbox liên hệ: khóa Lưu khi chưa ready, payload
 *   chỉ mã thuộc options (checkedCodesPayload).
 * - Ủy quyền cơ sở: buildUpdateAuthPayload chặn rỗng/mã hỏng,
 *   tập tích là tập con của danh sách cơ sở theo cấu trúc.
 * - Xuất Excel nhân viên: lọc cột theo danh sách tĩnh + chặn
 *   chưa chọn cột nào. Tỉ lệ BHYT: chặn lưu khi mã đã đổi so
 *   với dữ liệu đã nạp. Liên hệ dạng bào chế: resolveSelectedJxCode.
 * - Còn thiếu: ô chọn TĨNH trong BaseCrudClient (mzzybz/zfxz/
 *   ybbz/jjcl/jzlx/jybz/yplx/dllb/fjCode/crkbz/CollectionMethod/
 *   ssdj…) chỉ kiểm rỗng — mã cũ ngoài options (vd zfxz='2')
 *   hiện ô trống như chưa chọn mà Lưu vẫn gửi mã cũ lặng lẽ.
 * Nay guard đổi-lạ trước POST + lựa chọn hiện tại của bản ghi
 * như codeSelector; giữ nguyên mã cũ vẫn lưu được.
 */

const zfxz = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Tự trả 1' },
  { value: '4', label: 'Tự trả 4' },
  { value: '5', label: 'Tự trả 5' },
  { value: '6', label: 'Tự trả 6' },
];

describe('vòng 42 S2 guard ô chọn tĩnh', () => {
  it('đổi sang mã ngoài options bị chặn, đổi trong options qua', () => {
    expect(isUnknownChangedSelect(zfxz, '1', '2')).toBe(true);
    expect(isUnknownChangedSelect(zfxz, '', '9')).toBe(true);
    expect(isUnknownChangedSelect(zfxz, '1', '4')).toBe(false);
    expect(isUnknownChangedSelect(zfxz, '', '1')).toBe(false);
  });

  it('giữ nguyên mã cũ ngoài options hoặc chọn rỗng không chặn', () => {
    // Mã cũ lạ giữ nguyên: không khóa bản ghi cũ (mirror dot-1515).
    expect(isUnknownChangedSelect(zfxz, '2', '2')).toBe(false);
    expect(isUnknownChangedSelect(zfxz, ' 2 ', '2')).toBe(false);
    // Rỗng do luật required xử lý, không phải guard này.
    expect(isUnknownChangedSelect(zfxz, '1', '')).toBe(false);
    expect(isUnknownChangedSelect(zfxz, '1', '   ')).toBe(false);
    expect(isUnknownChangedSelect(zfxz, undefined, undefined)).toBe(false);
  });

  it('giá trị rác runtime không thành lựa chọn hợp lệ giả', () => {
    expect(isUnknownChangedSelect(zfxz, '1', {})).toBe(false); // sạch -> rỗng, required lo
    expect(isUnknownChangedSelect(zfxz, '1', true)).toBe(false);
    expect(isUnknownChangedSelect(zfxz, '1', Number.NaN)).toBe(false);
    expect(isUnknownChangedSelect(zfxz, '1', 4)).toBe(false); // số hữu hạn khớp option '4'
    expect(isUnknownChangedSelect(zfxz, '1', 2)).toBe(true);
  });

  it('thiếu options dùng dự phòng 1/0 như render cũ', () => {
    expect(staticSelectOptions(undefined).map((o) => o.value)).toEqual(['1', '0']);
    expect(staticSelectOptions([]).map((o) => o.value)).toEqual(['1', '0']);
    expect(isUnknownChangedSelect(undefined, '', '2')).toBe(true);
    expect(isUnknownChangedSelect(undefined, '2', '2')).toBe(false);
    expect(isUnknownChangedSelect(undefined, '', '1')).toBe(false);
  });

  it('mã cũ ngoài options hiện lựa chọn hiện tại của bản ghi', () => {
    const out = withCurrentStaticOption(zfxz, '2', 'Tính chất tự trả');
    expect(out).toHaveLength(zfxz.length + 1);
    expect(out[out.length - 1]).toEqual({
      value: '2',
      label: 'Tính chất tự trả hiện tại của bản ghi (mã 2)',
    });
    // Trong danh sách / rỗng: không thêm lựa chọn thừa.
    expect(withCurrentStaticOption(zfxz, '4', 'Tính chất tự trả')).toEqual(zfxz);
    expect(withCurrentStaticOption(zfxz, '', 'Tính chất tự trả')).toEqual(zfxz);
    expect(withCurrentStaticOption(zfxz, undefined, 'Tính chất tự trả')).toEqual(zfxz);
  });

  it('BaseCrudClient gắn guard trước POST và lựa chọn hiện tại khi render', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/BaseCrudClient.tsx'),
      'utf8',
    );
    const guardAt = src.indexOf('isUnknownChangedSelect(f.options');
    const postAt = src.indexOf('await bffPost(config.submitAction');
    expect(guardAt).toBeGreaterThan(-1);
    expect(postAt).toBeGreaterThan(guardAt);
    // Không đụng họ cây/codeSelector/loại từ điển (guard riêng, S1).
    expect(src).toContain("f.type !== 'select' || f.parentTree || f.codeSelector");
    expect(src).toContain("config.itemsTypeFilter && f.name === 'ItemId'");
    expect(src).toContain('withCurrentStaticOption(f.options, form[f.name], f.label)');
  });

  it('mọi ô chọn tĩnh khai trong trang đều có options thật', () => {
    // Khóa kết quả rà: field select không cây/codeSelector/ItemId
    // phải khai options (không rơi dự phòng 1/0 ngoài ý muốn).
    const appDir = join(process.cwd(), 'src/app');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (name.endsWith('.tsx')) files.push(p);
      }
    };
    walk(appDir);
    const offenders: string[] = [];
    let staticCount = 0;
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(
        /name: '([A-Za-z_]+)', label: '[^']+', type: 'select'([\s\S]*?)(?=, \{ name:|\],)/g,
      )) {
        const [, name, rest] = m;
        if (rest.includes('codeSelector') || rest.includes('parentTree')) continue;
        if (name === 'ItemId') continue; // loại từ điển, guard dot-1444
        staticCount += 1;
        if (!rest.includes('options:')) offenders.push(`${file}:${name}`);
      }
    }
    expect(staticCount).toBeGreaterThan(10);
    expect(offenders).toEqual([]);
  });
});
