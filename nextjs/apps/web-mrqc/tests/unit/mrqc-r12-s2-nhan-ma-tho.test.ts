import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 12 — S2 UI (chỉ src/app): nhãn cột/chi tiết lệch nghĩa.
 *
 * Defect thật còn sót sau vòng 1–11: nhiều trường MÃ thô của hệ thống
 * gốc được đặt nhãn như TÊN nên người đọc hiểu mã là tên thật:
 * - Bllx (mã loại, vd '1'/'yzd' — trang Mẫu bệnh án đã ghi đúng
 *   'Mã loại') ở Cây bệnh án + Xem trước hồ sơ ghi 'Loại mẫu'.
 * - ZdType (mã, vd '1') ở Chẩn đoán ghi 'Loại chẩn đoán'.
 * - Sex (mã, vd '1') ở Bệnh nhân trung tâm ghi 'Giới tính'.
 * - Yzlx (mã số) ở chi tiết Y lệnh trùng nhãn 'Loại y lệnh' với
 *   Yzlb (tên loại) — hai dòng cùng nhãn, một dòng là mã khó hiểu.
 * - SyncStatus ở Cận lâm sàng ghi 'Trạng thái' mơ hồ, không nói
 *   trạng thái gì (đồng bộ kết quả xét nghiệm/kiểm tra).
 * - IsRoot: nhãn hỏi 'Là gốc' nhưng giá trị trả lời 'Gốc'/'Văn bản'
 *   (Cây bệnh án, Xem trước); riêng Loại bệnh án map '0' thành '—'
 *   nên loại không phải gốc bị đọc thành thiếu dữ liệu.
 * Sửa nhãn cho đúng nghĩa, KHÔNG bịa bảng dịch mã (chưa có căn cứ
 * 1 = nam hay nữ, ZdType/Yzlx từng mã là gì) và không đổi
 * field/key/giá trị gửi đi. Mẫu 3 giữ nguyên: một xanh #003087,
 * không gradient, chữ tiếng Việt có dấu.
 * Residual: mã thô vẫn hiện nguyên văn dưới nhãn 'Mã …' cho tới khi
 * có bảng mã gốc xác minh được; nhãn trong src/components do S3.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const cay = read('src/app/cay-benh-an/page.tsx');
const xemTruoc = read('src/app/ho-so/xem-truoc/page.tsx');
const chanDoan = read('src/app/chan-doan/page.tsx');
const yLenh = read('src/app/y-lenh/page.tsx');
const benhNhan = read('src/app/benh-nhan-trung-tam/page.tsx');
const canLamSang = read('src/app/can-lam-sang/page.tsx');
const loai = read('src/app/loai-benh-an/page.tsx');

describe('MRQC r12 S2 — mã thô phải ghi nhãn Mã, không ghi như tên', () => {
  it('Bllx ở cây bệnh án + xem trước là Mã loại mẫu (cột và chi tiết)', () => {
    for (const src of [cay, xemTruoc]) {
      expect(src.match(/\{ key: 'Bllx', label: 'Mã loại mẫu', field: 'Bllx' \}/g)).toHaveLength(2);
      expect(src).not.toContain("label: 'Loại mẫu'");
    }
  });

  it('ZdType ở chẩn đoán là Mã loại chẩn đoán (cột và chi tiết)', () => {
    expect(chanDoan.match(/\{ key: 'ZdType', label: 'Mã loại chẩn đoán', field: 'ZdType' \}/g)).toHaveLength(2);
    expect(chanDoan).not.toContain("label: 'Loại chẩn đoán'");
  });

  it('Sex ở bệnh nhân trung tâm là Mã giới tính, không bịa dịch mã', () => {
    expect(benhNhan).toContain("{ key: 'Sex', label: 'Mã giới tính', field: 'Sex' }");
    expect(benhNhan).not.toContain("label: 'Giới tính'");
  });

  it('chi tiết y lệnh hết trùng nhãn: Yzlb là tên loại, Yzlx là mã loại', () => {
    expect(yLenh).toContain("{ key: 'Yzlb', label: 'Loại y lệnh', field: 'Yzlb' }");
    expect(yLenh).toContain("{ key: 'Yzlx', label: 'Mã loại y lệnh', field: 'Yzlx' }");
    expect(yLenh.match(/label: 'Loại y lệnh', field: 'Yz/g)).toHaveLength(2);
  });
});

describe('MRQC r12 S2 — nhãn trạng thái/vị trí nói đúng nghĩa', () => {
  it('SyncStatus ở cận lâm sàng là Trạng thái đồng bộ (cột và chi tiết)', () => {
    expect(
      canLamSang.match(/\{ key: 'SyncStatus', label: 'Trạng thái đồng bộ', field: 'SyncStatus' \}/g),
    ).toHaveLength(2);
    expect(canLamSang).not.toContain("label: 'Trạng thái', field: 'SyncStatus'");
  });

  it('IsRoot cây bệnh án + xem trước: nhãn Vị trí trong cây, đáp Gốc/Văn bản', () => {
    for (const src of [cay, xemTruoc]) {
      expect(src).toContain(
        "{ key: 'IsRoot', label: 'Vị trí trong cây', field: 'IsRoot', map: { '1': 'Gốc', '0': 'Văn bản' } }",
      );
      expect(src).not.toContain("label: 'Là gốc'");
    }
  });

  it('IsRoot loại bệnh án: 0 là Không phải loại gốc, không hiện thành thiếu', () => {
    expect(
      loai.match(
        /\{ key: 'IsRoot', label: 'Vị trí trong cây', field: 'IsRoot', map: \{ '1': 'Loại gốc', '0': 'Không phải loại gốc' \} \}/g,
      ),
    ).toHaveLength(2);
    expect(loai).not.toContain("'0': '—'");
    expect(loai).not.toContain("label: 'Là gốc'");
  });
});

describe('MRQC r12 S2 — không đổi dữ liệu, mẫu 3 giữ nguyên', () => {
  it('field/key/apiPath/mặc định giữ nguyên ở các trang đã sửa nhãn', () => {
    expect(cay).toContain('apiPath="/api/qc/cay-benh-an"');
    expect(chanDoan).toContain('apiPath="/api/qc/chan-doan"');
    expect(yLenh).toContain('apiPath="/api/qc/y-lenh"');
    expect(benhNhan).toContain('apiPath="/api/qc/benh-nhan-trung-tam"');
    expect(canLamSang).toContain('apiPath="/api/qc/can-lam-sang"');
    expect(loai).toContain('apiPath="/api/qc/loai-benh-an"');
    for (const src of [cay, xemTruoc, chanDoan, yLenh, benhNhan, canLamSang, loai]) {
      expect(src).not.toMatch(/gradient/);
      expect(src).toContain('text-2xl font-bold text-slate-900');
    }
  });
});
