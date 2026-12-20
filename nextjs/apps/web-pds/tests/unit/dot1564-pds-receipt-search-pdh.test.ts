import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1564: ô tìm "Số chứng từ" của 4 panel chứng từ gửi keyword nhưng
 * API SelectReceiptMainInfo(V2) không hề đọc req.keyword (chỉ req.pdh)
 * nên tìm kiếm không lọc gì (residual verify dot-1518 còn sót, mở rộng
 * cùng lớp sang 3 panel V2 nhap-kho/tra-kho/tra-nha-cung-cap).
 * Gốc ReceiptApproval/ReceiptQuery(V2): txtPDH -> { pdh: pdh }.
 * Fix: ParityConfig.searchParam (mặc định 'keyword', trang không khai
 * giữ nguyên), 4 trang chứng từ khai searchParam: 'pdh'.
 * Ngữ nghĩa lọc giữ nguyên backend/gốc: V1 approval pdh = @pdh (khớp
 * đúng), V2 crkdj.Pdh like '%'+@pdh+'%' (khớp chứa).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const RECEIPT_PAGES: Record<string, string> = {
  'chung-tu-nhap-xuat': '/api/PharmacyDrugStorage/SelectReceiptMainInfo',
  'nhap-kho': '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2',
  'tra-kho': '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2',
  'tra-nha-cung-cap': '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2',
};

describe('dot-1564 PDS tìm chứng từ gửi pdh thay keyword bị bỏ qua', () => {
  it('ParityPanel: searchParam mặc định keyword, không còn params.keyword cứng', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('searchParam?: string;');
    expect(panel).toContain("params[config.searchParam ?? 'keyword'] = kw;");
    expect(panel).not.toContain('params.keyword = kw;');
  });

  it('đúng 4 trang chứng từ khai searchParam pdh + placeholder Số chứng từ', () => {
    for (const [page, endpoint] of Object.entries(RECEIPT_PAGES)) {
      const src = readApp(`src/app/${page}/page.tsx`);
      expect(src, page).toContain(`listEndpoint: '${endpoint}', paged: true,`);
      expect(src, page).toContain("searchPlaceholder: 'Số chứng từ', searchParam: 'pdh'");
      expect(src.split("searchParam: 'pdh'").length - 1, page).toBe(1);
    }
    // Trang khác không khai searchParam -> vẫn gửi keyword như cũ
    // (trừ các trang dot-1568 khai yyjhdh/inputCode và dot-1580 khai
    // fph/djh/sldh/srm theo gốc).
    const appDir = join(process.cwd(), 'src/app');
    for (const d of readdirSync(appDir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
      if (d.name in RECEIPT_PAGES) continue;
      if (['duyet-mua-thuoc', 'duyet-gia', 'duoc-khoa', 'bao-cao'].includes(d.name)) continue; // dot-1568
      if (['mua-thuoc', 'don-hang', 'cap-phat-khoa', 'chuyen-kho', 'linh-thuoc', 'kiem-ke'].includes(d.name)) continue; // dot-1580
      let src: string;
      try {
        src = readApp(`src/app/${d.name}/page.tsx`);
      } catch {
        continue;
      }
      expect(src, d.name).not.toContain('searchParam:');
    }
  });

  it('bằng chứng gốc + backend: txtPDH -> pdh, API chỉ đọc req.pdh, SQL lọc pdh', () => {
    for (const view of [
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptApproval.cshtml',
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    ]) {
      const src = readRepo(view);
      expect(src, view).toContain('id="txtPDH"');
      expect(src, view).toContain('pdh: pdh');
    }
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(api).toContain('public string pdh { get; set; }');
    expect(api).toContain('req.pdh, req.fph, req.djlx, req.shzt');
    expect(api).toContain('pdh = req.pdh,');
    expect(api).not.toContain('req.keyword');
    const dmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(dmn).toContain('and crkdj.Pdh = @pdh');
    expect(dmn).toContain("and crkdj.Pdh like '%'+@pdh+'%'");
    // BFF sanitize không chặn pdh (không phải identity key).
    expect(readApp('src/lib/pds-parity.ts')).not.toContain("'pdh'");
  });
});
