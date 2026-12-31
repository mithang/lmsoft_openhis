import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 19 slice S4 (web-base-web): audit tiếng Việt có dấu và
 * ký tự CJK trên các bề mặt vòng 18 chưa khóa, nền V2.2
 * 9d8bb916c. Quy trình sáu bước:
 * Planning (vòng 18 đã khóa chuỗi hiển thị trong src và
 * globals.css; vòng này quét phần còn lại: chú thích trong
 * src, văn xuôi tài liệu docs kèm README và ROUTE-INVENTORY,
 * tệp cấu hình cùng .env.local.example và mô tả package.json,
 * tên tệp public, và phân loại mọi ký tự CJK còn lại trong
 * toàn ứng dụng) ->
 * Review (senior tự approve: chú thích và tài liệu là nội dung
 * tiếng Việt nên phải đủ dấu như giao diện, nhưng ví dụ trích
 * dẫn nguyên văn trong dấu nháy, định danh, đường dẫn, tên
 * riêng Viet HIS/Base Web và thuật ngữ kỹ thuật chuẩn không
 * phải lỗi thiếu dấu; CJK trong dữ liệu gốc của máy chủ và
 * trong biểu thức khoảng ký tự của tệp kiểm tra là bằng chứng
 * gốc, không tự ý dịch hay sửa, chỉ khóa danh sách cho phép
 * kèm lý do để CJK mới lọt vào src/tài liệu/cấu hình sẽ đỏ;
 * ảnh chụp shots và tệp sinh tự động next-env.d.ts nằm ngoài
 * phạm vi văn xuôi) ->
 * Development (thêm dấu cho 22 dòng chú thích ở 7 tệp src:
 * khối phân trang giả lặp ở 4 route danh mục/người dùng, khối
 * fmt ở BaseCrudClient, nhãn Việt ở catalog-cell-text, chú
 * thích cuối dòng ở CatalogClient; Việt hoá Copy/staging/
 * redirect login trong .env.local.example; không đổi mã,
 * khóa, route hay giá trị cấu hình) ->
 * Testing (targeted vitest tệp này + guard vòng 18 + kiểm tra
 * kiểu tsc, không next build) ->
 * Review (quét lại: 0 chú thích thiếu dấu, 0 văn xuôi tài
 * liệu thiếu dấu, 0 CJK ngoài danh sách cho phép có lý do,
 * danh sách không stale; diff chỉ chú thích và tệp mẫu cấu
 * hình) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn xuôi là thiếu dấu. Bổ sung vòng
// 19 từ các khối chú thích thật: nhan, phan, khop, luoi, rac,
// chuoi, thuan. Âm tiết hợp lệ không dấu (trang, khoa, chung,
// xem, thanh, quan, danh, song, lang, theo, trong, khi, mang,
// hong, rong, gia...) không nằm ở đây, chỉ bắt qua cụm rõ nghĩa.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem xuat nhap chon luu xoa ' +
    'nhan phan khop luoi rac chuoi thuan'
  ).split(' '),
);

