import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CIS_WRITE_ACTIONS } from '@/lib/cis-write';

/**
 * dot-1348 — note kỹ thuật CIS Việt hóa (raw-headers-scan §2.5/5.7):
 * text người dùng thấy không in tên method/endpoint/field thô
 * (HisDeptQuery…, operatorCode, opr/yyys/zt/qqlx/czr, POST api/…),
 * thay bằng diễn đạt nghiệp vụ; giữ thuật ngữ LIS/PACS/ICD-10, mã
 * nghiệp vụ, tên field form và payload JSON không đổi.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/** Dòng chứa text hiển thị đích trong 1 file (bỏ comment). */
function displayedLines(rel: string, marker: RegExp): string[] {
  return read(rel)
    .split('\n')
    .filter((l) => marker.test(l) && !/^\s*(\*|\/\/)/.test(l));
}

const RAW_TECH =
  /POST api\/|(?:His|Lis|Pacs)[A-Z][A-Za-z]*Query|InpatientBaseInfo|PatientTreatmentInfoQuery|DrgGroupByMedRecord|chs_drg|operatorCode|BaseAPI|ZDDM/;

describe('dot-1348 CIS note kỹ thuật Việt hóa', () => {
  it('LisPacsBrowser: 11 sourceNote nghiệp vụ, giữ LIS/PACS/ICD-10 + số mẫu', () => {
    const notes = [...read('src/components/LisPacsBrowser.tsx').matchAll(/sourceNote:\s*'([^']*)'/g)].map(
      (m) => m[1] ?? '',
    );
    expect(notes).toHaveLength(11);
    for (const n of notes) expect(n).not.toMatch(RAW_TECH);
    const joined = notes.join('\n');
    expect(joined).toContain('hệ thống xét nghiệm (LIS)');
    expect(joined).toContain('hệ thống chẩn đoán hình ảnh (PACS)');
    expect(joined).toContain('ICD-10');
    expect(joined).toContain('37.781 chẩn đoán mẫu');
    expect(joined).toContain('13.470 phẫu thuật mẫu');
  });

  it('note nguồn tra cứu bệnh nhân/lượt khám/DRG không còn endpoint/field thô', () => {
    const files = [
      'src/components/InpatientInfoSearch.tsx',
      'src/components/TreatmentInfoSearch.tsx',
      'src/components/PatientRecord360Search.tsx',
    ];
    for (const f of files) {
      const lines = displayedLines(f, /Nguồn:/);
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l).not.toMatch(RAW_TECH);
        expect(l).not.toMatch(/\b(zyh|xm|mzh)\b/);
      }
    }
    const hub = displayedLines('src/components/BaseCatalogHub.tsx', /source=/);
    expect(hub).toHaveLength(1);
    expect(hub[0]).not.toMatch(RAW_TECH);
    expect(hub[0]).toContain('hệ thống gốc');
    const dict = displayedLines('src/app/tu-dien-chan-doan/page.tsx', /Lưu ý:/);
    expect(dict).toHaveLength(1);
    expect(dict[0]).not.toMatch(RAW_TECH);
    expect(dict[0]).toContain('mã ICD-10 trong dữ liệu gốc');
  });

  it('cis-write: note/label hiển thị không còn field thô, diễn đạt nghiệp vụ', () => {
    const actions = Object.values(CIS_WRITE_ACTIONS).flat();
    const texts = actions.flatMap((a) => [a.note, ...a.fields.map((f) => f.label)]);
    const joined = texts.join('\n');
    expect(joined).not.toMatch(
      /operatorCode|\bopr\b|\byyys\b|qqlx|\bczr\b|xydList JSON|zyzdList JSON|cfzdlist JSON|orderList JSON|tags JSON|\(cfId|\(keyValue|\(yyId|zyh, rq, sj/,
    );
    expect(joined).toContain('mã người thực hiện lấy từ phiên đăng nhập');
    expect(joined).toContain('bác sĩ hẹn/tổ chức/trạng thái lấy từ phiên đăng nhập');
    expect(joined).toContain('Sinh hiệu (dữ liệu dạng JSON; số nhập viện, ngày, giờ bắt buộc)');
  });

  it('không đổi tên field form / khóa JSON bắt buộc (payload giữ nguyên)', () => {
    const actions = Object.values(CIS_WRITE_ACTIONS).flat();
    const names = actions.flatMap((a) => a.fields.map((f) => f.name));
    for (const n of ['xydList', 'zyzdList', 'cfzdlist', 'orderList', 'tags', 'cfId', 'keyValue']) {
      expect(names).toContain(n);
    }
    // dot-1406: yyId cố ý bỏ khỏi form (SaveYY xóa hẹn theo yyId) —
    // không được quay lại thành field nhập được.
    expect(names).not.toContain('yyId');
    const vital = CIS_WRITE_ACTIONS['sinh-hieu']?.[0]?.fields[0];
    expect(vital?.name).toBe('entity');
    expect(vital?.jsonRequiredKeys).toEqual(['zyh', 'rq', 'sj']);
  });
});
