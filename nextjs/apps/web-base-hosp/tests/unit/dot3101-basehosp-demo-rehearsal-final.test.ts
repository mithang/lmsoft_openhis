import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3101 tập dượt cuối demo tối 30/12/2026 web-base-hosp,
 * cơ sở V2.2 599ccbdcf (461/461 mục, pilot 99+1+0), kế thừa
 * khóa dot-3080/dot-3088/dot-3093/dot-3099.
 * Quy trình 6 bước: Planning (kịch bản sáu chặng và chốt
 * GO/NO-GO đã có nhưng chưa có bản tập dượt cuối theo sổ
 * pilot 99 PASS + 1 PASS* vòng 11 + 0 FAIL, điều phối từng
 * phút) → Review (senior tự phê duyệt: giữ nguyên mười sáu
 * tuyến, slug và quy ước ZZFAKE đã khóa; nói thẳng residual,
 * không hứa ngoài portal đầu tiên, không nâng PASS* thành
 * PASS sạch) → Development (chỉ thêm tài liệu kịch bản +
 * khóa này) → Testing (targeted vitest dot3101, scanner tự
 * chứng minh bắt mẫu sai; không build Next, không login,
 * không staging vì web-checker riêng đang làm) → Review
 * (mọi route trong tài liệu có trang thật src/app, không
 * CJK/thiếu dấu, ZZFAKE ghi rõ từng chặng, Q&A residual
 * trung thực) → Publishing (commit cục bộ chờ parent;
 * không merge/push, không sửa code sản phẩm/Shell.tsx,
 * không qua portal khác, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md'),
  'utf8',
);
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

const EXPECTED_SLUGS = [
  '01-dang-nhap',
  '02-tong-quan',
  '03-gioi-thieu',
  '04-to-chuc',
  '05-khoa-phong',
  '06-nhan-vien',
  '07-nguoi-dung',
  '08-vai-tro',
  '09-phan-quyen',
  '10-menu',
  '11-thuoc',
  '12-chan-doan',
  '13-hang-muc-phi',
  '14-giuong-benh',
  '15-thong-bao',
  '16-hoi-chan',
];

function backtickRoutes(text: string): string[] {
  return [...text.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
}

function pageFile(route: string): string {
  return route === '/'
    ? join(appRoot, 'src/app/page.tsx')
    : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
}

describe('dot-3101 điều phối từng phút, sáu chặng và route thật', () => {
  it('đủ mười mốc phút 0:00–10:00 và sáu mốc chặng', () => {
    const minuteMarks = [
      '0:00–1:00',
      '1:00–2:00',
      '2:00–3:00',
      '3:00–4:00',
      '4:00–5:00',
      '5:00–6:00',
      '6:00–7:00',
      '7:00–8:00',
      '8:00–9:00',
      '9:00–10:00',
    ];
    minuteMarks.forEach((mark) => {
      expect(doc, mark).toContain(`| ${mark} |`);
    });
    const stageMarks = [
      '0:00–1:30',
      '1:30–3:30',
      '3:30–5:30',
      '5:30–7:30',
      '7:30–9:00',
      '9:00–10:00',
    ];
    stageMarks.forEach((mark) => {
      expect(doc.split(mark).length - 1, mark).toBeGreaterThanOrEqual(2);
    });
    expect(doc).toContain('599ccbdcf');
    expect(doc).toContain('1440×900');
    expect(doc).toContain('390×844');
    expect(norm(doc)).toContain('ba mươi hai ảnh dự phòng');
  });

  it('đủ sáu chặng, mỗi chặng có lời thoại, ZZFAKE riêng và đường lui', () => {
    const parts = doc
      .split(/### Chặng \d/)
      .slice(1)
      .map((part) => part.split('\n## ')[0]);
    expect(parts).toHaveLength(6);
    parts.forEach((part, i) => {
      expect(part, `chặng ${i + 1}`).toContain('**Lời thoại:**');
      expect(part, `chặng ${i + 1}`).toContain('**ZZFAKE chặng này:**');
      expect(part, `chặng ${i + 1}`).toContain('**Đường lui khi lỗi:**');
      expect(norm(part), `chặng ${i + 1}`).toContain('ảnh dự phòng');
      expect(norm(part), `chặng ${i + 1}`).toContain(
        'tải lại đúng một lần',
      );
    });
  });

  it('mọi route trong kịch bản tồn tại thật trong src/app, không route lạc', () => {
    const routes = backtickRoutes(doc);
    expect([...new Set(routes)]).toEqual(
      expect.arrayContaining(EXPECTED_ROUTES),
    );
    expect(new Set(routes).size).toBe(16);
    for (const route of routes) {
      expect(EXPECTED_ROUTES, route).toContain(route);
    }
    for (const route of EXPECTED_ROUTES) {
      const file = pageFile(route);
      expect(existsSync(file), `${route} -> ${file}`).toBe(true);
      expect(statSync(file).size, route).toBeGreaterThan(0);
      expect(readFileSync(file, 'utf8'), route).toContain(
        'export default',
      );
    }
    for (const slug of EXPECTED_SLUGS) {
      expect(doc, slug).toContain(`\`${slug}\``);
    }
  });
});

const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long'
  ).split(' '),
);

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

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

