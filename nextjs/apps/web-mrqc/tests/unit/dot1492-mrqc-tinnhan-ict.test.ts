import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1492 (residual dot-1242, stacked dot-1457): ngày kiểm soát `zkrq`
 * mặc định ở TinNhanClient phải là ngày ICT qua `formatDateISO` của
 * @his-next/i18n (helper dot-1242 thêm, Asia/Ho_Chi_Minh), không phải
 * ngày UTC — ngày UTC lùi 1 ngày trong 00:00–06:59 ICT.
 *
 * DEPENDENCY: `formatDateISO` chưa có trong cây stacked này (base V2.2
 * 544f734ca / dot-1457 16799b991); helper nằm ở dot-1242 (38db681de).
 * Phải merge dot-1137 + dot-1242 TRƯỚC khi dot-1492 lên live, nếu không
 * import này không resolve. Không copy helper trùng vào web-mrqc.
 *
 * Audit kèm theo: đây là chỗ ngày-UTC duy nhất trong src/ web-mrqc;
 * CreateTime ở bảng tin đã gửi đã hiển thị ICT qua formatCellValue,
 * qxclsj để trống cho người dùng chọn (input type=date, không convert)
 * [dot-1668: qxclsj nay điền sẵn hôm nay ICT + bắt buộc cả hai ngày],
 * zkrq trong payload giữ nguyên khóa/kiểu yyyy-MM-dd.
 */

const SRC = join(process.cwd(), 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const tinNhan = readFileSync(join(SRC, 'components/TinNhanClient.tsx'), 'utf8');

describe('dot-1492 MRQC TinNhan zkrq ICT', () => {
  it('import formatLocalDate từ lib/local-date (dot-1996 thay formatDateISO i18n)', () => {
    expect(tinNhan).toContain("import { formatLocalDate } from '@/lib/local-date';");
    expect(tinNhan).not.toContain('formatDateISO,');
    const localDate = readFileSync(join(SRC, 'lib/local-date.ts'), 'utf8');
    expect(localDate).toContain('export function formatLocalDate');
    expect(localDate).toContain("timeZone: 'Asia/Ho_Chi_Minh'");
  });

  it('zkrq mặc định = formatLocalDate() (hôm nay ICT, yyyy-MM-dd)', () => {
    expect(tinNhan).toContain('zkrq: formatLocalDate(),');
  });

  it('không còn ngày UTC trong toàn bộ src/ web-mrqc', () => {
    const offenders = walk(SRC)
      .filter((path) => /\.(ts|tsx)$/.test(path))
      .filter((path) => readFileSync(path, 'utf8').includes('toISOString'))
      .map((path) => relative(process.cwd(), path));
    expect(offenders).toEqual([]);
  });

  it('không copy helper trùng: không tự định nghĩa formatDateISO/Intl ICT trong TinNhanClient', () => {
    expect(tinNhan).not.toContain('function formatDateISO');
    expect(tinNhan).not.toContain('Asia/Ho_Chi_Minh');
    expect(tinNhan).not.toContain('Intl.DateTimeFormat');
  });

  it('giữ nguyên field/payload: zkrq + qxclsj vẫn input type=date, khóa payload không đổi', () => {
    expect(tinNhan).toContain("{ name: 'zkrq', label: 'Ngày kiểm soát', type: 'date', required: true }");
    expect(tinNhan).toContain("{ name: 'qxclsj', label: 'Thời hạn xử lý', type: 'date', required: true }");
    expect(tinNhan).toContain('qxclsj: formatLocalDate(),'); // dot-1996
    expect(tinNhan).toContain('body: JSON.stringify({ sendvo: form, zyysgh })');
  });

  it('CreateTime bảng tin đã gửi vẫn hiển thị qua formatCellValue (ICT)', () => {
    expect(tinNhan).toContain("formatCellValue(r.CreateTime, 'CreateTime')");
  });
});
