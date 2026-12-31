import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidVisitNumData } from '@/components/VisitNumChart';
import type { VisitNumData } from '@/lib/visit-num';

/**
 * Vòng 43 slice S4 web-base-web — biểu đồ số lượng người khám
 * trang chủ (VisitNumChart). Quy trình sáu bước:
 * (1) Planning: rà dữ liệu thật, trạng thái rỗng, fail-closed khi
 * payload sai shape, màu đơn sắc xanh biển mẫu 3, nhãn trục có
 * dấu, a11y (aria-label + bảng thay thế). Kết quả rà: lib
 * visit-num đã fail-closed ở tầng chuẩn hóa, nhưng component tin
 * tuyệt đối kiểu VisitNumData — payload sai shape lọt tới nơi vẽ
 * (tháng thiếu/lệch thứ tự, số âm/NaN/lẻ, tổng không khớp tháng)
 * vẫn vẽ đường/bảng sai thay vì báo lỗi; dữ liệu thật toàn 0
 * (demo chưa có lượt khám năm hiện tại) vẽ phẳng số 0 không ghi
 * chú nên dễ bị hiểu là lỗi tải hoặc số liệu mẫu; trục tung chỉ
 * có con số, không ghi đơn vị. Senior tự duyệt: thêm kiểm tra
 * shape lúc chạy ngay trong component (fail-closed về trạng thái
 * lỗi tiếng Việt có dấu, không vẽ số bịa), ghi chú rỗng khi tổng
 * thật bằng 0 (vẫn giữ biểu đồ/bảng số 0 thật hệ thống trả về),
 * nhãn đơn vị trục tung "Số người"; giữ nguyên màu xanh biển
 * #003087 + xám, aria-label và bảng 12 tháng thay thế.
 * (2) Review kế hoạch: khóa cũ dot3387 khóa chuỗi
 * "if (!data || !data.hasData)" và thứ tự visit-num-error trước
 * outpatientTotal — giữ nguyên nhánh đó, nhánh sai shape đặt sau,
 * hàm kiểm tra đặt cuối tệp. Không sửa lib/route/trang chủ.
 * (3) Development như trên. (4) Testing: test này đỏ trước, xanh
 * sau, chạy targeted vitest; không build/login/POST thật.
 * (5) Review kết quả: quét màu trong component chỉ còn xanh biển
 * + xám/trắng, nhãn tháng/đơn vị có dấu, bảng thay thế còn đủ.
 * (6) Publishing: worker chỉ commit trên nhánh
 * dot-r43-baseweb-s4-chart, parent merge/push.
 * Residual trung thực: chưa kiểm live/screenshot trong slice;
 * web-checker vòng cần xác nhận trang chủ demo (chưa có lượt
 * khám năm hiện tại) hiện ghi chú rỗng và biểu đồ/bảng 0 thật.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/VisitNumChart.tsx'), 'utf8');

function makeData(outpatient: number[], inpatient: number[]): VisitNumData {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    outpatient: outpatient[i] ?? 0,
    inpatient: inpatient[i] ?? 0,
  }));
  return {
    months,
    outpatientTotal: months.reduce((s, m) => s + m.outpatient, 0),
    inpatientTotal: months.reduce((s, m) => s + m.inpatient, 0),
    hasData: true,
  };
}

describe('vòng 43 S4 VisitNumChart: fail-closed khi payload sai shape', () => {
  it('dữ liệu thật hợp lệ (kể cả toàn 0) được vẽ', () => {
    expect(isValidVisitNumData(makeData([3, 0, 5], [1, 2]))).toBe(true);
    expect(isValidVisitNumData(makeData([], []))).toBe(true);
  });

  it('thiếu dữ liệu / hasData false không phải dữ liệu vẽ được', () => {
    expect(isValidVisitNumData(null)).toBe(false);
    expect(isValidVisitNumData(undefined)).toBe(false);
    expect(isValidVisitNumData({ ...makeData([], []), hasData: false })).toBe(false);
  });

  it('tháng thiếu, thừa hoặc lệch thứ tự đều bị chặn', () => {
    const short = makeData([], []);
    short.months = short.months.slice(0, 11);
    expect(isValidVisitNumData(short)).toBe(false);
    const swapped = makeData([], []);
    swapped.months[0] = { month: 2, outpatient: 0, inpatient: 0 };
    expect(isValidVisitNumData(swapped)).toBe(false);
    expect(
      isValidVisitNumData({
        ...makeData([], []),
        months: '12' as unknown as VisitNumData['months'],
      }),
    ).toBe(false);
  });

  it('số âm, NaN, lẻ, chuỗi hoặc tổng lệch tháng đều bị chặn', () => {
    const negative = makeData([], []);
    negative.months[0].outpatient = -1;
    negative.outpatientTotal = -1;
    expect(isValidVisitNumData(negative)).toBe(false);
    const nan = makeData([], []);
    nan.months[0].inpatient = Number.NaN;
    expect(isValidVisitNumData(nan)).toBe(false);
    const float = makeData([], []);
    float.months[0].outpatient = 1.5;
    float.outpatientTotal = 1.5;
    expect(isValidVisitNumData(float)).toBe(false);
    const text = makeData([], []);
    (text.months[0] as { outpatient: unknown }).outpatient = '3';
    expect(isValidVisitNumData(text)).toBe(false);
    expect(isValidVisitNumData({ ...makeData([3], []), outpatientTotal: 99 })).toBe(false);
    expect(isValidVisitNumData({ ...makeData([], []), inpatientTotal: Number.NaN })).toBe(false);
  });

  it('sai shape hiện trạng thái lỗi tiếng Việt có dấu, không vẽ biểu đồ', () => {
    expect(src).toContain('if (!isValidVisitNumData(data))');
    expect(src).toContain('Dữ liệu số lượng người khám trả về không đúng định dạng');
    expect(src.indexOf('if (!isValidVisitNumData(data))')).toBeLessThan(
      src.indexOf('data-testid="visit-num-chart"'),
    );
  });
});

describe('vòng 43 S4 VisitNumChart: rỗng thật, nhãn trục, màu, a11y', () => {
  it('tổng thật bằng 0 hiện ghi chú rỗng có dấu, không bịa số', () => {
    expect(src).toContain('data-testid="visit-num-empty-note"');
    expect(src).toContain('chưa ghi nhận lượt khám');
    expect(src).toContain('không phải số liệu mẫu');
  });

  it('nhãn trục có dấu: tháng đầy đủ và đơn vị trục tung', () => {
    expect(src).toContain('Tháng {m.month}');
    expect(src).toContain('>Số người<');
  });

  it('màu đơn sắc xanh biển + xám/trắng, không màu lạ', () => {
    const hexes = new Set([...src.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase()));
    expect([...hexes].sort()).toEqual(
      // Vòng 54 S1: thêm mực #212B32 và xám kẻ #E5E9EC hiện hành.
      ['#00215C', '#003087', '#212B32', '#5A6B76', '#768692', '#D0D7DE', '#E5E9EC', '#F0F4F5', '#FFFFFF'].sort(),
    );
  });

  it('a11y: svg có aria-label tổng và bảng 12 tháng thay thế', () => {
    expect(src).toContain('role="img"');
    expect(src).toContain('aria-label={`Biểu đồ đường số lượng người khám 12 tháng:');
    expect(src).toContain('caption="Số lượng người khám theo tháng (ngoại trú / nội trú)"');
    expect(src).toContain("header: 'Ngoại trú'");
    expect(src).toContain("header: 'Nội trú'");
  });
});
