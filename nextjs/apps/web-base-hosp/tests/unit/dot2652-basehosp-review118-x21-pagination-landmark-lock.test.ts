import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2652 (review118 X-21, slice2): residual landmark/aria-live sau
 * dot-2649 (form landmark đã đủ tên). Audit tĩnh toàn src/** trừ
 * Shell.tsx (parent):
 * 1. Phân trang: 15 cụm nút/link "Trang trước/Trang sau" trong
 *    14 file, chỉ lưới chính BaseCrudClient là <nav> có tên
 *    (dot-2542); 14 cụm còn lại là <div>/<p> trần. Nhiều trang
 *    render 2 cụm cùng lúc (BaseCrud + Catalog/Search/Users) nên
 *    trình đọc màn hình không nhảy landmark tới phân trang được
 *    và các nút trùng tên "Trang trước" không phân biệt đối tượng
 *    (WCAG 1.3.1/2.4.6; mẫu GOV.UK/NHS pagination là <nav> có
 *    aria-label). Nay mọi cụm là <nav aria-label="Phân trang …">
 *    phân biệt đối tượng (Catalog/Combination theo caption/tiêu đề
 *    tab đang hiện), giữ nguyên class/layout/testid/hành vi.
 * 2. Dòng đếm/cảnh báo cắt đổi sau tải async/lọc chưa live:
 *    SysDictionary tổng/trang (anh em Search đều aria-live),
 *    BaseCrudClient quyền ủy quyền (trang/số quyền) + ghi chú cắt
 *    cột, cảnh báo hiện một phần PermissionTreeClient/
 *    ApplicationOrganizeAuth/NoticeCenter, đếm ứng viên lọc
 *    ProjectMxClient (đếm nằm trong h3, thêm dòng sr-only live
 *    như ItemsDataByType dot-2649, không gắn live lên heading).
 * Residual: Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 ghi nhận theo route —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.tsx')) out.push(relative(appRoot, p));
  }
  return out.sort();
}

const srcFiles = walk(join(appRoot, 'src')).filter(
  (p) => !p.endsWith('components/Shell.tsx'),
);

/** Các khối <nav>…</nav> (không lồng nhau trong portal này). */
function navBlocks(src: string): { start: number; end: number; open: string }[] {
  const out: { start: number; end: number; open: string }[] = [];
  for (const m of src.matchAll(/<nav(?=[\s>])/g)) {
    const openEnd = src.indexOf('>', m.index);
    const close = src.indexOf('</nav>', openEnd);
    out.push({
      start: m.index,
      end: close === -1 ? src.length : close,
      open: src.slice(m.index, openEnd + 1),
    });
  }
  return out;
}

