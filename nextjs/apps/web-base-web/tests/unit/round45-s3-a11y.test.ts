import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 45 slice S3 web-base-web — rà soát accessibility + tiếng
 * Việt có dấu trên toàn bộ src/app/**\/page.tsx và src/components
 * (trừ Shell.tsx, thuộc slice khung).
 *
 * Lỗi thật đã sửa:
 * 1) Hai bảng trang chủ (kết quả kiểm tra kết nối, danh sách cách
 *    dùng thuốc) chỉ bọc div thường, trong khi mọi bảng khác của
 *    cổng đều có vùng role=region tabIndex=0 có nhãn để người
 *    dùng bàn phím cuộn ngang được khi bảng tràn trên màn hình
 *    hẹp — nay bổ sung đúng mẫu đó kèm viền tiêu điểm.
 * 2) Biểu mẫu tìm kiếm cách dùng thuốc ở trang chủ khai
 *    role=search nhưng không có aria-label, landmark tìm kiếm
 *    không tên — nay gắn nhãn tiếng Việt có dấu.
 * 3) Chip phạm vi trang ở quan-tri/nguoi-dung (32px),
 *    quan-tri/nguoi-dung/[account] (32px), ung-dung/co-so (28px)
 *    và login (không khai chiều cao) thấp hơn chuẩn 44px mà các
 *    trang còn lại đang dùng — nay đồng bộ 44px.
 * 4) ClientsDataPanel: ô mã/tên ngắn trống chỉ hiện dấu gạch
 *    (trình đọc màn hình đọc dấu gạch vô nghĩa) và summary loại
 *    từ điển chỉ đọc mã loại trần — nay ô trống đọc rõ
 *    "Chưa có…" và summary có tiền tố ẩn "Loại từ điển:".
 *
 * Phần còn lại đã đạt tại nền và được khóa guard ở đây: 0 CJK,
 * 0 cụm tiếng Việt thiếu dấu hiển thị, mọi control tương tác
 * (trừ ô tích nằm trong nhãn ≥44px và AppButton dùng chung đã
 * khai min-h 44px) đều đạt đích chạm ≥44px, tương phản chữ/
 * placeholder đạt AA ≥4,5:1 và viền điều khiển/đường biểu đồ
 * đạt ≥3:1 cho thành phần giao diện.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const scopeFiles = [
  ...walk(join(appRoot, 'src/app')).filter((f) => f.endsWith('/page.tsx')),
  ...walk(join(appRoot, 'src/components')).filter(
    (f) => f.endsWith('.tsx') && !f.endsWith('/Shell.tsx'),
  ),
].sort();
const scope = scopeFiles.map((f) => ({
  rel: relative(appRoot, f),
  text: readFileSync(f, 'utf8'),
}));

const home = read('src/app/page.tsx');
const clientsPanel = read('src/components/ClientsDataPanel.tsx');
const appButton = readFileSync(
  join(appRoot, '..', '..', 'packages/ui-web/src/AppButton.tsx'),
  'utf8',
);

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 45 S3 — bảng trang chủ tới được bằng bàn phím', () => {
  it('bảng kết quả kiểm tra kết nối có vùng cuộn ngang có nhãn + tabIndex', () => {
    expect(home).toContain(
      'role="region" aria-label="Bảng kết quả kiểm tra kết nối hệ thống, cuộn ngang để xem thêm cột" tabIndex={0}',
    );
    expect(home).toContain('caption="Kết quả kiểm tra kết nối hệ thống"');
  });

  it('bảng danh sách cách dùng thuốc có vùng cuộn ngang có nhãn + tabIndex', () => {
    expect(home).toContain(
      'role="region" aria-label="Bảng danh sách cách dùng thuốc, cuộn ngang để xem thêm cột" tabIndex={0}',
    );
    expect(home).toContain('caption="Danh sách cách dùng thuốc"');
  });

  it('cả hai vùng bảng đều có viền tiêu điểm xanh mẫu 3 khi nhận focus', () => {
    const regions = home.match(
      /role="region" aria-label="Bảng [^"]+" tabIndex=\{0\} className="[^"]*focus-visible:outline-\[#003087\]"/g,
    );
    expect(regions).toHaveLength(2);
  });

  it('landmark tìm kiếm trang chủ có tên tiếng Việt có dấu, ô nhập có nhãn gắn đúng', () => {
    expect(home).toContain('role="search" aria-label="Tìm kiếm cách dùng thuốc"');
    expect(home).toContain('<label className="sr-only" htmlFor="q">');
    expect(home).toContain('id="q"');
  });
});

describe('vòng 45 S3 — hàng phạm vi trang đồng bộ 44px (vòng 73 S2: hết chip co cụm, trắng hết ngang căn trái)', () => {
  it('không còn min-h dưới 44px trong toàn phạm vi quét', () => {
    for (const { rel, text } of scope) {
      for (const m of text.matchAll(/min-h-\[(\d+)px\]/g)) {
        expect(Number(m[1]), `${rel}: ${m[0]}`).toBeGreaterThanOrEqual(44);
      }
    }
  });

  it('hàng ở quan-tri, ung-dung/co-so và login đều khai min-h 44px hết ngang', () => {
    for (const rel of [
      'src/app/quan-tri/nguoi-dung/page.tsx',
      'src/app/quan-tri/nguoi-dung/[account]/page.tsx',
      'src/app/ung-dung/co-so/page.tsx',
    ]) {
      expect(read(rel).match(/<li className="flex min-h-\[44px\] w-full/g), rel).toHaveLength(3);
    }
    expect(
      read('src/app/login/page.tsx').match(
        /<li className="flex min-h-\[44px\] w-full min-w-0 max-w-none items-center gap-2/g,
      ),
    ).toHaveLength(3);
  });
});

describe('vòng 45 S3 — ClientsDataPanel đọc rõ cho trình đọc màn hình', () => {
  it('ô mã/tên ngắn trống đọc "Chưa có…" thay vì chỉ dấu gạch', () => {
    expect(clientsPanel).toContain('<span className="sr-only">Chưa có mã cơ sở</span>');
    expect(clientsPanel).toContain('<span className="sr-only">Chưa có tên ngắn</span>');
    expect(clientsPanel.match(/<span aria-hidden="true">—<\/span>/g)).toHaveLength(2);
  });

  it('summary loại từ điển có tiền tố ẩn nêu ngữ cảnh trước mã loại', () => {
    expect(clientsPanel).toContain(
      '<span className="sr-only">Loại từ điển: </span>{typeCode}',
    );
  });
});

describe('vòng 45 S3 — quét toàn phạm vi: đích chạm, tiếng Việt, CJK', () => {
  it('mọi control tương tác đạt đích chạm ≥44px (trừ ô tích trong nhãn và AppButton dùng chung)', () => {
    // AppButton dùng chung tự khai min-height 44px cho mọi nút.
    expect(appButton).toContain('min-h-[44px]');
    const knownClass =
      /\b(btnCls|btnGhostCls|btnDangerCls|formBtnCls|formBtnGhostCls|formInputCls|inputCls|mau3\w*Cls|his-session-action)\b/;
    const offenders: string[] = [];
    for (const { rel, text } of scope) {
      // Bỏ chú thích khối để thẻ nhắc trong comment không bị quét nhầm.
      const stripped = text.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of stripped.matchAll(
        /<(button|input|select|textarea|a|Link|AppButton|summary)\b/g,
      )) {
        let i = m.index + m[0].length;
        let depth = 0;
        let quote: string | null = null;
        while (i < stripped.length) {
          const ch = stripped[i];
          if (quote) {
            if (ch === quote) quote = null;
          } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
          else if (ch === '{') depth += 1;
          else if (ch === '}') depth -= 1;
          else if (ch === '>' && depth === 0) break;
          i += 1;
        }
        const tag = stripped.slice(m.index, i + 1).replace(/\s+/g, ' ');
        if (m[1] === 'AppButton') continue;
        if (tag.includes('type="hidden"') || tag.includes('type="checkbox"')) continue;
        if (/min-h-\[(44|48)px\]/.test(tag)) continue;
        if (knownClass.test(tag)) continue;
        offenders.push(`${rel}: ${tag.slice(0, 140)}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('0 ký tự CJK trong toàn phạm vi quét', () => {
    for (const { rel, text } of scope) {
      expect(/[\u3400-\u9fff]/.test(text), rel).toBe(false);
    }
  });

  it('không cụm tiếng Việt thiếu dấu hiển thị trong toàn phạm vi quét', () => {
    const undiacritized = [
      'dang nhap', 'mat khau', 'tim kiem', 'nguoi dung', 'du lieu co ban',
      'danh muc', 'trang thai', 'ket noi', 'chua co du lieu', 'them moi',
      'cap nhat', 'huy bo', 'quay lai', 'chi tiet', 'phan quyen',
      'tai khoan', 'benh nhan', 'thong tin', 'cau hinh', 'he thong',
      'quan tri', 'tu dien', 'gioi thieu', 'xac nhan', 'thanh cong',
      'that bai', 'vui long', 'tat ca', 'hien thi', 'ghi chu',
      'dang xuat', 'mo khoa',
    ];
    for (const { rel, text } of scope) {
      const lower = text.toLowerCase();
      for (const phrase of undiacritized) {
        expect(lower.includes(phrase), `${rel}: "${phrase}"`).toBe(false);
      }
    }
  });
});

describe('vòng 45 S3 — tương phản AA', () => {
  it('mọi màu chữ hex và placeholder trong phạm vi đạt ≥4,5:1 trên trắng', () => {
    const colors = new Set<string>();
    for (const { text } of scope) {
      for (const m of text.matchAll(/(?:placeholder:)?text-\[#([0-9A-Fa-f]{6})\]/g)) {
        colors.add(m[1].toUpperCase());
      }
    }
    expect(colors.size).toBeGreaterThan(0);
    for (const hex of colors) {
      expect(contrast(hex, 'FFFFFF'), `#${hex}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('chữ trắng trên nút chính/hover/đỏ lỗi đạt AA, viền điều khiển đạt ≥3:1', () => {
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '00215C')).toBeGreaterThanOrEqual(4.5);
    // red-700 #B91C1C (nút phá hủy, chữ trạng thái lỗi).
    expect(contrast('FFFFFF', 'B91C1C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('B91C1C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    // Viền điều khiển #768692 và đường nội trú biểu đồ trên trắng.
    expect(contrast('768692', 'FFFFFF')).toBeGreaterThanOrEqual(3);
  });
});
