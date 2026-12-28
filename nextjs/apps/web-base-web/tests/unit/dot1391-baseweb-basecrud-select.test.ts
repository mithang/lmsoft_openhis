// dot-1391 (W326): rà lại 30/30 config BaseCrud BaseWeb tại tip dot-1382
// (SELECT list / form nạp / idField / rowAction params), đóng residual
// "25/30 chưa rà SELECT" của scan W179 §4 (W187 đã rà 25, dot-1324 sửa
// 6+1 idField, dot-1372 sửa SELECT SysMedicine). Kết quả rà: 0 cột list
// trống mới, 0 form thiếu field, idField 30/30 đúng PK — nhưng 1 lỗi
// rowAction chắc chắn 3 chiều FE/backend/gốc:
//   dang-bao-che "Liên hệ cách dùng" gửi params {keyValue: row.jxId}
//   trong khi backend SysMedicineFormulation_SubmitUsage đọc P(r,"jxCode")
//   + Require -> luôn Fail "Vui lòng chọn dạng bào chế". Gốc Index mở
//   CorrelationUsage với keyValue = row.jxCode và view post
//   submitUsage?jxCode=keyValue; repo submitUsage xóa/ghi theo jxCode.
// Fix FE 1 token: params {jxCode: 'jxCode'} (row list select * có jxCode).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const page = (rel: string) => readApp(`src/app/${rel}/page.tsx`);

describe('dot-1391 dang-bao-che SubmitUsage gửi jxCode thật', () => {
  const src = page('du-lieu-co-ban/dang-bao-che');

  it('params là {jxCode: jxCode}, không còn keyValue=jxId', () => {
    expect(src).toContain(
      "action: 'SysMedicineFormulation_SubmitUsage', params: { jxCode: 'jxCode' }",
    );
    expect(src).not.toContain("params: { keyValue: 'jxId' }");
    // idField sửa/xóa vẫn là PK jxId, field mã vẫn khai để row có jxCode
    expect(src).toContain("idField: 'jxId'");
    expect(src).toContain("{ name: 'jxCode'");
    // dot-1525: prompt nhập mã yfCode -> panel checkbox GetDosageTree
    expect(src).toContain("checkSelector: { name: 'yfCode'");
  });

  it('payload runAction: jxCode lấy từ row.jxCode, kèm yfCode chuỗi mã đã chọn (dot-1525 checkbox)', () => {
    // Mirror BaseCrudClient.runAction: payload[param] = fmt(row[src] ?? '')
    const row = { jxId: 7, jxCode: 'JX01', jxmc: 'Viên nén' };
    const params: Record<string, string> = { jxCode: 'jxCode' };
    const payload: Record<string, unknown> = {};
    for (const [param, srcField] of Object.entries(params)) {
      payload[param] = String(row[srcField as keyof typeof row] ?? '');
    }
    payload.yfCode = 'YF01';
    expect(payload).toEqual({ jxCode: 'JX01', yfCode: 'YF01' });
    // Payload cũ không có jxCode -> backend Require fail chắc chắn
    expect({ keyValue: '7', yfCode: 'YF01' }).not.toHaveProperty('jxCode');
  });

  it('backend đọc đúng jxCode/yfCode và repo ghi theo jxCode', () => {
    const ctrl = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    expect(ctrl).toContain('var jxCode = P(r, "jxCode");');
    expect(ctrl).toContain('Require(jxCode,');
    expect(ctrl).toContain('PList(r, "yfCode", "yfCodeList")');
    const repo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysMedicineDosageRepo.cs',
    );
    expect(repo).toContain('db.Delete<SysMedicineDosageEntity>(p => p.jxCode == jxCode)');
    expect(repo).toContain('userYfbmentity.jxCode = jxCode;');
  });

  it('gốc mở CorrelationUsage bằng jxCode, không phải jxId', () => {
    const index = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/Index.cshtml',
    );
    expect(index).toContain('jqGridRowValue().jxCode');
    const view = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineFormulation/CorrelationUsage.cshtml',
    );
    expect(view).toContain('submitUsage?jxCode=" + keyValue');
  });
});

