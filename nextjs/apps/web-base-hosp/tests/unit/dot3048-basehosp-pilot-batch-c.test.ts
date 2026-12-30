import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayMenuLabel } from '@/lib/dynamic-menu';

/**
 * dot-3048 pilot batch C vòng 51–75 (họ hệ thống/từ điển/thông
 * báo/chung, targeted/static/unit, không đăng nhập, không POST):
 * khóa kịch bản giới thiệu sản phẩm tiếng Việt có dấu và ba sửa
 * chữa nhỏ phát hiện trong batch — khóa từ điển menu suy từ nhãn
 * có dấu (vòng 75), DynamicMenuNav áp displayMenuLabel khi render
 * (vòng 75; mẫu 3 qua menuDisplayLabel ở component, vẫn ủy quyền
 * displayMenuLabel và bổ sung chuẩn hóa 3 nhãn nhóm gốc DB thiếu
 * dấu), phản hồi must-change của /api/menu bọc no-store
 * (vòng 71). Quy trình sáu bước ghi trong tài liệu kịch bản.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot3048 pilot batch C vòng 51–75', () => {
  it('kịch bản giới thiệu sản phẩm đủ mục, đúng route thật, tiếng Việt có dấu', () => {
    const doc = read('docs/kich-ban-demo-gioi-thieu-san-pham.md');
    for (const heading of [
      '## 1. Thông điệp mở đầu',
      '## 2. Kịch bản mười lăm phút theo luồng thật',
      '## 3. Bản rút gọn năm phút',
      '## 4. Chuẩn bị trước buổi giới thiệu',
      '## 5. An toàn dữ liệu trong lúc trình diễn',
      '## 6. Giới hạn cần nói thẳng và bước tiếp theo',
      '## 7. Câu hỏi thường gặp',
      '## 8. Xử lý sự cố trong buổi giới thiệu',
    ]) {
      expect(doc).toContain(heading);
    }
    // Họ batch C phải có mặt trong kịch bản: hệ thống, từ điển,
    // thông báo và phần chung (trang chủ/giới thiệu).
    for (const route of [
      '/he-thong/cau-hinh-toan-cuc',
      '/he-thong/bao-cao',
      '/he-thong/thu-vien-chung',
      '/he-thong/dang-ky-truy-cap',
      '/he-thong/tu-van',
      '/tu-dien',
      '/tu-dien/loai-tu-dien',
      '/thong-bao',
      '/gioi-thieu',
    ]) {
      expect(doc).toContain(route);
    }
    // Trung thực trình diễn: dữ liệu giả ghi rõ, không hứa quá phạm vi.
    expect(doc).toContain('ZZFAKE');
    expect(doc).toContain('không nút');
    expect(doc).toContain('giới hạn');
    // Tiếng Việt có dấu thật, không phải bản không dấu.
    expect(doc).toContain('cổng quản trị bệnh viện');
    expect(doc).toContain('Đăng nhập đúng một lần');
  });

  it('bí danh menu giữ nguyên sau khi suy khóa từ nhãn có dấu (vòng 75)', () => {
    expect(displayMenuLabel('Menu he thong')).toBe('Menu hệ thống');
    expect(displayMenuLabel('Quan ly vai tro')).toBe('Quản lý vai trò');
    expect(displayMenuLabel('Khu phong')).toBe('Khu / Buồng bệnh');
    expect(displayMenuLabel('Khu buong benh')).toBe('Khu / Buồng bệnh');
    expect(displayMenuLabel('Quan tri vien')).toBe('Quản trị viên');
    expect(displayMenuLabel('Tu dien')).toBe('Từ điển');
    expect(displayMenuLabel('Thong bao')).toBe('Thông báo');
    // Tên tùy biến đã có dấu ngoài từ điển giữ nguyên.
    expect(displayMenuLabel('Phòng khám chuyên gia')).toBe(
      'Phòng khám chuyên gia',
    );
    const lib = read('src/lib/dynamic-menu.ts');
    expect(lib).not.toContain("'menu he thong':");
    expect(lib).toContain('menuLabelKey(alias)');
  });

  it('DynamicMenuNav mẫu 3 áp menuDisplayLabel cho cả lá và nhóm, vẫn ủy quyền displayMenuLabel (vòng 75)', () => {
    const nav = read('src/components/DynamicMenuNav.tsx');
    expect(nav).toContain('displayMenuLabel,');
    // Mẫu 3: cả lá (Link) và nhóm (p) render qua menuDisplayLabel;
    // helper tra bảng chuẩn hóa 3 nhãn nhóm gốc DB thiếu dấu ngoài
    // từ điển lib trước, còn lại ủy quyền displayMenuLabel(label,
    // href) như vòng 75 — khóa cả hai lớp, không render nhãn thô.
    expect(
      nav.match(/menuDisplayLabel\(item\.label, item\.href\)/g),
    ).toHaveLength(2);
    expect(nav).toContain(
      'MENU_GROUP_LABEL_OVERRIDES[key] ?? displayMenuLabel(label, href)',
    );
    expect(nav).toContain("'co so du lieu': 'Cơ sở dữ liệu'");
    expect(nav).toContain(
      "'cong cu bao hiem y te': 'Công cụ bảo hiểm y tế'",
    );
    expect(nav).toContain("'bao cao quan ly': 'Báo cáo quản lý'");
    expect(nav).not.toContain('{item.label}');
  });

  it('mọi phản hồi /api/menu bọc no-store, kể cả must-change (vòng 71)', () => {
    const route = read('src/app/api/menu/route.ts');
    const get = route.slice(route.indexOf('export async function GET'));
    const returns = get.match(/\breturn /g) ?? [];
    const wrapped = get.match(/return noStore\(/g) ?? [];
    expect(returns.length).toBeGreaterThanOrEqual(5);
    expect(wrapped.length).toBe(returns.length);
    expect(route).toContain('if (mustChange) return noStore(mustChange);');
  });
});
