import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 57 slice S3 web-base-web — a11y trong src/app/** (focus/
 * aria/label/44px), tránh components.
 *
 * Khuyết thật: ba nơi bấm "Thử lại" ở màn lỗi tự gỡ nút khỏi
 * DOM (lỗi -> đang tải -> kết quả) nên tiêu điểm rơi về body —
 * CatalogClient (mọi danh mục chỉ-đọc), DutyDoctors và
 * UsersClient. Hai nơi cùng mẫu đã sửa vòng 24
 * (FormulationUsageLink, UserDetailClient) nhưng ba nơi này
 * chưa: onRetry chỉ tải lại, không ghi ý định tiêu điểm.
 * Riêng UsersClient, ý định tiêu điểm của lọc/sắp xếp/trang
 * cũng treo vô hạn khi tải lại lỗi (rows vẫn null) và không
 * bao giờ áp được.
 *
 * Nay: ghi ý định khi thử lại, lỗi lại về vùng lỗi có nhãn
 * (role="group" + aria-label + tabIndex -1 + viền tiêu điểm
 * 2px #003087), tải được về ô tìm kiếm (CatalogClient), tiêu
 * đề panel (DutyDoctors) hoặc dòng đếm kết quả (UsersClient).
 * Tải đầu không ghi ý định nên không cướp tiêu điểm. Không
 * đổi chữ, data-testid, API hay nghiệp vụ. Guard quét tĩnh,
 * không thay kiểm chứng trình đọc màn hình thật (BLOCKED
 * trong VM) hay web-checker live của vòng.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');

describe('vòng 57 S3 — thử lại ở màn lỗi không làm rơi tiêu điểm về body', () => {
  it('CatalogClient: ý định chỉ đặt khi bấm Thử lại, lỗi lại về vùng lỗi, tải được về ô tìm', () => {
    expect(catalog).toContain('const retryFocusRef = useRef(false);');
    expect(catalog.match(/retryFocusRef\.current = true/g) ?? []).toHaveLength(1);
    expect(catalog).toContain('if (reloadSeq > 0) retryFocusRef.current = true;');
    expect(catalog).toContain('onRetry={() => setReloadSeq((n) => n + 1)}');
    expect(catalog).toContain('if (!retryFocusRef.current) return;');
    expect(catalog).toContain('errorRef.current?.focus();');
    expect(catalog).toContain('searchInputRef.current?.focus();');
    // Vùng lỗi nhận tiêu điểm được, có nhãn nêu danh mục, viền 2px.
    expect(catalog).toContain('ref={errorRef} tabIndex={-1} role="group"');
    expect(catalog).toContain('aria-label={`Lỗi tải danh sách: ${caption}`}');
    expect(catalog).toContain('data-testid={`${testId}-error`}');
    expect(catalog).toContain('focus-visible:outline-[#003087]');
    // Nút Thử lại vẫn nằm ngoài role="alert" của ErrorState (vòng 56).
    expect(catalog).toContain('title="Không tải được danh sách"');
  });

  it('DutyDoctors: thử lại xong trả tiêu điểm về tiêu đề panel cả khi lỗi lại', () => {
    expect(duty).toContain('const retryFocusRef = useRef(false);');
    expect(duty.match(/retryFocusRef\.current = true/g) ?? []).toHaveLength(1);
    expect(duty).toContain('if (reloadSeq > 0) retryFocusRef.current = true;');
    expect(duty).toContain('onRetry={() => setReloadSeq((n) => n + 1)}');
    expect(duty).toContain('if (loadError || rows !== null) {');
    expect(duty).toContain('headingRef.current?.focus();');
    // Tiêu đề panel vẫn là đích tabIndex -1 có viền tiêu điểm.
    expect(duty).toContain('id="duty-doctors-heading" tabIndex={-1}');
    expect(duty).toContain('data-testid="duty-doctors-error"');
  });

  it('UsersClient: thử lại về dòng đếm khi tải được, về vùng lỗi khi lỗi lại', () => {
    expect(users).toContain(
      "onRetry={() => { pendingFocusRef.current = 'count'; void load(); }}",
    );
    expect(users).toContain('const errorRef = useRef<HTMLDivElement>(null);');
    expect(users).toContain('ref={errorRef} tabIndex={-1} role="group"');
    expect(users).toContain('aria-label="Lỗi tải danh sách người dùng"');
    expect(users).toContain('data-testid="nguoi-dung-error"');
    expect(users).toContain('focus-visible:outline-[#003087]');
  });

  it('UsersClient: ý định tiêu điểm của lọc/trang không treo khi tải lại lỗi', () => {
    // Hiệu ứng nghe cả loadError, không chỉ rows.
    expect(users).toContain('}, [rows, loadError]);');
    const effect = users.slice(
      users.indexOf('const pendingFocusRef'),
      users.indexOf('const load = useCallback'),
    );
    // Lỗi về: xóa ý định cũ và đưa tiêu điểm về vùng lỗi thay vì chờ rows mãi.
    expect(effect).toContain('if (loadError && pendingFocusRef.current) {');
    expect(effect).toContain('pendingFocusRef.current = null;');
    expect(effect).toContain('errorRef.current?.focus();');
    // Đang tải (chưa lỗi, chưa có dòng) thì giữ ý định, không xóa sớm;
    // tải đầu không có ý định nên không cướp tiêu điểm.
    expect(effect).toContain('if (rows === null || !pendingFocusRef.current) return;');
  });
});
