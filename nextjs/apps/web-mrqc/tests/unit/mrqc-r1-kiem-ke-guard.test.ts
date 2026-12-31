import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard kiểm kê web-mrqc vòng review 1/100 (lát S6).
 * Khóa ma trận trong docs/kiem-ke-vong-1.md với cây mã nguồn thật:
 * 15 tệp .cs / 30 tệp .cshtml của Newtouch.MRQC.Web, 48 mục action,
 * 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED. Đổi trạng thái mục nào
 * phải sửa tài liệu và test này cùng lúc, kèm bằng chứng vòng mới.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const repoRoot = resolve(appRoot, '../../..');
const doc = readFileSync(join(appRoot, 'docs/kiem-ke-vong-1.md'), 'utf8');

function countFiles(dir: string, ext: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) n += countFiles(p, ext);
    else if (name.endsWith(ext)) n += 1;
  }
  return n;
}

const ACTIONS = [
  'Apply/Index', 'Apply/GetBlApplyList', 'Apply/ApprovalApply',
  'MedicalCenter/Index', 'MedicalCenter/PreView', 'MedicalCenter/MessageQuery',
  'MedicalCenter/ScoreFrom', 'MedicalCenter/QcMessageManage',
  'MedicalCenter/MoreHandleDCWriterServicePage', 'MedicalCenter/GetPatList',
  'MedicalCenter/GetMedicalCenterDiag', 'MedicalCenter/GetMedicalCenterBlTree',
  'MedicalCenter/GetDoctorsAdviceRecord',
  'MedicalCenter/GetInspectionExaminationRecore', 'MedicalCenter/GetTyzkxm',
  'MedicalCenter/SendMsg', 'MedicalCenter/MessageSendQuery',
  'MedicalCenter/GetDclMsgJson', 'MedicalCenter/Getybbxbldata',
  'MedicalCenter/SaveScoreDate',
  'SysItem/Index', 'SysItem/Form', 'SysItem/GetQcBllxMbTree',
  'SysItem/GetZkxmList', 'SysItem/GetItemMXData', 'SysItem/SubmitForm',
  'SysItem/ZkDetailDel',
  'Common/GetStaffListByDutyCode',
  'SysUser/Index', 'SysUser/PersonalInfo', 'SysUser/Roles', 'SysUser/Selector',
  'SysUser/GetPagintionGridJson', 'SysUser/GetSysUserSelectorTree',
  'SysUser/UpdateUserRole',
  'ClientsData/GetModuleDataJson', 'ClientsData/GetClientsDataJson',
  'ClientsData/GetAsyncClientsDataJson',
  'Error/HttpError', 'Error/NotFound', 'Error/Forbidden',
  'Home/Index', 'Home/Default', 'Home/UserOrgChoose', 'Home/SwithOrg',
  'Home/MessageBox',
  'Login/Index', 'Login/UALogin',
];

describe('kiểm kê web-mrqc vòng 1 — guard tài liệu', () => {
  it('cây gốc đúng 15 tệp .cs và 30 tệp .cshtml', () => {
    const web = join(repoRoot, 'Newtouch.MRQC.Web');
    expect(existsSync(web)).toBe(true);
    expect(countFiles(web, '.cs')).toBe(15);
    expect(countFiles(web, '.cshtml')).toBe(30);
  });

  it('ma trận có đúng 48 mục, mỗi action gốc đúng một dòng', () => {
    expect(ACTIONS).toHaveLength(48);
    for (const action of ACTIONS) {
      const rows = doc.split('\n').filter((l) => l.includes(`| \`${action}\` |`));
      expect(rows, action).toHaveLength(1);
    }
  });

  it('tổng trạng thái khớp 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED = 48', () => {
    const rows = doc
      .split('\n')
      .filter((l) => /^\| \d+ \|/.test(l));
    expect(rows).toHaveLength(48);
    const tally = { PASS: 0, PARTIAL: 0, MISSING: 0, BLOCKED: 0 };
    for (const row of rows) {
      const status = row.split('|')[4]?.trim() as keyof typeof tally;
      expect(Object.keys(tally), row).toContain(status);
      tally[status] += 1;
    }
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, BLOCKED: 1 });
  });

  it('tách bạch số mục với vòng review 1/100, không nhận PASS live', () => {
    expect(doc).toContain('vòng review 1/100');
    expect(doc).toContain('PASS mức mã nguồn');
    expect(doc).toContain('Chưa đạt điều kiện xóa Web MVC');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc).toMatch(/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i);
    expect(doc).not.toMatch(/[一-鿿]/);
  });

  it('các trang Next.js chính được nêu trong ma trận đều tồn tại', () => {
    for (const page of [
      'don-xin', 'ho-so', 'ho-so/xem-truoc', 'ho-so/cham-diem', 'tin-nhan',
      'thong-bao', 'hang-muc', 'nguoi-dung', 'chon-co-so', 'login',
    ]) {
      expect(existsSync(join(appRoot, 'src/app', page, 'page.tsx')), page).toBe(true);
    }
  });
});
