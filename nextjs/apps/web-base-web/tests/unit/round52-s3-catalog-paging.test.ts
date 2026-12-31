import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clampCatalogPage } from '@/components/ServerPagedBrowse';

/**
 * Vòng 52 slice S3 web-base-web — màn danh mục/dữ liệu:
 * trạng thái rỗng/lỗi tiếng Việt có dấu, loading, phân trang
 * (kể cả clientPaging) và không trình bày dữ liệu mẫu như thật.
 *
 * Quy trình: Planning (rà CatalogClient — đã có safePage kẹp
 * trang; BaseCrudClient/ServerPagedBrowse/DiagnoseLookup —
 * chưa kẹp; các trang thuốc/thu phí/mã lỗi — còn chữ mẫu ghi
 * cứng) → Review (đối chiếu vòng 15 S4 đã bỏ số cứng
 * 57/23949 của tổ chức mẫu nhưng sót "300 thuốc"; lib
 * client-paging cố ý trả lát rỗng trung thực ở trang vượt
 * cuối nên việc kẹp trang thuộc tầng giao diện, không sửa
 * lib ngoài phạm vi) → Development → Testing (test này +
 * typecheck) → Review → Publishing (commit nhánh riêng,
 * không merge/push — parent quyết).
 *
 * Hai họ lỗi thật đã sửa:
 * (1) Trang vượt cuối khi tổng co lại: đang ở trang cuối,
 * xóa bản ghi cuối của trang (BaseCrudClient, kể cả lưới
 * clientPaging) hoặc dữ liệu co lại giữa hai lần tải
 * (ServerPagedBrowse/DiagnoseLookup) thì bảng rỗng hiện
 * "Chưa có dữ liệu."/"Không tìm thấy…" dù tổng còn > 0 và
 * thanh phân trang hiện "trang 3/2". Nay kẹp về trang cuối
 * thật rồi tải lại đúng trang đó (clientPaging cắt lại lát
 * từ danh sách đã có, không gọi lại máy chủ); tổng về 0 thì
 * về trang 1 với trạng thái rỗng thật.
 * (2) Số liệu/chữ mẫu ghi cứng trình bày như thật: trang
 * thuốc ghi "tổ chức mẫu, 300 thuốc" cả ở giới thiệu lẫn
 * trạng thái rỗng, trang thu phí/mã lỗi và panel hạng mục
 * ghi "dữ liệu mẫu"/"hệ mẫu" — lên bệnh viện thật các câu
 * này sai. Nay chỉ nói dữ liệu thật từ hệ thống gốc, số đếm
 * lấy từ dữ liệu tải về như vòng 15 S4.
 *
 * Khóa cũ còn giữ nguyên chữ mẫu: tests/e2e/dot55-catalog
 * .spec.ts chờ "Chưa có bản ghi ánh xạ mã lỗi nào trên hệ
 * mẫu" — ngoài phạm vi slice này, parent cập nhật khóa đó
 * khi hợp nhất như tiền lệ vòng 50/51 S3.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const crud = read('src/components/BaseCrudClient.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const chargeBrowse = read('src/components/ChargeFeeBrowse.tsx');
const medicinePage = read('src/app/danh-muc-thuoc/page.tsx');
const chargePage = read('src/app/danh-muc-thu-phi/page.tsx');
const failedCodePage = read('src/app/du-lieu-co-ban/ma-loi/page.tsx');

describe('vòng 52 S3 — kẹp trang danh mục khi tổng co lại', () => {
  it('clampCatalogPage: trang trong biên giữ nguyên, vượt cuối về trang cuối thật', () => {
    expect(clampCatalogPage(1, 45, 20)).toBe(1);
    expect(clampCatalogPage(3, 45, 20)).toBe(3);
    // Xóa bản ghi cuối trang 3 (41 -> 40): trang cuối thật là 2.
    expect(clampCatalogPage(3, 40, 20)).toBe(2);
    expect(clampCatalogPage(9, 45, 20)).toBe(3);
    expect(clampCatalogPage(2, 15, 15)).toBe(1);
    expect(clampCatalogPage(5, 16, 15)).toBe(2);
  });

  it('clampCatalogPage: tổng 0/trang hỏng/kích thước hỏng về trang 1, không NaN', () => {
    expect(clampCatalogPage(3, 0, 20)).toBe(1);
    expect(clampCatalogPage(0, 45, 20)).toBe(1);
    expect(clampCatalogPage(-2, 45, 20)).toBe(1);
    expect(clampCatalogPage(Number.NaN, 45, 20)).toBe(1);
    expect(clampCatalogPage(2.9, 45, 20)).toBe(2);
    expect(clampCatalogPage(3, 45, 0)).toBe(1);
    expect(clampCatalogPage(3, Number.NaN, 20)).toBe(1);
  });

  it('BaseCrudClient: lát rỗng vượt cuối kẹp trang, clientPaging cắt lại không gọi lại máy chủ', () => {
    expect(crud).toContain("import { clampCatalogPage } from './ServerPagedBrowse';");
    expect(crud).toContain('const clampedPage = clampCatalogPage(p, view.total, pageSize);');
    expect(crud).toContain('pageClientRows(norm.rows, clampedPage, pageSize)');
    // Phân trang máy chủ: tải lại đúng trang cuối thật với cùng điều kiện lọc.
    expect(crud).toContain('await loadPage(clampedPage, kw, s);');
    // Khóa cũ vòng 16/17/21/22/25/26: lát clientPaging trang đang xem giữ nguyên.
    expect(crud).toContain('pageClientRows(norm.rows, p, pageSize)');
  });

  it('ServerPagedBrowse + DiagnoseLookup: trang vượt cuối tự về trang cuối thật', () => {
    expect(serverPaged).toContain(
      'const clampedPage = clampCatalogPage(pageNum, pageState.total, pageSize);',
    );
    expect(serverPaged).toContain('await fetchPageInner(p, clampedPage);');
    expect(diagnose).toContain(
      'const clampedPage = clampCatalogPage(p, parsed.total, pageSize);',
    );
    expect(diagnose).toContain('setPage(clampedPage);');
  });
});

describe('vòng 52 S3 — không trình bày dữ liệu mẫu như thật', () => {
  it('trang thuốc/thu phí/mã lỗi + panel hạng mục không còn số/chữ mẫu ghi cứng', () => {
    for (const src of [medicinePage, chargePage, failedCodePage, chargeBrowse]) {
      expect(src).not.toContain('300 thuốc');
      expect(src).not.toContain('tổ chức mẫu');
      expect(src).not.toContain('dữ liệu mẫu');
      expect(src).not.toContain('hệ mẫu');
    }
  });

  it('trạng thái rỗng vẫn tiếng Việt có dấu và nói đúng dữ liệu thật', () => {
    expect(medicinePage).toContain('emptyTitle="Không tìm thấy thuốc nào"');
    expect(medicinePage).toContain('Thử tìm bằng từ khóa khác hoặc xóa điều kiện lọc rồi tìm lại.');
    expect(failedCodePage).toContain('emptyTitle="Chưa có bản ghi ánh xạ mã lỗi nào"');
    expect(failedCodePage).toContain(
      'Bảng ánh xạ mã lỗi hiện đang trống — đây là dữ liệu thật, không phải lỗi tải.',
    );
    expect(chargeBrowse).toContain(
      'Nhóm này hiện không có hạng mục nào khớp điều kiện tìm, hoặc thử tìm bằng từ khóa khác.',
    );
  });
});