describe('dot-2652 X-21 pagination landmark + live counts', () => {
  it('mọi cụm Trang trước/sau ngoài Shell nằm trong <nav> có tên Phân trang', () => {
    let groups = 0;
    const outside: string[] = [];
    const unnamed: string[] = [];
    for (const file of srcFiles) {
      const src = read(file);
      const navs = navBlocks(src);
      for (const nav of navs) {
        // dot-2948: nav điều hướng chính DynamicMenuNav không phải
        // phân trang — chỉ khóa tên nav chứa cụm Trang trước.
        if (!src.slice(nav.start, nav.end).includes('Trang trước')) continue;
        if (!/aria-label=(?:"Phân trang|\{`Phân trang)/.test(nav.open)) {
          unnamed.push(`${file}: ${nav.open.replace(/\s+/g, ' ')}`);
        }
      }
      for (const m of src.matchAll(/Trang trước/g)) {
        groups += 1;
        if (!navs.some((n) => m.index > n.start && m.index < n.end)) {
          outside.push(file);
        }
      }
    }
    expect(groups).toBe(19); // dot-2948: 15 gốc +1 qx dot2939 +3 aria-label Trang trước riêng tên (BaseCrud/SysDictionary/DiagnoseLookup)
    expect(outside).toEqual([]);
    expect(unnamed).toEqual([]);
  });

  it('tên nav phân biệt đúng đối tượng từng cụm', () => {
    const expected: Record<string, string[]> = {
      'src/app/page.tsx': ['aria-label="Phân trang cách dùng thuốc"'],
      'src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx': [
        'aria-label="Phân trang danh mục BHYT"',
      ],
      'src/app/to-chuc/OrganizeLookup.tsx': [
        'aria-label="Phân trang danh sách cơ sở"',
      ],
      'src/app/to-chuc/nguoi-dung/UsersClient.tsx': [
        'aria-label="Phân trang danh sách người dùng"',
      ],
      'src/app/to-chuc/to-hop/CombinationClient.tsx': [
        'aria-label={`Phân trang ${tab.systemTitle}`}',
      ],
      'src/app/to-chuc/vai-tro/RoleClient.tsx': [
        'aria-label="Phân trang danh sách vai trò"',
      ],
      'src/components/BaseCrudClient.tsx': [
        'aria-label={`Phân trang danh sách ${config.title}`}', // dot-2948
        'aria-label="Phân trang quyền ủy quyền thuốc"',
      ],
      'src/components/CatalogClient.tsx': [
        'aria-label={`Phân trang ${caption}`}',
      ],
      'src/components/ChargeItemSearch.tsx': [
        'aria-label="Phân trang hạng mục thu phí"',
      ],
      'src/components/DiagnoseLookup.tsx': [
        'aria-label="Phân trang kết quả tra cứu chẩn đoán"',
      ],
      'src/components/MaterialSearch.tsx': [
        'aria-label="Phân trang vật tư"',
      ],
      'src/components/MedicineSearch.tsx': ['aria-label="Phân trang thuốc"'],
      'src/components/SupplierSearch.tsx': [
        'aria-label="Phân trang nhà cung cấp thuốc"',
      ],
      'src/components/SysDictionary.tsx': ['aria-label="Phân trang từ điển"'],
    };
    for (const [file, labels] of Object.entries(expected)) {
      const src = read(file);
      for (const label of labels) expect(src, file).toContain(label);
    }
  });

  it('đếm tổng/trang còn sót aria-live polite', () => {
    const dict = read('src/components/SysDictionary.tsx');
    expect(dict).toMatch(
      /<p className="mt-3 text-sm text-slate-700" data-testid="tu-dien-total" aria-live="polite">/,
    );
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('`Trang ${qxPage} — ${qxRows.length} quyền trên trang này`'); // dot-2948: nhãn qx nay template trong span aria-live
    expect(crud).toMatch(
      /<p className="mt-1 text-xs text-slate-500" aria-live="polite">\s*Hiển thị \{columns\.length\} cột đầu/,
    );
    const project = read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
    expect(project).toContain('className="sr-only" aria-live="polite"');
    expect(project).toContain(
      '{filteredCandidates.length} ứng viên chưa nằm trong gói nào',
    );
  });

  it('cảnh báo hiện một phần sau tải async aria-live polite', () => {
    const perm = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
    // Mẫu 3: dòng cảnh báo cắt danh sách chữ xanh biển đậm/
    // slate, không còn amber; aria-live + nguyên văn giữ nguyên.
    expect(perm).toMatch(
      /<p className="mt-2 text-sm text-(?:\[#003087\]|slate-\d+)" aria-live="polite">\s*Danh sách vai trò đang hiện/,
    );
    expect(perm).not.toMatch(/\btext-amber-\d/);
    const auth = read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
    expect(auth).toMatch(
      /<p className="mt-2 text-sm text-(?:\[#003087\]|slate-\d+)" aria-live="polite">\s*Danh sách ứng dụng đang hiện/,
    );
    expect(auth).not.toMatch(/\btext-amber-\d/);
    const notice = read('src/components/NoticeCenter.tsx');
    expect(notice).toMatch(
      /data-testid="thong-bao-inbox-truncated" aria-live="polite"/,
    );
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2652');
  });
});
