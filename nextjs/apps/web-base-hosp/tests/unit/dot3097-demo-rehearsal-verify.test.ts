import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3097 kiểm chứng kịch bản demo tối 30/12 (dot-3093),
 * cơ sở V2.2 b91e525f7. Quy trình sáu bước: Planning (đối
 * chiếu mười sáu tuyến với trang thật, sổ ZZFAKE từng chặng
 * với dot-3036/dot-3095, tồn đọng hiển thị với sổ pilot) →
 * Review (senior tự phê duyệt: sửa khẳng định sai "không chữ
 * Trung Quốc hiển thị" vì màn tổ chức còn sáu ký tự Trung
 * Quốc ở tên tổ chức demo; ghi rõ chặng không có ZZFAKE thay
 * vì câu điều kiện mơ hồ) → Development (chỉ sửa tài liệu
 * kịch bản + khóa này) → Testing (targeted vitest khóa này
 * cùng dot3093/dot3095; scanner tự chứng minh bắt mẫu sai;
 * không đăng nhập, không dựng bản nặng) → Review (mọi tuyến
 * có trang thật, tiếng Việt có dấu, ZZFAKE rõ từng chặng) →
 * Publishing (commit cục bộ chờ parent; không hợp nhất, không
 * đẩy, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const doc = read('docs/kich-ban-demo-toi-30-12-dot3093.md');
const seedDoc = read('docs/demo-data-flow-dot3036.md');
const gonogoDoc = read('docs/demo-gonogo-zzfake-dot3095.md');
const pilotDoc = read('docs/pilot100-tracker.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const EXPECTED_ROUTES = [
  '/login',
  '/',
  '/gioi-thieu',
  '/to-chuc',
  '/to-chuc/khoa-phong',
  '/to-chuc/nhan-vien',
  '/to-chuc/nguoi-dung',
  '/to-chuc/vai-tro',
  '/to-chuc/phan-quyen',
  '/to-chuc/menu',
  '/du-lieu-co-ban/thuoc',
  '/du-lieu-co-ban/chan-doan',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/giuong-benh',
  '/thong-bao',
  '/he-thong/tu-van',
];

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

// Âm tiết trần chắc chắn thiếu dấu trong ngữ cảnh kịch bản này
// (không gồm âm tiết trần hợp lệ như trang, trung, khi, theo).
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long chuc dau that mau buoi chuan hien thi ' +
    'toan bo tuyen bo bat ngo luot'
  ).split(' '),
);

