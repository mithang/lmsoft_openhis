import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2658 (review120 X-21, slice2): residual sau dot-2655
 * (disclosure Orgs/SystemApps). Audit tĩnh tại base c63060b3e:
 * họ panel chọn-dòng/xem-trước còn sót — bấm "Chọn"/ô giường/
 * "Xem bác sĩ" (hoặc đổi select) thì panel tóm tắt/giá trị sẽ
 * điền hiện bên dưới nhưng: nút không aria-pressed (dòng đang
 * chọn không phân biệt được bằng AT, trừ WardBed đã có), không
 * aria-controls tới panel, panel là div trần không landmark gắn
 * heading, và không live region nào báo panel đã hiện/đổi nội
 * dung (focus vẫn ở nút/select, panel có thể ngoài viewport —
 * WCAG 4.1.3 status messages).
 * Mẫu senior tự approve (APG toggle button + GOV.UK/NHS status):
 * chọn-dòng là toggle (aria-pressed + nền nhấn nhìn thấy ở
 * Catalog), aria-controls chỉ khai khi panel đang hiện để
 * IDREF luôn tồn tại (như dot-2655), panel section landmark
 * aria-labelledby heading/panel-title, và announcer sr-only
 * role="status" THƯỜNG TRỰC (render trước khi chọn, chỉ đổi
 * text) báo ngắn "Đã chọn … — … hiện bên dưới" thay vì đọc
 * atomic cả panel dài. Select native (ProductUnit/Agri) giữ
 * nguyên, thêm aria-controls + announcer + landmark.
 * Residual: Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 ghi nhận theo route —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

describe('dot-2658 X-21 panel chọn-dòng/xem-trước: pressed + controls + landmark + status', () => {
  it('WardBedClient: ô giường controls panel, panel section gắn heading, announcer thường trực', () => {
    const src = read('src/components/WardBedClient.tsx');
    expect(src).toContain('aria-pressed={selectedZyh === cell.zyh}');
    expect(src).toContain(
      "aria-controls={selectedZyh === cell.zyh && selectedPatient ? 'ward-bed-patient-summary' : undefined}",
    );
    expect(src).toContain('id="ward-bed-patient-summary"');
    expect(src).toContain('aria-labelledby="ward-bed-patient-summary-heading"');
    expect(src).toContain('id="ward-bed-patient-summary-heading"');
    expect(src).toMatch(
      /<p role="status" className="sr-only">\s*\{selectedPatient\s*\? `Đã chọn giường/,
    );
  });

  it('WardHeadSelectClient: nút Chọn pressed/controls, preview landmark, announcer', () => {
    const src = read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
    expect(src).toContain('aria-pressed={selectedGh === r.gh}');
    expect(src).toContain(
      "aria-controls={selectedGh === r.gh ? 'ward-head-fill-preview' : undefined}",
    );
    expect(src).toContain('id="ward-head-fill-preview"');
    expect(src).toContain('aria-labelledby="ward-head-fill-preview-title"');
    expect(src).toContain('id="ward-head-fill-preview-title"');
    expect(src).toMatch(
      /<p role="status" className="sr-only">\s*\{selected && loadedXz !== null\s*\? `Đã chọn nhân viên/,
    );
  });

  it('MedicineBhytClient: 3 nút Chọn pressed/controls, FillPreview landmark theo id, 3 announcer', () => {
    const src = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    expect(src).toContain('function FillPreview({ fill, id }: { fill: Record<string, string>; id: string })');
    expect(src).toContain('aria-labelledby={`${id}-title`}');
    expect(src).toContain('id={`${id}-title`}');
    expect(src).toContain('aria-pressed={ybSelected === r}');
    expect(src).toContain(
      "aria-controls={ybSelected === r ? 'medicine-bhyt-yb-fill-preview' : undefined}",
    );
    expect(src).toContain('<FillPreview id="medicine-bhyt-yb-fill-preview" fill={ybMedicineFill(ybSelected)} />');
    expect(src).toContain('aria-pressed={xnhSelected === r}');
    expect(src).toContain(
      "aria-controls={xnhSelected === r ? 'medicine-bhyt-xnh-fill-preview' : undefined}",
    );
    expect(src).toContain('<FillPreview id="medicine-bhyt-xnh-fill-preview" fill={{ xnhybdm: xnhSelected.code }} />');
    expect(src).toContain('aria-pressed={nameSelected === r}');
    expect(src).toContain(
      "aria-controls={nameSelected === r ? 'medicine-bhyt-name-fill-preview' : undefined}",
    );
    expect(src).toContain('<FillPreview id="medicine-bhyt-name-fill-preview" fill={ybNameFill(nameSelected)} />');
    // dot-2661: +2 announcer derived debounce (sfdl + hệ số/giá).
    expect(src.match(/<p role="status" className="sr-only">/g)).toHaveLength(5);
    expect(src).toContain('Đã chọn thuốc BHYT ${ybSelected.ypmc}');
    expect(src).toContain('Đã chọn thuốc BHYT nông thôn mới ${xnhSelected.name}');
    expect(src).toContain('Đã chọn hạng mục BHYT ${nameSelected.xmmc}');
  });

  it('ProductUnit/Agri: select controls preview, preview landmark, announcer thường trực', () => {
    const product = read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx');
    expect(product).toContain(
      "aria-controls={selected ? 'product-unit-fill-preview' : undefined}",
    );
    expect(product).toContain('id="product-unit-fill-preview"');
    expect(product).toContain('aria-labelledby="product-unit-fill-preview-title"');
    expect(product).toContain('id="product-unit-fill-preview-title"');
    expect(product).toMatch(
      /<p role="status" className="sr-only">\s*\{selected \? `Đã chọn đơn vị/,
    );
    const agri = read('src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx');
    expect(agri).toContain(
      "aria-controls={selected ? 'agri-fill-preview' : undefined}",
    );
    expect(agri).toContain('id="agri-fill-preview"');
    expect(agri).toContain('aria-labelledby="agri-fill-preview-title"');
    expect(agri).toContain('id="agri-fill-preview-title"');
    expect(agri).toMatch(
      /<p role="status" className="sr-only">\s*\{selected \? `Đã chọn phân loại/,
    );
  });

  it('CatalogClient/ChucVu: nút dòng pressed + controls panel bác sĩ, announcer chọn chức vụ', () => {
    const catalog = read('src/components/CatalogClient.tsx');
    expect(catalog).toContain('const [selectedRow, setSelectedRow] = useState<Row | null>(null);');
    expect(catalog).toContain('aria-pressed={selectedRow === r}');
    expect(catalog).toContain(
      'aria-controls={selectedRow === r ? selectControlsId : undefined}',
    );
    expect(catalog).toContain('setSelectedRow(r);');
    const chucVu = read('src/components/ChucVuClient.tsx');
    expect(chucVu).toContain('selectControlsId="duty-doctors-panel"');
    expect(chucVu).toMatch(
      /<p role="status" className="sr-only">\s*\{selected\s*\? `Đã chọn chức vụ/,
    );
    const duty = read('src/components/DutyDoctors.tsx');
    expect(duty).toContain('id="duty-doctors-panel"');
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2658');
  });
});
