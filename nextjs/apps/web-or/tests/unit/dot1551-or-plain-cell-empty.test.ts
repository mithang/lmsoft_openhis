import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isEmptyCellValue, plainCellText } from '@/lib/or-lookup';

/**
 * dot-1551 OR residual chắc chắn (stacked dot-1542): quét hết mẫu hiển thị
 * `value ?? '—'` / `String(value ?? '—')` còn lại trong web-or — mẫu cũ
 * lọt ''/toàn khoảng trắng (bảng lịch sắp xếp trang chủ Applyno/xm/ssmc/
 * sssj/oproom, fallback Loại/Hiệu lực của yplx/zt nullable, tên cơ sở +
 * tài khoản chon-co-so, organizeName danh sách/chi tiết người dùng) và
 * helper text() cục bộ của 2 trang người dùng lọt toàn khoảng trắng.
 * Nay dùng chung plainCellText (isEmptyCellValue dot-1424/dot-1445):
 * rỗng -> '—', giá trị thật giữ nguyên văn (0/false là thật, không trim).
 * Chỉ hiển thị; payload/filter/key/BFF không đổi, không or-api.ts/Shell.
 * Residual để lại (không đoán): cột mã join Name cần live/quyết,
 * staff/ssdm floating, enum shbq/lxrgx chưa chắc.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1551 ô hiển thị thường rỗng -> —', () => {
  it('null/undefined/rỗng/toàn khoảng trắng/[]/{} -> —', () => {
    for (const v of [null, undefined, '', '   ', '\t\n', [], {}]) {
      expect(plainCellText(v)).toBe('—');
      expect(isEmptyCellValue(v)).toBe(true);
    }
  });

  it('giá trị thật giữ nguyên văn, 0 không bị coi rỗng', () => {
    expect(plainCellText('A Binh')).toBe('A Binh');
    expect(plainCellText(' 00123 ')).toBe(' 00123 ');
    expect(plainCellText(0)).toBe('0');
    // dot-2070: cột tên/mã bool là rác -> '—' (trước hiện 'false' thô).
    expect(plainCellText(false)).toBe('—');
    expect(plainCellText('0')).toBe('0');
    // Mã lạ yplx/zt vẫn hiện nguyên mã, chỉ rỗng mới thành '—'.
    expect(`Loại ${plainCellText('9')}`).toBe('Loại 9');
    expect(`Loại ${plainCellText('')}`).toBe('Loại —');
    expect(`Hiệu lực ${plainCellText('  ')}`).toBe('Hiệu lực —');
  });

  it('mọi nơi hiển thị cũ dùng helper chung, mẫu ?? — đã hết ngoài comment', () => {
    const page = read('src/app/page.tsx');
    for (const key of ['Applyno', 'xm', 'ssmc']) {
      expect(page).toContain(`plainCellText(r.${key})`);
    }
    // dot-1667: sssj sang dateTimeCellText (ISO -> dd/MM/yyyy HH:mm:ss,
    // rỗng vẫn '—' như plainCellText) — kỳ vọng cũ hết.
    expect(page).toContain("dateTimeCellText(r.sssj, 'sssj')");
    // dot-1615: oproom đã sang catalogNameLabel từ dot-1574 (join tên
    // phòng thật, rỗng vẫn '—') — kỳ vọng cũ plainCellText(r.oproom) hết.
    expect(page).toContain('catalogNameLabel(r.oproom, roomOptions)');
    // dot-1667: fallback Loại/Hiệu lực sang helper cell (rỗng '—',
    // mã lạ chưa xác minh) — kỳ vọng cũ hết, khóa ở dot1667.
    expect(page).toContain('drugUsageYplxCellText(r.yplx)');
    expect(page).toContain('drugUsageZtCellText(r.zt)');

    const org = read('src/app/chon-co-so/page.tsx');
    expect(org).toContain('plainCellText(org?.name)');
    expect(org).toContain('plainCellText(operator.userCode)');

    const users = read('src/app/nguoi-dung/UsersClient.tsx');
    const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    for (const src of [users, detail]) {
      expect(src).toContain('return plainCellText(v);');
      expect(src).not.toContain("v === ''");
    }
    expect(users).toContain('text(r.organizeName)');
    expect(detail).toContain('text(row.organizeName)');
    // departmentName toàn khoảng trắng không còn hiện "   (mã)":
    // dot-1606 gỡ guard isEmptyCellValue tại chỗ, thay bằng
    // departmentText dùng chung (dot-1615 cập nhật kỳ vọng, không nới guard).
    expect(users).toContain('departmentText(r.departmentName, r.departmentCode)');
    expect(detail).toContain('departmentText(row.departmentName, row.departmentCode)');

    for (const src of [page, org, users, detail]) {
      expect(src).not.toContain("?? '—'");
    }
  });
});