const PHRASES = [
  'vui long', 'that bai', 'thanh cong', 'bat buoc', 'hop le',
  'du lieu', 'nguoi dung', 'mat khau', 'dang nhap', 'dang xuat',
  'tim kiem', 'them moi', 'cap nhat', 'xac nhan', 'thong bao',
  'canh bao', 'trang thai', 'danh sach', 'chi tiet', 'dia chi',
  'dien thoai', 'ghi chu', 'vai tro', 'nhan vien', 'benh vien',
  'benh nhan', 'to chuc', 'he thong', 'quan tri', 'cai dat',
  'cau hinh', 'bao cao', 'thong ke', 'lich su', 'het han',
  'tu choi', 'cho phep', 'kiem tra', 'ket qua', 'so luong',
  'don vi', 'dich vu', 'danh muc', 'phan quyen', 'tai khoan',
  'khong the', 'khong co', 'chua co', 'chua duoc', 'hay chon',
  'hay nhap', 'nhap lai', 'thu lai', 'quay lai', 'tiep tuc',
  'hoan thanh', 'dang tai', 'xu ly', 'gap loi', 'truy cap',
  'bi tu choi', 'du quyen', 'ho ten', 'ngay sinh', 'gioi tinh',
  'phong ban', 'gia ban', 'ton kho', 'han su dung', 'quyet dinh',
  'van ban', 'thong tu', 'nghi dinh', 'phai co', 'da xoa',
  'da luu', 'co so', 'ung dung', 'thu phi', 'bac si', 'chuc vu',
  'dan toc', 'quoc tich', 'chan doan', 'khu benh', 'ma loi',
  'tinh chat', 'cach dung', 'dang bao che', 'phan loai',
  'phuong thuc', 'nhap xuat', 'tra tien', 'tien mat', 'khoan thu',
  'phuc hoi', 'gioi thieu', 'tu dien', 'toan cuc',
  'du lieu co ban', 'chung hau', 'dong y', 'vi tri',
  'xet nghiem', 'phi xet', 'kham ngoai', 'ngoai tru', 'so kham',
  'tong quan', 'khong tim thay', 'da xay ra', 'bieu tuong',
  'bieu mau', 'co so du lieu', 'du lieu co so', 'trang dang nhap',
  'cap quyen', 'thu quyen', 'hieu luc', 'vo hieu', 'dong bo',
  'tu tra', 'gia ban le', 'nha san xuat', 'dang ky', 'thuong mai',
  'noi tru', 'can lam sang',
  'su dung', 'noi dung', 'chuc nang', 'tinh nang', 'thoi gian',
  'huong dan', 'lien he', 'trang chu', 'sao luu', 'khoi phuc',
  'tai xuong', 'tai len', 'phien ban', 'tro giup', 'dia diem',
  'vi du', 'thoi gian cho', 'danh sach duoc phep', 'ma thao tac',
  // Vòng 19 S4: cụm trong khối chú thích đã thêm dấu.
  'gia tri', 'chac chan', 'dang hong', 'huu han', 'trung thuc',
  'khai bao', 'ma tho', 'o luoi', 'hien thi', 'khong khop',
  'chuoi trang', 'chuoi that', 'phan trang gia', 'nguyen thap',
];

// Tên riêng/thuật ngữ chuẩn giữ nguyên, không phải thiếu dấu.
const ALLOWLIST = [
  'Viet HIS', 'Base Web', 'ICD-10', 'BHYT', 'Email', 'WeChat',
  'Fax', 'Excel', 'Redis',
  // Vòng 36 S1: trích nguyên văn thương hiệu bị cắt, tên route
  // kỹ thuật, và "chu trình" viết không dấu là đúng chính tả.
  'Viet H…',
  'chu trình',
];

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
// CJK gồm Hán, kana và Hangul; viết bằng mã thoát để chính tệp
// kiểm tra này không chứa ký tự CJK nguyên văn.
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g;

function clean(s: string, stripQuotes: boolean): string {
  let out = s;
  for (const a of ALLOWLIST) out = out.split(a).join(' x ');
  out = out.replace(/`[^`]*`/g, ' ');
  if (stripQuotes) {
    // Ví dụ trích dẫn nguyên văn trong chú thích (chuỗi gốc của
    // máy chủ, mẫu không dấu để đối chiếu) không phải văn xuôi.
    out = out.replace(/'[^']*'/g, ' ').replace(/"[^"]*"/g, ' ');
  }
  return out
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ')
    .replace(/\S*[/?=&]\S*/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+_[A-Za-z0-9_]+\b/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\b(?:dot|round|r)-?\d+\b/gi, ' ');
}

function violationsIn(text: string, stripQuotes = true): string[] {
  const c = ` ${clean(text, stripQuotes)
    .replace(/[^\x00-\x7f]/g, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const words = c.split(' ').filter(Boolean);
  const out: string[] = [];
  for (const w of words) if (STRONG.has(w)) out.push(w);
  for (const p of PHRASES) if (c.includes(` ${p} `)) out.push(p);
  return out;
}

function walk(dir: string, skip: string[] = []): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || skip.includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, skip));
    else out.push(p);
  }
  return out;
}

interface Hit { file: string; line: number; tokens: string[]; text: string }

function commentLines(raw: string): Array<{ line: number; text: string }> {
  const out: Array<{ line: number; text: string }> = [];
  let inBlock = false;
  raw.split('\n').forEach((line, idx) => {
    const s = line.trim();
    let comment: string | null = null;
    if (inBlock) {
      comment = s;
      if (s.includes('*/')) inBlock = false;
    } else if (s.startsWith('/*')) {
      comment = s;
      inBlock = !s.slice(2).includes('*/');
    } else if (s.startsWith('*') && !s.startsWith('*/')) {
      comment = s;
    } else if (s.startsWith('//')) {
      comment = s;
    } else if (s.startsWith('<!--')) {
      comment = s;
    } else {
      const m = line.match(/\s\/\/\s(.*)$/);
      if (m) comment = m[1];
    }
    if (comment !== null) out.push({ line: idx + 1, text: comment });
  });
  return out;
}