function bareViolations(text: string): string[] {
  const prose = text
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const words = prose.match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

function stages(): string[] {
  return doc
    .split(/### Chặng \d/)
    .slice(1)
    .map((part) => norm(part.split('\n## ')[0]));
}

describe('dot-3097 tuyến kịch bản là trang thật', () => {
  it('đúng mười sáu tuyến, mỗi tuyến có page.tsx thật xuất mặc định', () => {
    const routes = [...doc.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
    expect([...new Set(routes)].sort()).toEqual(
      [...EXPECTED_ROUTES].sort(),
    );
    for (const route of EXPECTED_ROUTES) {
      const file =
        route === '/'
          ? join(appRoot, 'src/app/page.tsx')
          : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
      expect(existsSync(file), `${route} -> ${file}`).toBe(true);
      expect(statSync(file).size, route).toBeGreaterThan(0);
      const src = readFileSync(file, 'utf8');
      expect(src, route).toContain('export default');
      // Trang trình diễn không phải trang chuyển hướng hay
      // trang không tìm thấy đội lốt, mã nguồn không chữ
      // Trung Quốc.
      expect(src, route).not.toContain('redirect(');
      expect(src, route).not.toContain('notFound(');
      expect(src, route).not.toMatch(CJK);
    }
    expect(norm(doc)).toContain('kiểm chứng lại ở dot-3097');
    expect(doc).toContain('`b91e525f7`');
  });
});

describe('dot-3097 ZZFAKE ghi rõ từng chặng', () => {
  it('mỗi chặng có mục dữ liệu ZZFAKE/thật và nội dung riêng', () => {
    const parts = stages();
    expect(parts).toHaveLength(6);
    const perStage: string[][] = [
      ['ZZFAKE chưa xuất hiện ở chặng này', 'nói trước quy ước ZZFAKE'],
      [
        '`ZZFAKE137` và `ZZFAKE_TOP`',
        'một khoa/phòng mã `ZZFAKE`',
        'năm nhân viên ZZFAKE',
        'vai trò giả không có quyền cấp sẵn ở màn phân quyền',
        'màn menu không có dòng ZZFAKE',
      ],
      [
        'chặng này không có dòng ZZFAKE theo lần rà dot-3036',
        'thuốc không dòng ZZFAKE, chẩn đoán không dòng ZZFAKE',
        'dòng ZZFAKE bất ngờ',
      ],
      [
        'chặng này không có dòng ZZFAKE theo lần rà dot-3036',
        'hạng mục phí không dòng ZZFAKE, giường bệnh không dòng ZZFAKE',
        'dòng phí giả họ `ZZFAKE137` bất ngờ xuất hiện',
      ],
      [
        'màn thông báo không có dòng ZZFAKE',
        'không gửi thông báo giả',
        'chuyên gia hội chẩn giả `ZZFAKE169A/B` ở khoa `KS01`',
        'dòng tư vấn giả `ZZFAKE139`',
      ],
      [
        'chặng này không có dòng ZZFAKE mới',
        'dọn sạch đếm về không trước go-live',
      ],
    ];
    parts.forEach((part, i) => {
      expect(part, `chặng ${i + 1}`).toContain(
        '**Dữ liệu ZZFAKE/thật:**',
      );
      perStage[i].forEach((needle) => {
        expect(part, `chặng ${i + 1}: ${needle}`).toContain(needle);
      });
    });
  });

  it('khẳng định ZZFAKE khớp sổ nguồn dot-3036 và dot-3095', () => {
    const seed = norm(seedDoc);
    // Đếm không dòng ZZFAKE ở thuốc, chẩn đoán, phí, giường.
    for (const row of [
      '| `xt_yp` (thuốc) | 308 | 0 |',
      '| `xt_zd` (chẩn đoán) | 37.781 | 0 |',
      '| `xt_sfxm` (hạng mục phí) | 5.854 | 0 |',
      '| `xt_cw` (giường bệnh) | 20 | 0 |',
      '| `Sys_Module` | 58 | 0 |',
      '1 (mã `ZZFAKE`)',
      '`ZZFAKE169A/B`, `ZZFAKE_ROOT`, `ZZFAKE_MENU_A/B`',
    ]) {
      expect(seed, row).toContain(row);
    }
    expect(norm(gonogoDoc)).toContain(
      'ZZFAKE xuất hiện: không có trong danh mục thuốc và chẩn đoán',
    );
    expect(norm(doc)).not.toContain('ZZFAKE là dữ liệu thật');
  });
});

describe('dot-3097 tiếng Việt có dấu và tồn đọng hiển thị nói thẳng', () => {
  it('scanner tự chứng minh bắt mẫu thiếu dấu, bỏ qua mẫu đúng', () => {
    expect(
      bareViolations('To chuc khong co du lieu that, toan bo thieu dau'),
    ).toEqual(
      expect.arrayContaining(['chuc', 'khong', 'co', 'that', 'dau']),
    );
    expect(
      bareViolations('Tổ chức không có dữ liệu thật, toàn bộ có dấu'),
    ).toEqual([]);
    expect(CJK.test('医院')).toBe(true);
  });

  it('toàn bộ kịch bản không chữ Trung Quốc, không âm tiết trần', () => {
    expect(doc).not.toMatch(CJK);
    expect(bareViolations(doc)).toEqual([]);
  });

  it('không khẳng định hết chữ Trung Quốc khi màn tổ chức còn sáu ký tự', () => {
    // Nguồn sự thật: sổ pilot và sổ dot-3095 đều ghi tồn đọng.
    expect(norm(pilotDoc)).toContain('còn 6 ký tự CJK (tên tổ chức demo)');
    expect(norm(gonogoDoc)).toContain(
      'còn sáu ký tự Trung Quốc ở tên tổ chức demo',
    );
    const flat = norm(doc);
    // Khẳng định sai cũ đã bị gỡ, thay bằng câu nói thẳng.
    expect(flat).not.toContain(
      'chữ hiển thị tiếng Việt có dấu đầy đủ, không chữ Trung Quốc hiển thị',
    );
    for (const needle of [
      'tên tổ chức demo ở màn tổ chức còn sáu ký tự Trung Quốc',
      'không tuyên bố toàn bộ chữ hiển thị đã hết ký tự Trung Quốc',
      'tên một số dòng giả không có dấu do cột mã hóa cũ',
      'không tuyên bố tên dòng giả đạt chuẩn hiển thị có dấu',
      'Sao còn chữ Trung Quốc trên màn tổ chức?',
      'Residual hiển thị',
    ]) {
      expect(flat, needle).toContain(needle);
    }
    // Tồn đọng phải nằm ngay ở chặng hai, nơi màn tổ chức hiện.
    expect(stages()[1]).toContain('sáu ký tự Trung Quốc');
    expect(stages()[1]).toContain('cột mã hóa cũ');
  });
});
