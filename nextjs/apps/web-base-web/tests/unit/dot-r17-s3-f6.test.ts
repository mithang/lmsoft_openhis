import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { pageClientRows } from '@/lib/client-paging';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

/**
 * Vòng 17 S3 — sẵn sàng live L6 họ F6 (phương thức nhập/xuất,
 * chứng hậu Đông y, cấu hình toàn cục; LC-085 đến LC-099).
 * Quy trình sáu bước ghi ở docs/round17-s3-workflow.md.
 *
 * Defect sửa ở slice này:
 * 1. Lưới phương thức nhập/xuất và cấu hình toàn cục: backend
 *    GetGridJson gọi repo GetList trả toàn bộ danh sách, bỏ qua
 *    page/rows; BFF gói mảng thành tổng = số dòng, thanh phân
 *    trang hứa 20 dòng/trang nhưng mọi trang hiện cùng toàn bộ
 *    danh sách (cùng lớp defect D8 vòng 16 S3). Nay bật
 *    clientPaging cắt lát phía trình duyệt. Chứng hậu phân trang
 *    thật phía máy chủ (QueryWithPage) nên KHÔNG bật, tránh cắt
 *    hai lần.
 * 2. Placeholder tìm kiếm hai trang trên rơi mặc định chung,
 *    trong khi Index gốc cả hai ghi "Tên/Mã" và repo lọc đúng
 *    tên/mã. Nay khai keywordPlaceholder: 'Tên/Mã'.
 * 3. Residual vòng 15 S4: SysMedicineStorageIOMode_DeleteForm vẫn
 *    nằm trong allowlist ghi BFF dù giao diện đã bỏ nút xóa và
 *    controller gốc/ma trận LC-085 đến LC-089 không có xóa — gọi
 *    thẳng BFF vẫn xóa cứng được phương thức đang được phiếu kho
 *    tham chiếu. Nay gỡ khỏi allowlist (BFF trả 403 ngoài
 *    allowlist); lớp bọc HOSP.API ngoài phạm vi app này vẫn còn
 *    action, ghi residual cho parent.
 */
const ioMode = readApp('src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx');
const tcm = readApp('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx');
const globalConfig = readApp('src/app/cau-hinh-toan-cuc/page.tsx');
const ioRepo = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineStorageIOModeRepo.cs',
);
const tcmRepo = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysTCMSyndromeRepo.cs',
);
const globalRepo = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysGlobalConfigRepo.cs',
);

describe('vòng 17 S3 L6 — allowlist đủ 9 action họ F6, không xóa ngoài gốc', () => {
  it('6 action đọc đúng kind, 3 action ghi ack', () => {
    for (const prefix of [
      'SysMedicineStorageIOMode',
      'SysTCMSyndrome',
      'SysGlobalConfig',
    ]) {
      expect(BASE_READ_ACTIONS[`${prefix}_GetGridJson`]).toBe('paged');
      expect(BASE_READ_ACTIONS[`${prefix}_GetFormJson`]).toBe('row');
      expect(BASE_WRITE_ACTIONS[`${prefix}_SubmitForm`]).toBe('ack');
    }
  });

  it('không action xóa nào của họ F6 trong allowlist ghi', () => {
    expect(BASE_WRITE_ACTIONS['SysMedicineStorageIOMode_DeleteForm']).toBeUndefined();
    expect(BASE_WRITE_ACTIONS['SysTCMSyndrome_DeleteForm']).toBeUndefined();
    expect(BASE_WRITE_ACTIONS['SysGlobalConfig_DeleteForm']).toBeUndefined();
    for (const page of [ioMode, tcm, globalConfig]) {
      expect(page).not.toContain('deleteAction:');
    }
  });
});

describe('vòng 17 S3 L6 — phân trang đúng nguồn dữ liệu từng lưới', () => {
  it('repo nhập/xuất + cấu hình toàn cục trả toàn bộ (GetList), chứng hậu phân trang máy chủ', () => {
    expect(ioRepo).toContain('IList<SysMedicineStorageIOModeEntity> GetList');
    expect(globalRepo).toContain('IList<SysGlobalConfigEntity> GetList');
    expect(tcmRepo).toContain('QueryWithPage<SysTCMSyndromeEntity>');
  });

  it('hai lưới trả toàn bộ bật clientPaging, chứng hậu không bật', () => {
    expect(ioMode).toContain('clientPaging: true');
    expect(globalConfig).toContain('clientPaging: true');
    expect(tcm).not.toContain('clientPaging');
  });

  it('cắt lát 20 dòng/trang, tổng là số dòng thật', () => {
    const rows = Array.from({ length: 45 }, (_, i) => i + 1);
    expect(pageClientRows(rows, 1, 20).rows).toHaveLength(20);
    expect(pageClientRows(rows, 2, 20).rows[0]).toBe(21);
    expect(pageClientRows(rows, 3, 20).rows).toEqual([41, 42, 43, 44, 45]);
    expect(pageClientRows(rows, 3, 20).total).toBe(45);
    expect(pageClientRows(rows, 4, 20).rows).toEqual([]);
  });
});

describe('vòng 17 S3 L6 — tìm kiếm và biểu mẫu đúng gốc', () => {
  it('placeholder Tên/Mã hai trang, chứng hậu giữ Tên/Mã/Mã đầu chữ', () => {
    expect(ioMode).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(globalConfig).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(tcm).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    // Repo lọc đúng tên/mã cho hai lưới trên.
    expect(ioRepo).toContain('crkfsmc like @searchKeyword or crkfsCode like @searchKeyword');
    expect(globalRepo).toContain('Name like @searchKeyword or Code like @searchKeyword');
  });

  it('trường bắt buộc đúng biểu mẫu gốc, cờ nhập/xuất chỉ 0/1', () => {
    expect(ioMode).toContain("{ name: 'crkfsCode', label: 'Mã phương thức' , required: true");
    expect(ioMode).toContain("{ name: 'crkfsmc', label: 'Tên phương thức' , required: true");
    expect(ioMode).toContain("{ value: '0', label: 'Nhập kho' }");
    expect(ioMode).toContain("{ value: '1', label: 'Xuất kho' }");
    expect(tcm).toContain("{ name: 'zhCode', label: 'Mã chứng hậu' , required: true");
    expect(tcm).toContain("{ name: 'zhmc', label: 'Tên chứng hậu' , required: true");
    expect(tcm).toContain("{ name: 'py', label: 'Mã vần' , required: true, autoFrom: 'zhmc' }");
    expect(globalConfig).toContain("{ name: 'Code', label: 'Mã cấu hình' , required: true");
    expect(globalConfig).toContain("{ name: 'Name', label: 'Tên cấu hình' , required: true");
    expect(globalConfig).toContain("{ name: 'Value', label: 'Giá trị' , required: true");
  });

  it('nội dung hiển thị đủ dấu, không cụm không dấu trong ba trang', () => {
    for (const page of [ioMode, tcm, globalConfig]) {
      expect(page).not.toMatch(/Cau hinh|Chung hau|Nhap xuat|Phuong thuc/);
    }
  });
});