describe('dot-3101 guard tiếng Việt có dấu, không CJK', () => {
  it('scanner tự chứng minh bắt mẫu thiếu dấu và bỏ qua mẫu đúng', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(bareViolations('Bệnh viện không có dữ liệu giả')).toEqual([]);
    expect(CJK.test('医院')).toBe(true);
  });

  it('toàn bộ tài liệu tập dượt không CJK, không âm tiết trần thiếu dấu', () => {
    expect(doc).not.toMatch(CJK);
    expect(bareViolations(doc)).toEqual([]);
  });
});

describe('dot-3101 ZZFAKE từng chặng, pilot 99+1+0 và residual', () => {
  it('sổ ZZFAKE ghi rõ từng chặng, gồm chặng không có dòng giả', () => {
    const flat = norm(doc);
    const needles = [
      'Sổ ZZFAKE theo từng chặng',
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'ZZFAKE139',
      'Không có dòng ZZFAKE; nói trước quy ước ZZFAKE',
      'Không có dòng ZZFAKE ở thuốc và chẩn đoán',
      'Không có dòng ZZFAKE ở hạng mục phí và giường bệnh',
      'Thông báo không có dòng ZZFAKE',
      'Không có dòng ZZFAKE mới',
      'dữ liệu mẫu giả',
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật',
      'dọn sạch đếm về không trước go-live',
      'phải nói rõ ngay khi thấy',
    ];
    needles.forEach((needle) => {
      expect(flat, needle).toContain(needle);
    });
    expect(flat).not.toContain('ZZFAKE là dữ liệu thật');
    expect(flat).toContain(
      'Không bấm lưu trên biểu mẫu dữ liệu thật',
    );
  });

  it('sổ pilot 99 PASS + 1 PASS* vòng 11 + 0 FAIL và 461/461 mục', () => {
    const flat = norm(doc);
    expect(flat).toContain('461/461 mục');
    expect(flat).toContain('99 vòng PASS');
    expect(flat).toContain('1 vòng PASS*');
    expect(flat).toContain('0 vòng FAIL');
    expect(flat).toContain('99+1+0');
    expect(flat).toContain('vòng 11');
    expect(flat).toContain('chưa đạt 100/100 sạch');
    expect(flat).not.toContain('đã đạt 100/100');
    expect(flat).not.toContain('96 vòng PASS');
    expect(flat).not.toContain('3 vòng FAIL');
  });

  it('đủ dự phòng màn lỗi, bộ nhớ, phiên và GO/NO-GO tám cổng lõi', () => {
    const flat = norm(doc);
    const needles = [
      'Phương án dự phòng chung khi sự cố',
      'Một màn lỗi hoặc trắng',
      'Thiếu bộ nhớ hoặc máy chậm',
      'Phiên hết hạn hoặc bị đá về đăng nhập',
      'GO/NO-GO',
      'Tám cổng lõi',
      '`1433`',
      '`6379`',
      '`41142`',
      '`7001`',
      '`5208`',
      '`8015`',
      '`8016`',
      '`5333`',
      '`3533`',
      'sai một lần là dừng',
      'phiên trượt ba mươi phút',
      'giữ tắt để dành bộ nhớ',
      'không phải GO vận hành thật tại bệnh viện',
    ];
    needles.forEach((needle) => {
      expect(flat, needle).toContain(needle);
    });
  });

  it('đủ hỏi đáp residual trung thực và mục tồn đọng nói thẳng', () => {
    const flat = norm(doc);
    const needles = [
      'Hỏi đáp giới thiệu sản phẩm và residual',
      'Dữ liệu này là thật hay giả?',
      'Đã dùng thật cho bệnh viện được chưa?',
      'Pilot đạt bao nhiêu?',
      'Vòng PASS* vướng ở đâu?',
      'Các portal còn lại đâu?',
      'Sao trang chủ báo ba mục menu chưa hiển thị được?',
      'Thông báo đẩy tức thì có chạy không?',
      'Sao còn chữ Trung Quốc trên màn tổ chức?',
      'Đồng bộ bảo hiểm y tế đã nối chưa?',
      'Tồn đọng residual phải nói thẳng',
      'Residual pilot',
      'Residual dữ liệu',
      'Residual hiển thị',
      'Residual vận hành',
      'Residual phạm vi',
      'chưa nghiệm thu với nhân viên bệnh viện thật',
      'không bấm ẩn để che banner',
    ];
    needles.forEach((needle) => {
      expect(flat, needle).toContain(needle);
    });
  });
});
