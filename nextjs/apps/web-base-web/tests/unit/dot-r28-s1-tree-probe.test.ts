import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round28-s1-tree-probe.md'), 'utf8');

/**
 * Vòng 28 slice S1 — khóa bằng chứng triển khai lại HOSP.API và
 * thăm dò trực tiếp TreeParentGuard: nền 900269683, sao lưu DLL,
 * dừng đúng PID sau kiểm tra dòng lệnh, tự-cha/chu trình ba cây
 * bị chặn bằng thông báo tiếng Việt có dấu, sửa hợp lệ vẫn qua,
 * dọn ZZFAKE của vòng về 0 và tổng số bản ghi trước/sau bằng
 * nhau, không tự hợp nhất/đẩy mã.
 */
describe('vòng 28 slice S1 guard tài liệu thăm dò TreeParentGuard', () => {
  it('ghi đúng nền, branch và phạm vi không hợp nhất', () => {
    expect(doc).toContain('900269683');
    expect(doc).toContain('dot-r28-baseweb-s1-tree-probe');
    expect(doc).toContain('Không hợp nhất, không đẩy mã');
    expect(doc).toContain('không đụng\nHO71');
  });

  it('triển khai lại có sao lưu DLL và dừng đúng tiến trình', () => {
    expect(doc).toContain('dll-backup-hospapi-r28-s1-20261230-130704');
    expect(doc).toContain('Dừng đúng PID 6215');
    expect(doc).toContain('không dùng `pkill`');
    expect(doc).toContain('PID mới 12570');
  });

  it('tự-cha và chu trình ba cây bị chặn có dấu', () => {
    expect(doc).toContain(
      'Không thể chọn\n  chính bản ghi làm cấp cha của loại từ điển',
    );
    expect(doc).toContain('tạo thành chu trình trong cây');
    expect(doc).toContain('cấp cha của khoa/phòng');
    expect(doc).toContain('Cấp cha đã chọn cho nhóm thu phí');
    expect(doc).toContain('FAIL 40004');
  });

  it('dọn dẹp và tổng số bản ghi trước/sau bằng nhau', () => {
    expect(doc).toContain('73/19/58/0');
    expect(doc).toContain('kiểm tra lại còn 0');
    expect(doc).toContain('`Locked` vẫn 0');
    expect(doc).toContain('một lần đăng nhập SSO');
  });
});
