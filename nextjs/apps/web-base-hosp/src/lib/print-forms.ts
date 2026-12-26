/**
 * dot-2769 (review139 slice6) — PRINT X-15 bước 1(a): render HTML
 * in/PDF-ready biểu mẫu ưu tiên theo TT 32/2023/TT-BYT (Phụ lục
 * XXVIII, mã BV1/BV2) — quyết định docs/decisions-vn-group34.md
 * mục 6, senior tự approve.
 *
 * Phạm vi bước 1: bìa hồ sơ bệnh án nội khoa 01/BV1, phiếu khám
 * bệnh/bệnh án ngoại trú 15/BV1, bản tóm tắt hồ sơ bệnh án
 * 52/BV2. HTML độc lập (không phụ thuộc Shell/CSS portal) với
 * @page A4 để trình duyệt in/lưu PDF; mỗi bản in bắt buộc có tên
 * cơ sở, mã người bệnh, thời gian in, người in (truy vết bản in
 * của dữ liệu sức khỏe nhạy cảm). Dữ liệu mẫu ZZFAKE có banner +
 * watermark, không dùng cho hồ sơ thật.
 *
 * Residual (chưa làm ở bước 1): phiếu theo dõi/chăm sóc 37/BV2,
 * giấy cam kết, bảng kê chi phí KCB, nối dữ liệu hồ sơ thật từ
 * API EMR/CIS, render PDF phía server + ký số. X-15 chưa promote
 * chỉ bằng slice này; cần live-check desktop/mobile bản in mẫu.
 */

export type PrintFormId = 'bia-ho-so' | 'phieu-kham' | 'ban-tom-tat';

export interface PrintFormDef {
  id: PrintFormId;
  /** Mã mẫu số theo TT 32/2023/TT-BYT. */
  code: string;
  title: string;
}

export const PRINT_FORM_CATALOG: readonly PrintFormDef[] = [
  { id: 'bia-ho-so', code: '01/BV1', title: 'BÌA HỒ SƠ BỆNH ÁN NỘI KHOA' },
  { id: 'phieu-kham', code: '15/BV1', title: 'PHIẾU KHÁM BỆNH — BỆNH ÁN NGOẠI TRÚ' },
  { id: 'ban-tom-tat', code: '52/BV2', title: 'BẢN TÓM TẮT HỒ SƠ BỆNH ÁN' },
] as const;

export interface PrintFormData {
  facility: { name: string; code?: string; address?: string };
  patient: {
    code: string;
    fullName: string;
    dob?: string;
    gender?: string;
    bhytCard?: string;
    address?: string;
  };
  encounter?: {
    recordNo?: string;
    department?: string;
    admittedAt?: string;
    dischargedAt?: string;
    reason?: string;
    diagnosis?: string;
    treatmentSummary?: string;
    outcome?: string;
    doctor?: string;
  };
  /** ISO string hoặc Date; hiển thị giờ Asia/Ho_Chi_Minh. */
  printedAt: string | Date;
  printedBy: string;
  /** true = dữ liệu mẫu ZZFAKE, in banner cảnh báo. */
  fake?: boolean;
}

export const ZZFAKE_SAMPLE_PRINT_DATA: PrintFormData = {
  facility: {
    name: 'ZZFAKE Bệnh viện Mẫu OpenHIS',
    code: 'ZZFAKE-CSKCB-01',
    address: 'ZZFAKE Địa chỉ mẫu, Việt Nam',
  },
  patient: {
    code: 'ZZFAKE-BN-0001',
    fullName: 'ZZFAKE Nguyễn Văn Mẫu',
    dob: '01/01/1990',
    gender: 'Nam',
    bhytCard: 'ZZFAKE-BHYT-0001',
    address: 'ZZFAKE Địa chỉ người bệnh mẫu',
  },
  encounter: {
    recordNo: 'ZZFAKE-HS-0001',
    department: 'ZZFAKE Khoa Nội mẫu',
    admittedAt: '26/12/2026 08:00',
    dischargedAt: '26/12/2026 11:00',
    reason: 'ZZFAKE Lý do khám mẫu',
    diagnosis: 'ZZFAKE Chẩn đoán mẫu (K29.7)',
    treatmentSummary: 'ZZFAKE Tóm tắt quá trình điều trị mẫu',
    outcome: 'ZZFAKE Đỡ, ra viện mẫu',
    doctor: 'ZZFAKE BS. Mẫu',
  },
  printedAt: '2026-12-26T05:00:00.000Z',
  printedBy: 'ZZFAKE Người in mẫu (000000)',
  fake: true,
};

function esc(value: string | undefined): string {
  return (value ?? '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPrintTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Thời gian in không hợp lệ');
  }
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function rows(pairs: Array<[string, string | undefined]>): string {
  return pairs
    .map(
      ([label, value]) =>
        `<tr><th scope="row">${esc(label)}</th><td>${esc(value)}</td></tr>`,
    )
    .join('');
}