function scanSrcComments(): { hits: Hit[]; files: number; comments: number } {
  const files = walk(srcRoot)
    .filter((p) => ['.ts', '.tsx', '.css', '.svg'].includes(extname(p)))
    .sort();
  const hits: Hit[] = [];
  let comments = 0;
  for (const p of files) {
    const rel = relative(srcRoot, p);
    for (const c of commentLines(readFileSync(p, 'utf8'))) {
      comments += 1;
      const tokens = violationsIn(c.text);
      if (tokens.length > 0) {
        hits.push({ file: `src/${rel}`, line: c.line, tokens, text: c.text.slice(0, 140) });
      }
    }
  }
  return { hits, files: files.length, comments };
}

function docFiles(): string[] {
  const docs = readdirSync(join(appRoot, 'docs'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => join(appRoot, 'docs', f));
  return [...docs, join(appRoot, 'README.md'), join(appRoot, 'ROUTE-INVENTORY.md')].sort();
}

function scanDocs(): { hits: Hit[]; files: number; lines: number } {
  const hits: Hit[] = [];
  let lines = 0;
  for (const p of docFiles()) {
    const rel = relative(appRoot, p);
    let inFence = false;
    readFileSync(p, 'utf8').split('\n').forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      lines += 1;
      // Tài liệu không bỏ qua trích dẫn trong dấu nháy: văn xuôi
      // tài liệu phải đủ dấu kể cả khi nhắc chuỗi hiển thị.
      const tokens = violationsIn(line, false);
      if (tokens.length > 0) {
        hits.push({ file: rel, line: idx + 1, tokens, text: line.trim().slice(0, 140) });
      }
    });
  }
  return { hits, files: docFiles().length, lines };
}

const CONFIG_FILES = [
  '.env.local.example',
  'package.json',
  'next.config.ts',
  'playwright.config.ts',
  'playwright.dot55.config.ts',
  'playwright.dot56.config.ts',
  'playwright.dot62.config.ts',
  'tailwind.config.ts',
  'vitest.config.ts',
  'postcss.config.mjs',
];

