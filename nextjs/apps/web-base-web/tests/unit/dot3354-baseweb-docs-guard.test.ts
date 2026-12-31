import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3354 (vòng 2 slice 6/6 web-base-web, base V2.2 49f00e99f):
 * guard tài liệu, chỉ docs/tests, không sửa UI.
 * - Ma trận: delta thật vòng 1 đã merge (dot-3347 đóng 3 PARTIAL)
 *   PASS 109 / PARTIAL 2 / MISSING 1 / BLOCKED 19 = 131.
 *   dot-3356 (vòng 3) cập nhật delta thật vòng 2 đã merge:
 *   PASS-code 111 / PARTIAL 0 / MISSING 1 / BLOCKED 19 = 131,
 *   GetUALoginAddres vẫn MISSING, ClientsData đang làm vòng 3.
 *   dot-3376 cập nhật theo delta thật vòng 3+4 đã merge:
 *   dot-3355 đóng ClientsData thành PASS-code, vòng 4 không
 *   đổi denominator: PASS 112 / PARTIAL 0 / MISSING 1 /
 *   BLOCKED 18 = 131; ảnh chụp kiểm thử mới nhất trong ma
 *   trận là 181 file unit tại dot-3369.
 *   README ngoài phạm vi dot-3356 nên guard này không khóa số
 *   trong README nữa (parent cập nhật README theo số mới).
 * - Tiếng Việt có dấu + CJK 0 trong docs/*.md và README (mã nguồn
 *   đã có guard dot-3345); âm tiết hợp lệ không dấu trong tài
 *   liệu (ma trong "ma trận", so trong "so sánh/so với", huy
 *   trong "huy hiệu") nằm trong allowlist có lý do.
 * - Token ocean xanh biển + trắng (dot-3344) còn nguyên, không
 *   còn hex teal cũ trong globals.css.
 * - Số liệu kiểm thử/triển khai khớp chéo: file unit tối thiểu
 *   theo ảnh chụp dot-3354, cổng 3538 khớp package.json, README
 *   và bảng cổng deploy.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
const deployReadme = readFileSync(join(root, '../../deploy/README.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long xet nghiem ngoai'
  ).split(' '),
);

// Âm tiết viết đúng không dấu trong tài liệu hiện tại.
const DOC_ALLOWLIST: Array<{ token: string; reason: string }> = [
  { token: 'ma', reason: '"ma trận" viết không dấu là đúng chính tả' },
  { token: 'so', reason: '"so sánh/so với" viết không dấu là đúng chính tả' },
  { token: 'huy', reason: '"huy hiệu" viết không dấu là đúng chính tả' },
  { token: 'quen', reason: '"thói quen" viết không dấu là đúng chính tả' },
  { token: 'co', reason: '"co giãn" viết không dấu là đúng chính tả' },
  { token: 'va', reason: '"va chạm" viết không dấu là đúng chính tả' },
  // Vòng 52 S1: docs/round47-s5-workflow.md viết "phong bì API"
  // (envelope) đúng chính tả không dấu, không phải thiếu dấu.
  { token: 'phong', reason: '"phong bì" viết không dấu là đúng chính tả' },
  // Vòng 52 S1: docs vòng 50/51 S3 viết "phi văn bản" (non-text)
  // đúng chính tả không dấu, không phải thiếu dấu của "phí".
  { token: 'phi', reason: '"phi văn bản" viết không dấu là đúng chính tả' },
];

function cleanDoc(s: string): string {
  return s
    // Tên route kỹ thuật liệt kê trong tài liệu vòng 33, không phải văn xuôi.
    .replace('chan-doan, thuoc, hang-muc-thu-phi, nhom-thu-phi-manage', ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ');
}

function bareTokensIn(text: string): string[] {
  const words = cleanDoc(text).match(/[\p{L}]+/gu) ?? [];
  const out = new Set<string>();
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.add(w.toLowerCase());
    }
  }
  return [...out].sort();
}

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('dot-3354 guard tài liệu web-base-web', () => {
  it('ma trận ghi delta thật vòng 3+4: 112/0/1/18, các mục đã đóng đều PASS', () => {
    const rows = [
      ...matrix.matchAll(
        /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
      ),
    ];
    expect(rows).toHaveLength(131);
    const count = (s: string) => rows.filter((r) => r[4] === s).length;
    expect(count('PASS')).toBe(112);
    expect(count('PARTIAL')).toBe(0);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(18);
    expect(matrix).toContain(
      'PASS 112 + PARTIAL 0 + MISSING 1 + BLOCKED 18 = 131',
    );
    const byKey = new Map(rows.map((r) => [`${r[2]}/${r[3]}`, r[4]]));
    for (const key of [
      'Organize/GetAuthOrganizeList',
      'Application/Organizes',
      'Application/UpdateAuthOrganizeList',
    ]) {
      expect(byKey.get(key), key).toBe('PASS');
    }
    expect(byKey.get('Login/ReturnSSOHome')).toBe('PASS');
    expect(byKey.get('Organize/GetGridJson')).toBe('PASS');
    // dot-3352 fail-closed không lộ token là quyết định không port,
    // không phải chức năng đã port: giữ MISSING, không tự nâng PASS.
    expect(byKey.get('Login/GetUALoginAddres')).toBe('MISSING');
    // dot-3355: endpoint HOSP.API thật + allowlist BFF + caller
    // ClientsDataPanel, nên mục 13 nay là PASS-code.
    expect(byKey.get('ClientsData/GetClientsDataJson')).toBe('PASS');
  });

  it('delta thật vòng 2+3+4 đã merge, không tự cộng PASS ngoài denominator', () => {
    // Lịch sử vòng 2 giữ nguyên để truy vết, trạng thái hiện tại
    // lấy theo tổng sau vòng 3 và vòng 4.
    expect(matrix).toContain('Delta thật vòng 2 đã merge (dot-3349..3354)');
    expect(matrix).toContain('PASS-code 111 / PARTIAL 0 / MISSING 1 / BLOCKED 19 = 131');
    expect(matrix).toContain('Delta thật vòng 3 đã merge (dot-3355..3361)');
    expect(matrix).toContain('Tổng sau delta thật vòng 3: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131');
    expect(matrix).toContain('Delta thật vòng 4 đã merge (dot-3362..3368)');
    expect(matrix).toContain('Tổng sau delta thật vòng 4: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131');
    expect(matrix).toContain('vẫn MISSING, không tự nâng PASS');
    expect(matrix).toContain('vẫn cần user ký loại 18 mục chết/hard-ban');
    expect(matrix).toContain('18 mục chờ user ký loại khỏi mẫu số hiệu lực, không tự loại');
    // Bảng trạng thái hiện tại đúng 112, không nhảy trước lên 113
    // khi GetUALoginAddres còn MISSING và mẫu số hiệu lực chưa ký.
    expect(matrix).toContain('| PASS | 112 |');
    expect(matrix).not.toContain('| PASS | 113 |');
  });

  it('tài liệu tiếng Việt có dấu, CJK 0, allowlist không stale', () => {
    // Scanner tự chứng minh bắt mẫu sai và bỏ qua mẫu đúng.
    expect(bareTokensIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(bareTokensIn('Thông báo mới, bệnh nhân đã được khám')).toEqual([]);
    expect(bareTokensIn('Ma trận so sánh, huy hiệu')).toEqual([
      'huy',
      'ma',
      'so',
    ]);

    const docFiles = readdirSync(join(root, 'docs'))
      .filter((f) => f.endsWith('.md'))
      .map((f) => `docs/${f}`);
    expect(docFiles.length).toBeGreaterThanOrEqual(2);
    const seenBare = new Set<string>();
    for (const rel of [...docFiles, 'README.md']) {
      const text = readFileSync(join(root, rel), 'utf8');
      expect(CJK.test(text), `${rel} còn ký tự CJK`).toBe(false);
      const bad = bareTokensIn(text).filter(
        (t) => !DOC_ALLOWLIST.some((a) => a.token === t),
      );
      expect(bad, `${rel} thiếu dấu: ${bad.join(', ')}`).toEqual([]);
      for (const t of bareTokensIn(text)) seenBare.add(t);
    }
    for (const a of DOC_ALLOWLIST) {
      expect(seenBare.has(a.token), `${a.token}: ${a.reason}`).toBe(true);
    }
  });

  it('token mẫu 3 một xanh #003087 + trắng/xám, bí danh ocean trỏ về mẫu 3, không hex teal/ocean cũ', () => {
    const token = (name: string): string => {
      const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
      if (!m) throw new Error(`thiếu token ${name}`);
      return m[1].trim().toLowerCase();
    };
    // Vòng 38 S4: guard cũ khóa hex ocean; nay token chuẩn mẫu 3.
    expect(token('--his-mau3-blue')).toBe('#003087');
    expect(token('--his-mau3-bg')).toBe('#f0f4f5');
    expect(token('--his-mau3-surface')).toBe('#ffffff');
    expect(token('--his-ocean-deep')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-header')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-primary')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-accent')).toBe('var(--his-mau3-blue)');
    expect(token('--his-ocean-bg')).toBe('var(--his-mau3-bg)');
    expect(token('--his-surface')).toBe('var(--his-mau3-surface)');
    expect(token('--his-focus')).toBe('var(--his-mau3-blue)');
    for (const oldOcean of ['#073b5c', '#0a4d73', '#0a5c8c', '#1283c3', '#f4f9fc']) {
      expect(css.toLowerCase(), oldOcean).not.toContain(oldOcean);
    }
    for (const tealHex of ['#0f766e', '#115e59', '#134e4a', '#0d9488', '#14b8a6']) {
      expect(css.toLowerCase()).not.toContain(tealHex);
    }
    expect(matrix).toContain('ocean xanh biển');
    expect(readme).toContain('ocean');
  });

  it('số liệu kiểm thử và cổng triển khai khớp chéo', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    // Ảnh chụp lịch sử trong ma trận là 181 tại dot-3369 (168 tại
    // dot-3356 vẫn ghi để truy vết). Vòng 52 S1: sàn 181 đã stale
    // xa thực tế 433 file tại nền 7c029c263 nên xóa hàng trăm test
    // vẫn xanh fail-soft; nâng sàn lên đúng số hiện tại, slice
    // song song thêm file thì tăng, không khóa số cứng.
    expect(unitFiles.length).toBeGreaterThanOrEqual(433);
    expect(matrix).toContain('181 file `tests/unit/*.test.ts` tại dot-3369');
    expect(matrix).toContain('168 file tại dot-3356');
    const e2e = readdirSync(join(root, 'tests/e2e'));
    expect(e2e.filter((f) => f.endsWith('.spec.ts'))).toHaveLength(4);
    expect(e2e.filter((f) => f.endsWith('.setup.ts'))).toHaveLength(3);

    expect(pkg.scripts.dev).toContain('--port 3538');
    expect(pkg.scripts.start).toContain('--port 3538');
    expect(readme).toContain('**3538**');
    expect(deployReadme).toContain('web-base-web | 3538');
    expect(matrix).toContain('cổng Next.js của web-base-web là 3538');
  });
});
