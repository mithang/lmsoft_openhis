import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1967 (stacked dot-1959 d9168c3f8, base V2.2 544f734ca) —
 * residual nhãn component + race/applied/dedupe/required đệm:
 * - MedicineSearch nhãn tìm 'chữ đầu pinyin' (trước 'mã vần' sót
 *   dot-1959) + header jl 'Hệ số chuyển đổi liều' đúng formTitle
 *   SysMedicineAdd (trước 'Hàm lượng'); DrugUsageDictionary py
 *   header 'Pinyin' đúng colModel SysMedicineUsage/Index (trước
 *   'Mã PY'); MedicineDetail dlCode 'Nhóm lớn (mã)' + bzs 'Hệ số
 *   chuyển đổi kho thuốc' đúng formTitle/placeholder SysMedicineAdd
 *   (trước 'Mã đại loại thuốc'/'Số lượng đóng gói'); bzdw giữ
 *   'Đơn vị đóng gói' colModel SysMedicine/Index, gg/dw/sccj các
 *   trang parity giữ nguyên không blanket.
 * - Race: DrugSearch/UsersClient/OutpatientPharmacyClient (3 luồng)
 *   seq guard; MedicineSearch lọc client vô hiệu hóa load server
 *   đang bay; DrugUsageDictionary nhánh rejected qua seq guard;
 *   options phụ thuộc StockActionPanel/ParityPanel seq theo field.
 * - Applied: Outpatient retry/tải lại sau ghi dùng snapshot đã nộp.
 * - Dedupe: MedicineSearch allRows theo ypId/ypCode.
 * - Required: thuộc tính required thật ở StockActionPanel/
 *   ParityPanel form field (trước chỉ dấu * + chặn lúc gửi).
 * Không đụng Shell/HO71/#106/gys/UpdateFph/lsze/shzt-ngày/
 * placeholder bao-cao/duoc-khoa/trang chủ/thuoc-qua-han/ton-kho
 * StockQuery/fpzt/zt/DROP1304; money2 = 23.
 * Lưu ý: verify dot-1959 BLOCKED/CONDITIONAL (execution-risk,
 * chưa verify độc lập blob tip) — vòng này không tự khẳng định
 * CONDITIONAL-1955/1959 đã đóng bằng verify độc lập.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1967 PDS residual nhãn + race/applied/dedupe/required', () => {
  it('gốc: SysMedicineAdd formTitle/placeholder + SysMedicineUsage colModel', () => {
    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    for (const lit of [
      '<span class="required">*</span>Nhóm lớn:',
      '<select id="dlCode" name="dlCode" class="form-control required">',
      '<span class="required">*</span>Hệ số chuyển đổi liều:',
      'id="bzs" name="bzs" class="form-control" placeholder="Hệ số chuyển đổi kho thuốc"',
      '<span class="required">*</span>Chữ đầu pinyin:',
    ])
      expect(add).toContain(lit);
    const usage = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Views/SysMedicineUsage/Index.cshtml',
    );
    expect(usage).toContain('{ label: "Pinyin", name: "py"');
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    expect(index).toContain("{ label: 'Đơn vị đóng gói', name: 'bzdw'");
  });

  it('FE nhãn: MedicineSearch/DrugUsageDictionary/MedicineDetail', () => {
    const search = readApp('src/components/MedicineSearch.tsx');
    expect(search).toContain('Tìm thuốc (tên / mã / chữ đầu pinyin)');
    expect(search).toContain(
      '<th className="px-4 py-3 font-medium">Hệ số chuyển đổi liều</th>',
    );
    expect(search).not.toContain('mã vần');
    expect(search).not.toContain('>Hàm lượng</th>');

    const usage = readApp('src/components/DrugUsageDictionary.tsx');
    expect(usage).toContain("{ key: 'py', header: 'Pinyin',");
    expect(usage).not.toContain("header: 'Mã PY'");

    const detail = readApp('src/components/MedicineDetail.tsx');
    expect(detail).toContain("{field('Nhóm lớn (mã)', row.dlCode,");
    expect(detail).toContain("{field('Hệ số chuyển đổi kho thuốc', row.bzs,");
    expect(detail).toContain("{field('Đơn vị đóng gói', row.bzdw,");
    expect(detail).not.toContain("{field('Mã đại loại thuốc',");
    expect(detail).not.toContain("{field('Số lượng đóng gói',");
  });

  it('race/applied/dedupe: seq guard + snapshot + dedupe ypId', () => {
    const drug = readApp('src/components/DrugSearch.tsx');
    for (const lit of [
      'const seqRef = useRef(0);',
      'const seq = ++seqRef.current;',
      'const submitted = {',
      'if (isLatest()) setLoading(false);',
    ])
      expect(drug).toContain(lit);
    expect(count(drug, 'if (!isLatest()) return;')).toBeGreaterThanOrEqual(2);

    const users = readApp('src/app/he-thong/UsersClient.tsx');
    expect(users).toContain('const seq = ++seqRef.current;');
    expect(count(users, 'if (!isLatest()) return;')).toBeGreaterThanOrEqual(2);

    const out = readApp('src/components/OutpatientPharmacyClient.tsx');
    for (const lit of [
      'const mainSeqRef = useRef(0);',
      'const waitSeqRef = useRef(0);',
      'const detailSeqRef = useRef(0);',
      'void loadMain(appliedMain);',
      'void loadWaiting(appliedWait.yfbmCode, appliedWait.yxq);',
      'onRetry={() => void loadMain(appliedMain)}',
    ])
      expect(out).toContain(lit);
    // Chỉ còn đúng 1 lần mỗi literal: ở form submit (nộp lọc mới);
    // retry/tải lại sau ghi đã chuyển sang applied snapshot ở trên.
    expect(count(out, 'void loadMain(keyword);')).toBe(1);
    expect(count(out, 'void loadWaiting(yfbmCode, yxq);')).toBe(1);

    const search = readApp('src/components/MedicineSearch.tsx');
    for (const lit of [
      'seqRef.current += 1;',
      'const seen = new Set<string>();',
      "r.ypId != null ? `id:${r.ypId}` : r.ypCode ? `code:${r.ypCode}` : ''",
    ])
      expect(search).toContain(lit);

    const usage = readApp('src/components/DrugUsageDictionary.tsx');
    expect(count(usage, '} else if (isLatest()) {')).toBe(2);
  });

  it('options race + required thật: StockActionPanel/ParityPanel', () => {
    const stock = readApp('src/components/StockActionPanel.tsx');
    expect(stock).toContain('const optionsSeqRef = useRef<Record<string, number>>({});');
    expect(stock).toContain('if (isLatest()) setOptions');
    expect(count(stock, 'required={f.required}')).toBe(3);

    const parity = readApp('src/components/ParityPanel.tsx');
    expect(parity).toContain('const optionsSeqRef = useRef<Record<string, number>>({});');
    expect(parity).toContain('if (isLatestOptions()) setOptions');
    expect(count(parity, 'required={f.required}')).toBe(2);
  });

  it('money2 tổng portal giữ 23', () => {
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) money2 += count(readApp(rel), `format: 'money2'`);
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
