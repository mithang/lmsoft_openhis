import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 81 — S2 UI mẫu 3, nền 72407b604. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ, không tính là đạt), review
 * 81/100. Residual vòng 80: ô tìm hỗn hợp tên/mã chưa tắt viết
 * hoa/tự sửa mobile và OrgSwitchList so mã chưa trim.
 * StaffByDuty: ô mã chức vụ đã có autoCapitalize/autoCorrect/
 * spellCheck tắt từ vòng trước nhưng ô "Từ khóa tên/mã nhân
 * viên" kề bên thì chưa — bàn phím mobile tự viết hoa chữ đầu
 * và tự sửa từ khóa, mã nhân viên gõ vào bị đổi im lặng trước
 * khi gửi tìm, tên tiếng Việt cũng bị tự sửa sai dấu. Nay ô từ
 * khóa tắt cả ba như ô mã chức vụ; giá trị người dùng gõ giữ
 * nguyên văn, không đổi cách gửi/tìm.
 * OrgSwitchList: mã cơ sở đệm khoảng trắng (cột char) đi
 * nguyên văn vào dstnOrgId và phép so khớp cơ sở đích sau
 * chuyển chỉ hạ chữ thường, không trim hai phía — máy chủ trả
 * mã đã trim (hoặc ngược lại) thì chuyển thành công thật vẫn
 * bị báo "Không chuyển được cơ sở y tế", người dùng tưởng chưa
 * chuyển trong khi phiên đã đổi cơ sở. Nay mã đích trim một
 * lần dùng cho cả gửi và so khớp, mã rỗng/toàn khoảng trắng
 * không bao giờ khớp thành công giả; mã thật giữ nguyên phần
 * lõi, tên/mã hiển thị không đổi. Không đổi API/dữ liệu, không
 * sửa Shell/globals/docs/lib, không màu mới, mẫu 3 giữ nguyên.
 * Residual còn lại (ngoài phạm vi 2 component vòng này): ô từ
 * khóa hỗn hợp mã/tên ở SysConfigClient và ô srz tên/số nhập
 * viện/số giường ở PatientSearch vẫn chưa tắt viết hoa/tự sửa
 * mobile; TinNhanClient so mã chưa trim thuộc S3.
 * Assertion cũ cần parent cập nhật: mrqc-r52-s2-ui ghim ô
 * keyword StaffByDuty là "ô chữ tự do không tắt gợi ý" —
 * quyết định vòng 81 coi đây là ô hỗn hợp tên/mã nên tắt; test
 * r52 đó đã đỏ sẵn ở nền (ô value SysConfigClient đã có
 * autoCapitalize từ vòng sau), không phải đỏ mới.
 * Regression họ S2: sau sửa 82 file 129 đỏ/423 xanh; nền
 * 72407b604 qua git archive (81 file, trừ test này) 131
 * đỏ/418 xanh — 0 đỏ mới theo tên test, chênh 2 đỏ là r19
 * token flaky dưới tải song song (chạy riêng xanh 6/6 cả hai
 * phía), chênh xanh gồm 3 test mới này.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const staff = read('src/components/StaffByDuty.tsx');
const org = read('src/components/OrgSwitchList.tsx');

describe('MRQC r81 S2 — ô từ khóa tên/mã tắt tự sửa mobile, mã cơ sở trim khi gửi/so khớp', () => {
  it('StaffByDuty: ô từ khóa tên/mã nhân viên tắt viết hoa/tự sửa/kiểm chính tả như ô mã chức vụ', () => {
    expect(staff).toContain(
      '<input type="search" name="keyword" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={keyword}',
    );
    expect(staff).not.toContain(
      '<input type="search" name="keyword" enterKeyHint="search" autoComplete="off" value={keyword}',
    );
    // Ô mã chức vụ giữ nguyên bộ thuộc tính đã có.
    expect(staff).toContain(
      '<input name="dutyCode" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={dutyCode}',
    );
  });

  it('OrgSwitchList: mã cơ sở đích trim một lần, dùng cho cả gửi dstnOrgId và so khớp trả về', () => {
    expect(org).toContain('const dstnOrgId = org.organizeId.trim();');
    expect(org).toContain('body: JSON.stringify({ dstnOrgId }),');
    expect(org).not.toContain('body: JSON.stringify({ dstnOrgId: org.organizeId }),');
    expect(org).toContain(
      "(json.data?.organizeId ?? '').trim().toLowerCase() !== dstnOrgId.toLowerCase()",
    );
    expect(org).not.toContain(
      "(json.data?.organizeId ?? '').toLowerCase() !== org.organizeId.toLowerCase()",
    );
  });

  it('OrgSwitchList: mã đích rỗng/toàn khoảng trắng không khớp thành công giả', () => {
    expect(org).toContain('dstnOrgId === \'\' ||');
  });
});
