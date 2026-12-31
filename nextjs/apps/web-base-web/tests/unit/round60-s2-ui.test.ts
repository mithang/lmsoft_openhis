import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 60 S2 web-base-web — giao diện mẫu 3 (thanh trên #003087,
 * menu ngang không sidebar, trắng nghiêm túc một xanh, nội dung
 * trải hết màn hình, không gradient/thẻ nhiều màu), chỉ src/app
 * và src/components trừ Shell.tsx.
 *
 * Khuyết hiển thị thật đã sửa: quy tắc globals.css nằm ngoài lớp
 * tiện ích Tailwind gắn vạch trái 4px theo màu chữ hiện tại
 * (currentColor) cho mọi role="alert" và p/div role="status"
 * trong main, thắng lớp border-l-* của component. Các vòng
 * 55–59 đã đặt màu chữ hộp ngoài theo vạch cho Mau3States và
 * nhiều hộp tải/lỗi/rỗng, nhưng Mau3Alert (6 nơi dùng: trang
 * chủ, biểu đồ người khám, đăng nhập) vẫn chữ tối #212b32 nên
 * vạch trái hiện xám đậm ở mọi mức, kể cả hộp lỗi đỏ; sáu hộp
 * cảnh báo/rỗng BaseCrudClient (residual vòng 59 đã ghi), hộp
 * buộc đổi mật khẩu + thông báo đổi mật khẩu, hai hộp rỗng liên
 * hệ dạng bào chế, hộp đếm người dùng, hộp tổng chẩn đoán, hộp
 * rỗng bác sĩ theo chức vụ, hai hộp rỗng DetailGroups và gợi ý
 * hạng mục thu phí cũng chữ tối/xám nên vạch không đúng một
 * xanh #003087 như thiết kế. Nay màu chữ hộp ngoài đặt theo
 * vạch (đỏ chỉ cho lỗi Mau3Alert, còn lại một xanh), chữ thật
 * trong span/khối tối tường minh; giữ nguyên câu chữ, vai trò
 * live, data-testid, tiêu điểm và toàn bộ logic/API.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện thoại
 * sau khi parent hợp nhất. Hộp rỗng DetailGroups vẫn nền xám
 * viền đứt căn giữa và hộp rỗng bác sĩ vẫn căn giữa vì test cũ
 * khóa hai kiểu đó (chỉ sửa màu vạch); dòng đếm thường không
 * khung, dòng không tìm thấy cơ sở trong AppOrgAuthClient và
 * hộp lỗi đăng xuất viền hồng mỏng vẫn như cũ vì test cũ khóa
 * chuỗi của chúng — parent cập nhật test cũ khi hợp nhất nếu
 * muốn đồng bộ nốt.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