function bodySections(id: PrintFormId, d: PrintFormData): string {
  const p = d.patient;
  const e = d.encounter ?? {};
  const admin = `<h2>I. Hành chính</h2><table>${rows([
    ['Họ và tên người bệnh', p.fullName],
    ['Mã người bệnh', p.code],
    ['Ngày sinh', p.dob],
    ['Giới tính', p.gender],
    ['Số thẻ BHYT', p.bhytCard],
    ['Địa chỉ', p.address],
    ['Số hồ sơ bệnh án', e.recordNo],
    ['Khoa/phòng', e.department],
  ])}</table>`;
  if (id === 'bia-ho-so') {
    return `${admin}<h2>II. Vào viện — ra viện</h2><table>${rows([
      ['Thời gian vào viện', e.admittedAt],
      ['Thời gian ra viện', e.dischargedAt],
      ['Chẩn đoán', e.diagnosis],
      ['Kết quả điều trị', e.outcome],
      ['Bác sĩ điều trị', e.doctor],
    ])}</table>`;
  }
  if (id === 'phieu-kham') {
    return `${admin}<h2>II. Khám bệnh</h2><table>${rows([
      ['Lý do khám', e.reason],
      ['Thời gian khám', e.admittedAt],
      ['Chẩn đoán', e.diagnosis],
      ['Xử trí / hẹn tái khám', e.treatmentSummary],
      ['Bác sĩ khám', e.doctor],
    ])}</table>`;
  }
  return `${admin}<h2>II. Tóm tắt quá trình khám, điều trị</h2><table>${rows([
    ['Thời gian vào viện', e.admittedAt],
    ['Thời gian ra viện', e.dischargedAt],
    ['Chẩn đoán', e.diagnosis],
    ['Tóm tắt quá trình điều trị', e.treatmentSummary],
    ['Tình trạng ra viện', e.outcome],
    ['Bác sĩ điều trị', e.doctor],
  ])}</table>`;
}

export function renderPrintFormHtml(
  id: PrintFormId,
  data: PrintFormData,
): string {
  const form = PRINT_FORM_CATALOG.find((f) => f.id === id);
  if (!form) throw new Error(`Biểu mẫu in không hỗ trợ: ${id}`);
  if (!data.facility.name.trim()) {
    throw new Error('Thiếu tên cơ sở khám bệnh, chữa bệnh');
  }
  if (!data.patient.code.trim()) {
    throw new Error('Thiếu mã người bệnh');
  }
  if (!data.printedBy.trim()) {
    throw new Error('Thiếu người in');
  }
  const printedAt = formatPrintTime(data.printedAt);
  const fakeBanner = data.fake
    ? '<p class="fake-banner">ZZFAKE — DỮ LIỆU MẪU, KHÔNG DÙNG CHO HỒ SƠ THẬT</p>'
    : '';
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>${esc(form.title)} (MS: ${esc(form.code)}) — ${esc(data.patient.code)}</title>
<style>
@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; }
body { font-family: "Times New Roman", Times, serif; font-size: 14px; color: #000; margin: 0; }
header { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #000; padding-bottom: 8px; }
.facility { font-weight: bold; text-transform: uppercase; }
.quoc-hieu { text-align: center; font-weight: bold; }
.quoc-hieu .motto { font-weight: normal; font-style: italic; }
.ms { text-align: right; white-space: nowrap; }
h1 { text-align: center; font-size: 20px; margin: 18px 0 4px; }
.legal { text-align: center; font-style: italic; margin: 0 0 12px; }
h2 { font-size: 15px; margin: 16px 0 6px; }
table { width: 100%; border-collapse: collapse; }
th, td { border: 1px solid #444; padding: 6px 8px; text-align: left; vertical-align: top; }
th { width: 34%; font-weight: normal; background: #f2f2f2; }
footer { margin-top: 20px; border-top: 1px solid #444; padding-top: 8px; font-size: 12px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.sign { display: flex; justify-content: space-between; margin-top: 28px; text-align: center; }
.sign div { width: 45%; }
.fake-banner { border: 2px dashed #b91c1c; color: #b91c1c; font-weight: bold; text-align: center; padding: 8px; }
@media print { body { margin: 0; } .no-print { display: none; } }
</style>
</head>
<body>
${fakeBanner}
<header>
<div><div class="facility">${esc(data.facility.name)}</div><div>${esc(data.facility.address)}</div><div>Mã cơ sở: ${esc(data.facility.code)}</div></div>
<div class="quoc-hieu">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<div class="motto">Độc lập - Tự do - Hạnh phúc</div></div>
<div class="ms">MS: ${esc(form.code)}</div>
</header>
<h1>${esc(form.title)}</h1>
<p class="legal">(Ban hành kèm theo Thông tư số 32/2023/TT-BYT ngày 31/12/2023 của Bộ Y tế)</p>
${bodySections(id, data)}
<div class="sign"><div>Người bệnh / đại diện<br><br><br>(Ký, ghi rõ họ tên)</div><div>Bác sĩ điều trị<br><br><br>${esc(data.encounter?.doctor)}</div></div>
<footer>
<span>Mã người bệnh: ${esc(data.patient.code)}</span>
<span>Thời gian in: ${esc(printedAt)}</span>
<span>Người in: ${esc(data.printedBy)}</span>
</footer>
</body>
</html>`;
}
