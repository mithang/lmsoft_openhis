import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDeniedAutoColumn } from '@/lib/emr-ui-helpers';

/**
 * dot-1430 (fix-forward, verify dot-1344/1356 phát hiện, lỗi từ dot-262):
 * PatientDetailView tuple curated là [key, nhãn tiếng Việt, value] nhưng
 * render labelOf(k) với k là NHÃN ('Số nhập viện'/'Họ tên'...) — nhãn miss
 * cả map cục bộ EMR lẫn map chung i18n nên mọi dt hiện 'Trường dữ liệu'.
 * Fix ít xâm lấn: render nhãn curated trực tiếp {label}; key gốc vẫn dùng
 * cho strip denylist dot-1356 (Lxrdh bị strip) và cellText(v, key).
 * Ranh giới: dt tự suy từ detailEntries (HomeRecordView) nhận KEY thật nên
 * vẫn labelOf(k); EntityForm không đụng.
 */
const root = join(__dirname, '..', '..');
const record = readFileSync(join(root, 'src/components/EmrRecordViews.tsx'), 'utf8');

function sliceBetween(src: string, start: string, end: string): string {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a);
  expect(a).toBeGreaterThanOrEqual(0);
  expect(b).toBeGreaterThan(a);
  return src.slice(a, b);
}

const patientDetail = sliceBetween(
  record,
  'export function PatientDetailView',
  'export function DiagView',
);

/** Tuple curated [key, nhãn, value] khai trong PatientDetailView. */
const curated = [...patientDetail.matchAll(/\['([A-Za-z]+)', '([^']+)',/g)]
  .map((m) => ({ key: m[1], label: m[2] }));

describe('dot-1430 — dt PatientDetailView hiện nhãn curated, không Trường dữ liệu', () => {
  it('tuple curated đủ trường, nhãn tiếng Việt đúng, không nhãn fallback', () => {
    expect(curated.length).toBeGreaterThanOrEqual(14);
    const byKey = Object.fromEntries(curated.map(({ key, label }) => [key, label]));
    expect(byKey.Zyh).toBe('Số nhập viện');
    expect(byKey.Xm).toBe('Họ tên');
    expect(byKey.DeptName).toBe('Khoa');
    expect(byKey.BedName).toBe('Giường');
    for (const { key, label } of curated) {
      expect(label).not.toBe('Trường dữ liệu');
      expect(label).not.toBe(key);
      expect(label.trim().length).toBeGreaterThan(0);
    }
  });

  it('render {label} trực tiếp, không đưa nhãn qua labelOf (fail ở parent dot-1425)', () => {
    expect(patientDetail).toContain('fields.map(([key, label, v])');
    expect(patientDetail).toContain('<dt className="text-slate-500">{label}</dt>');
    expect(patientDetail).not.toContain('labelOf(k)');
    expect(patientDetail).not.toContain('labelOf(label)');
    // key gốc vẫn là khóa dòng + key cho cellText (dot-1425)
    expect(patientDetail).toContain('<div key={key}');
    expect(patientDetail).toContain('{cellText(v, key)}');
  });

  it('strip dot-1356 giữ nguyên: Lxrdh vẫn bị lọc khỏi dt, trường khác giữ', () => {
    expect(patientDetail).toContain('.filter(([key]) => !isDeniedAutoColumn(key))');
    expect(isDeniedAutoColumn('Lxrdh')).toBe(true);
    const shown = curated.filter(({ key }) => !isDeniedAutoColumn(key));
    expect(shown.map(({ key }) => key)).not.toContain('Lxrdh');
    expect(shown.map(({ label }) => label)).not.toContain('Điện thoại liên hệ');
    expect(shown.map(({ label }) => label)).toContain('Số nhập viện');
    expect(shown.map(({ label }) => label)).toContain('Họ tên');
    for (const { label } of shown) expect(label).not.toBe('Trường dữ liệu');
  });

  it('không sửa quá tay: dt detailEntries (key thật) vẫn labelOf(k)', () => {
    const home = sliceBetween(
      record,
      'export function HomeRecordView',
      'export function TemplatesView',
    );
    expect(home).toContain('detailEntries(data).map(([k, v])');
    expect(home).toContain('<dt className="text-slate-500">{labelOf(k)}</dt>');
  });
});