// CJK còn lại trong toàn ứng dụng, phân loại theo nguồn gốc.
// Không mục nào là chuỗi giao diện tự viết: dữ liệu gốc của máy
// chủ/dữ liệu mẫu trong cơ sở dữ liệu demo, hoặc khoảng ký tự
// trong biểu thức kiểm tra. Thêm CJK mới ngoài danh sách này,
// hoặc một mục hết CJK mà chưa gỡ, đều làm kiểm tra đỏ.
const CJK_ALLOWLIST: Array<{ file: string; reason: string }> = [
  { file: 'tests/e2e/dot62.spec.ts', reason: 'kỳ vọng tên hạng mục thu phí gốc trong cơ sở dữ liệu demo' },
  { file: 'tests/fixtures/dot62-probe/ep2-medicine-list.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/fixtures/dot62-probe/ep2b-medicine-by-ypdm.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/fixtures/dot62-probe/ep3-medicine-page.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/fixtures/dot62-probe/ep3b-medicine-page-kw.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/fixtures/dot62-probe/ep5-chargeitem-page.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/fixtures/dot62-probe/ep5b-chargeitem-page-code.json', reason: 'bằng chứng thăm dò nguyên văn từ máy chủ, không tự dịch' },
  { file: 'tests/unit/diagnose-dot119.test.ts', reason: 'dòng chẩn đoán mẫu nguyên văn từ cơ sở dữ liệu demo' },
  { file: 'tests/unit/dot2072-diagnose-guard.test.ts', reason: 'dòng chẩn đoán mẫu nguyên văn từ cơ sở dữ liệu demo' },
  { file: 'tests/unit/dot-r15-s5-premium-ocean.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r17-s4-premium-ocean.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot3354-baseweb-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot3377-baseweb-favicon-manifest.test.ts', reason: 'khoảng ký tự CJK và mẫu bệnh viện trong kiểm tra' },
  { file: 'tests/unit/dot3389-baseweb-livecheck112-plan.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot3392-viet-dau.test.ts', reason: 'mẫu danh mục thuốc nguyên văn để chứng minh bộ quét' },
  { file: 'tests/unit/dot3398-baseweb-viet-dau-a11y.test.ts', reason: 'mẫu danh mục thuốc nguyên văn để chứng minh bộ quét' },
  { file: 'tests/unit/dot3410-baseweb-ocean-css.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot3418-baseweb-ocean-components.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot3422-baseweb-ocean-shell-a11y.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/r13-s6-baseweb-crud-ocean.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round13-s1-shell-ocean.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round13-s3-co-so-ung-dung.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round14-s3-ui-auth.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round16-s1-auth-checkstate.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 23 S5: bổ sung 6 tệp kiểm tra vòng 19–22 thêm sau khi
  // danh sách này chốt; cả 6 chỉ chứa khoảng ký tự CJK trong
  // biểu thức kiểm tra, không phải chuỗi hiển thị.
  { file: 'tests/unit/dot-r22-s6b-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round19-s3b-premium.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round20-s3-premium.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round20-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round21-s3-premium.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round21-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 36 S1: tệp kiểm tra vòng 23–35 thêm sau; chỉ khoảng ký tự CJK trong biểu thức.
  { file: 'tests/unit/dot-r23-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r24-s1-ledger-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r24-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r25-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r26-s6b-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r27-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r28-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r29-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r30-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r31-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r32-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r33-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/dot-r34-s6b-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round25-s1-mvc-inventory.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round25-s4b-a11y.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round26-s4-a11y.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round28-s4-a11y.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round31-s3-a11y.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round35-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 38 S4: tệp kiểm tra vòng 36 thêm sau; chỉ khoảng ký tự CJK trong biểu thức.
  { file: 'tests/unit/round36-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 41 S5: tệp kiểm tra vòng 39–40 thêm sau khi danh sách
  // chốt ở vòng 38; đã đối chiếu từng dòng chứa CJK, cả hai chỉ
  // có khoảng ký tự trong biểu thức not.toMatch để cấm CJK trong
  // tài liệu, không phải chuỗi hiển thị hay dữ liệu gốc.
  { file: 'tests/unit/round39-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round40-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 45 S1: tệp kiểm tra tài liệu vòng 41–44 thêm sau; đã đối
  // chiếu từng dòng chứa CJK, chỉ khoảng ký tự trong biểu thức
  // not.toMatch để cấm CJK, không phải chuỗi hiển thị/dữ liệu gốc.
  { file: 'tests/unit/round41-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round42-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round43-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round44-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 46 S3: tệp kiểm tra tài liệu vòng 45 thêm sau khi danh
  // sách này chốt ở vòng 45 S1 nên guard đỏ sẵn ở nền f476ca0c6;
  // đã đối chiếu, cũng chỉ khoảng ký tự trong biểu thức not.toMatch.
  { file: 'tests/unit/round45-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 52 S1: tệp kiểm tra vòng 47–51 thêm sau khi danh sách
  // chốt ở vòng 46; đã đối chiếu từng dòng chứa CJK: tệp tài liệu
  // chỉ có khoảng ký tự trong biểu thức not.toMatch, tệp dấu
  // tiếng Việt chỉ có mẫu tự chứng minh bộ quét bắt được CJK.
  { file: 'tests/unit/round47-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round48-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round49-s5-diacritics.test.ts', reason: 'mẫu CJK tự chứng minh bộ quét dấu tiếng Việt' },
  { file: 'tests/unit/round49-s6-docs-guard.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round50-s5-diacritics.test.ts', reason: 'mẫu CJK tự chứng minh bộ quét dấu tiếng Việt' },
  { file: 'tests/unit/round50-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round51-s5-diacritics.test.ts', reason: 'mẫu CJK tự chứng minh bộ quét dấu tiếng Việt' },
  { file: 'tests/unit/round51-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  // Vòng 54 S6: tệp kiểm tra tài liệu vòng 52-53 thêm sau khi
  // danh sách này chốt ở vòng 52 S1 nên guard đỏ sẵn ở nền
  // 2aba93792; đã đối chiếu, chỉ khoảng ký tự CJK trong biểu
  // thức not.toMatch để cấm CJK, không phải chuỗi hiển thị.
  // Guard vòng 54 dùng mã thoát Unicode nên không thêm mục mới.
  { file: 'tests/unit/round52-s5-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
  { file: 'tests/unit/round53-s6-docs.test.ts', reason: 'khoảng ký tự CJK trong biểu thức kiểm tra' },
];

function scanCjk(): Map<string, number> {
  const found = new Map<string, number>();
  // shots là ảnh chụp lịch sử kèm báo cáo cũ, không phải văn
  // xuôi hiện hành; tệp nhị phân png/ico không có lớp chữ.
  for (const p of walk(appRoot, ['shots'])) {
    if (['.png', '.ico'].includes(extname(p))) continue;
    const text = readFileSync(p, 'utf8');
    const n = text.match(CJK)?.length ?? 0;
    if (n > 0) found.set(relative(appRoot, p), n);
  }
  return found;
}

const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('vòng 19 S4 tiếng Việt có dấu chú thích/tài liệu/cấu hình + phân loại CJK', () => {
  it('quét đủ chú thích toàn src, 0 dòng thiếu dấu', () => {
    const { hits, files, comments } = scanSrcComments();
    expect(files).toBeGreaterThanOrEqual(153);
    expect(comments).toBeGreaterThanOrEqual(1500);
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('quét đủ văn xuôi tài liệu docs + README + ROUTE-INVENTORY, 0 dòng thiếu dấu', () => {
    const { hits, files, lines } = scanDocs();
    expect(files).toBeGreaterThanOrEqual(50);
    expect(lines).toBeGreaterThanOrEqual(5000);
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('tệp cấu hình và mô tả package đủ dấu, 0 CJK, không từ mượn vòng 19', () => {
    for (const rel of CONFIG_FILES) {
      const text = readFileSync(join(appRoot, rel), 'utf8');
      expect(text.match(CJK) ?? [], rel).toEqual([]);
    }
    const env = readFileSync(join(appRoot, '.env.local.example'), 'utf8');
    for (const line of env.split('\n').filter((l) => l.trim().startsWith('#'))) {
      expect(violationsIn(line), line).toEqual([]);
      expect(line.toLowerCase()).not.toMatch(/\b(copy|staging|redirect|login)\b/);
    }
    expect(env).toContain('# Sao chép thành .env.local.');
    expect(env).toContain('môi trường kiểm thử (dùng cho chuyển hướng đăng nhập)');
    expect(env).toContain('cổng kiểm thử riêng');
    const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8')) as {
      description: string;
    };
    expect(violationsIn(pkg.description, false)).toEqual([]);
    // Tên tệp public là ảnh biểu tượng, không chứa CJK.
    for (const name of readdirSync(join(appRoot, 'public'))) {
      expect(name.match(CJK) ?? [], name).toEqual([]);
    }
  });

  it('CJK toàn ứng dụng chỉ nằm trong danh sách cho phép có lý do, không stale', () => {
    const found = scanCjk();
    expect([...found.keys()].sort()).toEqual(
      CJK_ALLOWLIST.map((a) => a.file).sort(),
    );
    for (const a of CJK_ALLOWLIST) {
      expect(existsSync(join(appRoot, a.file)), a.file).toBe(true);
      expect(found.get(a.file) ?? 0, a.file).toBeGreaterThan(0);
      expect(a.reason.length).toBeGreaterThan(10);
      // Không mục nào thuộc bề mặt hiển thị/tài liệu/cấu hình.
      expect(a.file.startsWith('tests/'), a.file).toBe(true);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua trích dẫn và tên riêng', () => {
    expect(violationsIn(undiacritized('// không khớp lưới hiển thị'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Tài liệu hướng dẫn người dùng'))).not.toEqual([]);
    expect(violationsIn('// nhãn Việt theo mã giá trị, không đoán')).toEqual([]);
    expect(violationsIn('// mẫu gốc "Benh vien" và \'Quan tri vien\' giữ nguyên văn')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT · Email')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Khu theo khoa')).toEqual([]);
    expect('\u75c5\u9662'.match(CJK)).toHaveLength(2);
  });

  it('chú thích đã thêm dấu vòng 19, bản cũ không còn', () => {
    const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');
    for (const rel of [
      join('app', 'api', 'danh-muc', 'chan-doan', 'route.ts'),
      join('app', 'api', 'danh-muc', 'hang-muc-thu-phi', 'route.ts'),
      join('app', 'api', 'danh-muc', 'thuoc', 'route.ts'),
      join('app', 'api', 'nguoi-dung', 'route.ts'),
    ]) {
      expect(read(rel), rel).toContain('thành phân trang giả (mẫu sett');
      expect(read(rel), rel).toContain('dạng hỏng -> NaN -> 400 như giá trị âm/0 cũ');
      expect(read(rel), rel).not.toContain('thanh phan trang gia');
    }
    const crud = read(join('components', 'BaseCrudClient.tsx'));
    expect(crud).toContain('// dot-2041: KHÔNG cắt 80 — fmt là nền của rowIdentity');
    expect(crud).toContain('chuỗi trắng cũng');
    expect(crud).not.toContain('KHONG cat 80');
    const cell = read(join('lib', 'catalog-cell-text.ts'));
    expect(cell).toContain('nhãn Việt theo mã giá trị (zt/yplx) khi cột khai báo');
    expect(cell).not.toContain('nhan Viet theo ma gia tri');
    const catalog = read(join('app', 'du-lieu-co-ban', 'CatalogClient.tsx'));
    expect(catalog).toContain("rác -> '' rồi fallback String(i), mã đệm trim");
    expect(catalog).not.toContain('rac ->');
  });
});