describe('vòng 60 S2 — vạch trái hộp cảnh báo/trạng thái đúng một xanh', () => {
  it('tiền đề: globals.css gắn vạch trái currentColor cho alert/status trong main', () => {
    const globals = read('src/app/globals.css');
    expect(globals).toContain("main [role='alert'],");
    expect(globals).toContain("main :where(p, div)[role='status'] {");
    expect(globals).toContain('border-left: 4px solid currentColor;');
  });

  it('Mau3Alert: màu chữ hộp ngoài theo vạch, nội dung chữ tối', () => {
    const code = strip(read('src/components/Mau3Alert.tsx'));
    expect(code).toContain(
      "danger ? 'border-l-red-700' : 'border-l-[#003087]'",
    );
    expect(code).toContain("danger ? 'text-red-800' : 'text-[#003087]'");
    expect(code).toContain(
      // Vòng 71 S2: khối chữ trong hết ngang căn trái tường minh.
      '<div className="w-full min-w-0 max-w-none break-words text-left leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">',
    );
    expect(code).not.toContain('text-sm text-[#212b32] shadow-none');
    expect(code).toContain('role="alert"');
  });

  it('BaseCrudClient: sáu hộp cảnh báo/rỗng chữ ngoài một xanh, chữ trong tối', () => {
    const code = strip(read('src/components/BaseCrudClient.tsx'));
    expect(
      code.match(
        /<p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-\[#d0d7de\] border-l-4 border-l-\[#003087\] bg-white px-3 py-2 text-sm font-medium text-\[#003087\] forced-colors:border-l-\[Highlight\]">/g, // vòng 78 S3; vòng 84 S2 rounded-none về rounded-sm
      ),
    ).toHaveLength(4);
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Không tải được cây loại từ điển.',
    );
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Chưa có loại từ điển nào đang dùng để chọn.</span>',
    );
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Không tải được cây cấp cha.',
    );
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Chưa có cấp cha nào đang dùng để chọn.</span>',
    );
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Không tải được danh sách chọn ({codeFields',
    );
    expect(code).toContain(
      '<span className="text-[#1f2a33]">Không tải được danh sách {checkPanel.action.checkSelector.label.toLowerCase()}.',
    );
    expect(code).not.toContain(
      'role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#1f2a33] forced-colors:border-l-[Highlight]"', // vòng 78 S3; vòng 84 S2 rounded-none về rounded-sm
    );
  });

  it('đổi mật khẩu, liên hệ bào chế, đếm người dùng, tổng chẩn đoán: vạch một xanh', () => {
    const change = strip(read('src/app/doi-mat-khau/ChangePasswordClient.tsx'));
    expect(change).toContain(
      'border-l-4 border-l-[#003087] bg-white px-3 py-2.5 text-left text-sm font-medium text-[#003087] shadow-none"', // vòng 72 S2: căn trái hết ngang
    );
    expect(change).toContain(
      '<span className="text-[#1F2A33]">Hệ thống buộc đổi mật khẩu:',
    );
    expect(change).toContain('<span className="text-[#1F2A33]">{notice}</span>');

    const link = strip(
      read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx'),
    );
    expect(
      link.match(/data-testid="lien-he-empty" role="status"/g),
    ).toHaveLength(2);
    expect(
      link.match(
        /border-l-4 border-l-\[#003087\] bg-white px-3 py-3 text-left text-sm font-medium text-\[#003087\]/g, // vòng 72 S2
      ),
    ).toHaveLength(2);
    expect(
      link.match(
        /<span className="text-\[#1f2a33\]">Chưa có dữ liệu liên hệ dạng bào chế – cách dùng\.<\/span>/g,
      ),
    ).toHaveLength(2);

    const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));
    expect(users).toContain('data-testid="nguoi-dung-count"');
    expect(users).toContain(
      'border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium tabular-nums text-[#003087] shadow-none', // vòng 72 S2
    );
    expect(users).toContain('<span className="text-[#1F2A33]">Tổng số:');

    const diag = strip(read('src/components/DiagnoseLookup.tsx'));
    expect(diag).toContain('data-testid="chan-doan-total"');
    expect(diag).toContain(
      'border-l-4 border-l-[#003087] px-4 py-2 text-sm font-semibold tabular-nums text-[#003087]',
    );
    expect(diag).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">{loading',
    );
  });

  it('bác sĩ theo chức vụ, DetailGroups, hạng mục thu phí: vạch một xanh, chữ tối', () => {
    const duty = strip(read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx'));
    expect(duty).toContain('data-testid="duty-doctors-empty"');
    expect(duty).toContain(
      'border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none', // vòng 72 S2: bỏ căn giữa py-6
    );
    expect(duty).toContain(
      '<span className="w-full min-w-0 max-w-none break-words text-left text-[#1f2a33] [overflow-wrap:anywhere]">Chưa có bác sĩ ngoại trú nào', // vòng 72 S2
    );

    const detail = strip(read('src/components/DetailGroups.tsx'));
    expect(detail).toContain('data-testid="detail-groups-empty"');
    // Vòng 61 S2: hai hộp rỗng DetailGroups trắng căn trái,
    // không còn căn giữa nền xám.
    expect(
      detail.match(/text-left text-sm font-semibold leading-6 text-\[#003087\]/g),
    ).toHaveLength(2);
    expect(detail).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có thông tin chi tiết để hiển thị.</span>',
    );
    expect(detail).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Nhóm này chưa có thông tin chi tiết.</span>',
    );

    const charge = strip(read('src/components/ChargeFeeBrowse.tsx'));
    // Vòng 70 S2: hộp gợi ý hết viền đứt, bo nhỏ trắng hết
    // ngang căn trái, vẫn vạch trái một xanh chữ tối.
    expect(charge).toContain(
      'rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium text-[#003087] shadow-none',
    );
    expect(charge).not.toContain('border-dashed');
    expect(charge).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chọn “Xem hạng mục”',
    );
  });

  it('không gradient, không màu lạ trong các file đã sửa', () => {
    for (const rel of [
      'src/components/Mau3Alert.tsx',
      'src/components/BaseCrudClient.tsx',
      'src/app/doi-mat-khau/ChangePasswordClient.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/components/DiagnoseLookup.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/components/DetailGroups.tsx',
      'src/components/ChargeFeeBrowse.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(
        /\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/,
      );
    }
  });
});
