import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 98 slice S3 web-base-web — dòng tỉ lệ BHYT thiếu cả
 * tên lẫn mã tính chất trùng tên truy cập ô nhập.
 *
 * Planning: load() trong BaseDot160Tools chỉ lọc dòng không
 * phải object, không chặn trùng/thiếu định danh, nên nhiều
 * dòng xzmc + xzId cùng rỗng (hoặc rác bị identityText cho
 * rỗng) cùng tồn tại hợp lệ. Nhưng ô nhập tỉ lệ của các
 * dòng đó có tên truy cập giống hệt nhau theo cột ("Tỷ lệ
 * tự trả (%) — chưa có tên tính chất"…) và ô tên hiện cùng
 * dấu gạch, nên trình đọc màn hình lẫn người nhìn không
 * phân biệt được đang sửa tỉ lệ của dòng nào — mà Lưu ghi
 * thật entityList lên máy chủ, sửa nhầm dòng là ghi sai tỉ
 * lệ BHYT.
 * Review: không bịa tên/mã tính chất — phân biệt bằng vị
 * trí dòng trong bảng tỉ lệ như vòng 94–97. Dòng có tên
 * hoặc có mã giữ nguyên nhãn/chữ hiện cũ; trùng tên thật
 * là residual ghi nhận. Chỉ sửa BaseDot160Tools, giữ đích
 * chạm 44px, id ô nhập và payload lưu nguyên vẹn.
 * Development: test đỏ trước.
 * Testing: targeted vòng 98 + hồi quy a11y liên quan + tsc.
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn
 * hình thật (BLOCKED trong VM: không có NVDA/VoiceOver/
 * Orca) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const tools = read('src/components/BaseDot160Tools.tsx');

describe('vòng 98 S3 — dòng tỉ lệ BHYT chưa có tên/mã tính chất phân biệt được', () => {
  it('load chỉ lọc dòng không phải object, Lưu ghi thật entityList (nền của khuyết)', () => {
    expect(tools).toContain(
      '(r): r is Row => !!r && typeof r === \'object\' && !Array.isArray(r),',
    );
    expect(tools).toContain("await bffPost('SysChargeItem_SaveYbblValue', {");
    expect(tools).toContain('entityList: rows.map((r) => {');
  });

  it('tên truy cập ô nhập dòng chưa có tên/mã kèm vị trí dòng trong bảng', () => {
    expect(tools).toContain(
      "aria-label={`${f.label} — ${identityText(r.xzmc) || identityText(r.xzId) || 'chưa có tên tính chất' + ` — dòng ${i + 1} trong bảng tỉ lệ BHYT`}`}",
    );
    expect(tools).not.toContain(
      "aria-label={`${f.label} — ${identityText(r.xzmc) || identityText(r.xzId) || 'chưa có tên tính chất'}`}",
    );
  });

  it('ô tên hiện của dòng chưa có tên/mã nêu cùng vị trí dòng, giữ dấu gạch + sr-only cũ', () => {
    expect(tools).toContain(
      '<span aria-hidden="true">—</span><span className="sr-only">Chưa có tên tính chất</span>',
    );
    expect(tools).toContain(
      '{!identityText(r.xzmc) && !identityText(r.xzId) ? <span> (dòng {i + 1} trong bảng tỉ lệ BHYT)</span> : null}',
    );
  });

  it('giữ nguyên id ô nhập theo dòng/cột và đích chạm 44px', () => {
    expect(tools).toContain('id={`ybbl-${i}-${f.name}`}');
    expect(tools).toContain(
      'className="min-h-[44px] min-w-[44px] w-28 rounded-sm border border-[#768692]',
    );
  });
});