describe('dot-1391 rowAction params còn lại khớp backend', () => {
  const cases: Array<[string, string]> = [
    ['co-so/ung-dung', "action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' }"],
    ['ung-dung', "action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' }"],
    ['ung-dung/co-so', "action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' }"],
    ['danh-muc-thu-phi', "action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId' }"],
    ['du-lieu-co-ban/nhom-thu-phi', "action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId' }"],
    ['du-lieu-co-ban/khoa', "action: 'Department_UpdateYbUpload', params: { id: 'Id' }"],
    ['quan-tri/nguoi-dung', "action: 'User_DisabledAccount', params: { keyValue: 'Id' }"],
    ['quan-tri/nguoi-dung', "action: 'User_EnabledAccount', params: { keyValue: 'Id' }"],
  ];
  it.each(cases)('%s giữ params %s', (rel, token) => {
    expect(page(rel)).toContain(token);
  });
});

describe('dot-1391 audit 30 config: idField đúng PK', () => {
  const expected: Record<string, string> = {
    'cau-hinh-toan-cuc': 'Id',
    'co-so': 'Id',
    'co-so/chi-tiet': 'Id',
    'co-so/ung-dung': 'Id',
    'danh-muc-thu-phi': 'sfxmId',
    'danh-muc-thuoc': 'ypId',
    'du-lieu-co-ban/cach-dung-thuoc': 'yfId',
    'du-lieu-co-ban/chan-doan': 'zdId',
    'du-lieu-co-ban/chuc-vu': 'Id',
    'du-lieu-co-ban/chung-hau-dong-y': 'zhId',
    'du-lieu-co-ban/dan-toc': 'mzId',
    'du-lieu-co-ban/dang-bao-che': 'jxId',
    'du-lieu-co-ban/don-vi-thuoc': 'ypdwId',
    'du-lieu-co-ban/khoa': 'Id',
    'du-lieu-co-ban/khu-benh': 'bqId',
    'du-lieu-co-ban/ma-loi': 'Id',
    'du-lieu-co-ban/nhom-thu-phi': 'dlId',
    'du-lieu-co-ban/phan-loai-thuoc': 'ypflId',
    'du-lieu-co-ban/phuong-thuc-nhap-xuat': 'crkfsId',
    'du-lieu-co-ban/phuong-thuc-tra-tien-mat': 'Id',
    'du-lieu-co-ban/quoc-tich': 'gjId',
    'du-lieu-co-ban/sys-items': 'Id',
    'du-lieu-co-ban/tinh-chat-benh-nhan': 'Id',
    'du-lieu-co-ban/vi-tri': 'Id',
    'phuc-hoi/khoan-thu': 'sfxmId',
    'phuc-hoi/phan-loai-phi': 'sfflId',
    'quan-tri/nguoi-dung': 'Id',
    'tu-dien': 'Id',
    'ung-dung': 'Id',
    'ung-dung/co-so': 'Id',
  };

  it('đủ 30 config BaseCrudClient và idField khớp bảng audit', () => {
    const found: string[] = [];
    const walk = (dir: string, prefix: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name), `${prefix}${e.name}/`);
        else if (e.name === 'page.tsx') {
          const src = readFileSync(join(dir, e.name), 'utf8');
          if (src.includes('BaseCrudClient')) found.push(prefix.replace(/\/$/, ''));
        }
      }
    };
    walk(join(appRoot, 'src/app'), '');
    expect(found.sort()).toEqual(Object.keys(expected).sort());
    for (const [rel, idField] of Object.entries(expected)) {
      expect(page(rel), rel).toContain(`idField: '${idField}'`);
    }
  });
});
