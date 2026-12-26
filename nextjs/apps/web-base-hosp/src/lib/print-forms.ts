/**
 * dot-2769 (review139 slice6) bước 1 + dot-2775 (review140
 * slice6) bước 2 — PRINT X-15: render HTML in/PDF-ready biểu mẫu
 * ưu tiên theo quyết định docs/decisions-vn-group34.md mục 6,
 * senior tự approve. Mẫu: bìa hồ sơ nội khoa 01/BV1, phiếu khám/
 * ngoại trú 15/BV1, bản tóm tắt 52/BV2 (TT 32/2023/TT-BYT Phụ
 * lục XXVIII), phiếu chăm sóc cấp 1 37/BV2 + giấy cam kết chấp
 * thuận phẫu thuật/thủ thuật/gây mê hồi sức 01/BV2 (Phụ lục
 * XXIX), bảng kê chi phí KCB 01/KBCB (QĐ 697/QĐ-BYT
 * 19/03/2026). Bước 2: xuất đúng dữ liệu đầu vào (dòng theo dõi,
 * nội dung cam kết, dòng chi phí + tổng tính từ chi tiết) và
 * validate chặt dữ liệu bắt buộc theo từng mẫu. HTML độc lập
 * @page A4; mỗi bản in có tên cơ sở, mã người bệnh, thời gian
 * in, người in (truy vết dữ liệu sức khỏe nhạy cảm). Mẫu ZZFAKE
 * có banner, không dùng cho hồ sơ thật.
 *
 * dot-2785 (review142): banner ZZFAKE khong tat duoc bang co
 * fake, cam ket bat buoc dai dien + y kien, dong cham soc bat
 * buoc ngay gio, o trong "—", loai ky tu dieu khien.
 *
 * Residual: nối dữ liệu hồ sơ/chi phí thật từ API EMR/CIS/Sett,
 * render PDF phía server + ký số tổ chức thật. X-15 promote cần
 * live-check desktop/mobile bản in mẫu + XML mẫu (mục 6).
 */

export type PrintFormId =
  | 'bia-ho-so'
  | 'phieu-kham'
  | 'ban-tom-tat'
  | 'phieu-cham-soc'
  | 'giay-cam-ket'
  | 'bang-ke-chi-phi';

export interface PrintFormDef {
  id: PrintFormId;
  /** Mã mẫu số theo TT 32/2023/TT-BYT. */
  code: string;
  title: string;
  /** Căn cứ ban hành mẫu, in dưới tiêu đề. */
  legal: string;
}

const TT32 =
  '(Ban hành kèm theo Thông tư số 32/2023/TT-BYT ngày 31/12/2023 của Bộ Y tế)';
export const PRINT_FORM_CATALOG: readonly PrintFormDef[] = [
  { id: 'bia-ho-so', code: '01/BV1', title: 'BÌA HỒ SƠ BỆNH ÁN NỘI KHOA', legal: TT32 },
  { id: 'phieu-kham', code: '15/BV1', title: 'PHIẾU KHÁM BỆNH — BỆNH ÁN NGOẠI TRÚ', legal: TT32 },
  { id: 'ban-tom-tat', code: '52/BV2', title: 'BẢN TÓM TẮT HỒ SƠ BỆNH ÁN', legal: TT32 },
  { id: 'phieu-cham-soc', code: '37/BV2', title: 'PHIẾU CHĂM SÓC CẤP 1', legal: TT32 },
  {
    id: 'giay-cam-ket',
    code: '01/BV2',
    title: 'GIẤY CAM KẾT CHẤP THUẬN PHẪU THUẬT, THỦ THUẬT VÀ GÂY MÊ HỒI SỨC',
    legal: TT32,
  },
  {
    id: 'bang-ke-chi-phi',
    code: '01/KBCB',
    title: 'BẢNG KÊ CHI PHÍ KHÁM BỆNH, CHỮA BỆNH',
    legal:
      '(Ban hành kèm theo Quyết định số 697/QĐ-BYT ngày 19/03/2026 của Bộ Y tế)',
  },
] as const;

export interface CareObservation {
  at: string;
  pulse?: string;
  temperature?: string;
  bloodPressure?: string;
  breathing?: string;
  spo2?: string;
  note?: string;
  nurse?: string;
}

export interface ConsentData {
  procedure?: string;
  risksExplained?: string;
  representative?: string;
  relationship?: string;
  agreed?: boolean;
}

export interface PrintCostLine {
  group?: string;
  code?: string;
  name: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
}

/** Tổng bảng kê tính từ chi tiết; chặn số lượng/đơn giá không hợp lệ. */
export function summarizeCostLines(lines: PrintCostLine[]): {
  lineTotals: number[];
  total: number;
} {
  if (!lines.length) throw new Error('Thiếu dòng chi phí cho bảng kê');
  const lineTotals = lines.map((l) => {
    if (!l.name.trim()) throw new Error('Dòng chi phí thiếu tên nội dung');
    if (!Number.isFinite(l.quantity) || l.quantity <= 0) {
      throw new Error(`Số lượng chi phí không hợp lệ: ${l.name}`);
    }
    if (!Number.isFinite(l.unitPrice) || l.unitPrice < 0) {
      throw new Error(`Đơn giá chi phí không hợp lệ: ${l.name}`);
    }
    return Math.round(l.quantity * l.unitPrice * 100) / 100;
  });
  const total = Math.round(lineTotals.reduce((s, v) => s + v, 0) * 100) / 100;
  return { lineTotals, total };
}

export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) throw new Error('Số tiền không hợp lệ');
  return `${new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 2,
  }).format(amount)} đồng`;
}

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
  careObservations?: CareObservation[];
  consent?: ConsentData;
  costLines?: PrintCostLine[];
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
  careObservations: [
    {
      at: '26/12/2026 08:00',
      pulse: '80',
      temperature: '37,0',
      bloodPressure: '120/80',
      breathing: '16',
      spo2: '98',
      note: 'ZZFAKE Theo dõi mẫu',
      nurse: 'ZZFAKE Điều dưỡng mẫu',
    },
  ],
  consent: {
    procedure: 'ZZFAKE Thủ thuật mẫu',
    risksExplained: 'ZZFAKE Đã giải thích rủi ro mẫu',
    representative: 'ZZFAKE Người đại diện mẫu',
    relationship: 'ZZFAKE Quan hệ mẫu',
    agreed: true,
  },
  costLines: [
    { group: 'Thuốc', code: 'ZZFAKE-THUOC-01', name: 'ZZFAKE Thuốc mẫu 500mg', unit: 'Viên', quantity: 10, unitPrice: 1000 },
    { group: 'Dịch vụ', code: 'ZZFAKE-DVKT-01', name: 'ZZFAKE Khám bệnh mẫu', unit: 'Lần', quantity: 1, unitPrice: 50000 },
  ],
  printedAt: '2026-12-26T05:00:00.000Z',
  printedBy: 'ZZFAKE Người in mẫu (000000)',
  fake: true,
};

function esc(value: string | undefined): string {
  // dot-2785: o trong/trang hien "—" nhu thieu du lieu, loai ky
  // tu dieu khien (tru tab/xuong dong) khoi ban in.
  const clean = (value ?? '').replace(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,
    '',
  );
  return (clean.trim() ? clean : '—')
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
  if (id === 'phieu-cham-soc') {
    const obs = d.careObservations ?? [];
    if (!obs.length) {
      throw new Error('Thiếu dòng theo dõi/chăm sóc cho phiếu chăm sóc');
    }
    // dot-2785: dong theo doi thieu ngay gio khong truy vet duoc.
    if (obs.some((o) => !o.at?.trim())) {
      throw new Error('Dòng theo dõi/chăm sóc thiếu ngày giờ');
    }
    const body = obs
      .map(
        (o) =>
          `<tr><td>${esc(o.at)}</td><td>${esc(o.pulse)}</td><td>${esc(o.temperature)}</td><td>${esc(o.bloodPressure)}</td><td>${esc(o.breathing)}</td><td>${esc(o.spo2)}</td><td>${esc(o.note)}</td><td>${esc(o.nurse)}</td></tr>`,
      )
      .join('');
    return `${admin}<h2>II. Theo dõi, chăm sóc</h2><table><thead><tr><th>Ngày giờ</th><th>Mạch (lần/phút)</th><th>Nhiệt độ (°C)</th><th>Huyết áp (mmHg)</th><th>Nhịp thở (lần/phút)</th><th>SpO2 (%)</th><th>Diễn biến / can thiệp chăm sóc</th><th>Điều dưỡng</th></tr></thead><tbody>${body}</tbody></table>`;
  }
  if (id === 'giay-cam-ket') {
    const c = d.consent ?? {};
    if (!c.procedure?.trim()) {
      throw new Error('Thiếu nội dung phẫu thuật/thủ thuật cam kết');
    }
    // dot-2785: giay cam ket phap ly phai co nguoi dai dien va y
    // kien dong y/khong dong y ro rang; cau ket luan theo dung y
    // kien, khong in "cam ket nhu tren" khi da tu choi/chua co y kien.
    if (!c.representative?.trim()) {
      throw new Error('Thiếu người bệnh/đại diện cam kết');
    }
    if (c.agreed === undefined) {
      throw new Error('Chưa có ý kiến đồng ý/không đồng ý cam kết');
    }
    return `${admin}<h2>II. Nội dung cam kết</h2><table>${rows([
      ['Phẫu thuật/thủ thuật/gây mê hồi sức', c.procedure],
      ['Rủi ro đã được giải thích', c.risksExplained],
      ['Người bệnh/đại diện cam kết', c.representative],
      ['Quan hệ với người bệnh', c.relationship],
      ['Ý kiến cam kết', c.agreed ? 'Đồng ý' : 'Không đồng ý'],
    ])}</table><p>${
      c.agreed
        ? 'Chúng tôi đã được giải thích, hiểu rõ và đồng ý cam kết như trên; giấy này làm bằng chứng.'
        : 'Chúng tôi đã được giải thích, hiểu rõ và không đồng ý thực hiện phẫu thuật/thủ thuật/gây mê hồi sức nêu trên; giấy này làm bằng chứng.'
    }</p>`;
  }
  if (id === 'bang-ke-chi-phi') {
    const lines = d.costLines ?? [];
    const { lineTotals, total } = summarizeCostLines(lines);
    const body = lines
      .map(
        (l, i) =>
          `<tr><td>${i + 1}</td><td>${esc(l.group)}</td><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td>${esc(l.unit)}</td><td class="num">${esc(String(l.quantity))}</td><td class="num">${esc(formatVnd(l.unitPrice))}</td><td class="num">${esc(formatVnd(lineTotals[i]))}</td></tr>`,
      )
      .join('');
    return `${admin}<h2>II. Chi phí khám bệnh, chữa bệnh</h2><table><thead><tr><th>STT</th><th>Nhóm</th><th>Mã</th><th>Nội dung</th><th>Đơn vị tính</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>${body}</tbody><tfoot><tr><th colspan="7">Tổng chi phí</th><td class="num"><strong>${esc(formatVnd(total))}</strong></td></tr></tfoot></table>`;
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
  if (!data.patient.fullName.trim()) {
    throw new Error('Thiếu họ và tên người bệnh');
  }
  if (!data.printedBy.trim()) {
    throw new Error('Thiếu người in');
  }
  const printedAt = formatPrintTime(data.printedAt);
  // dot-2785 (decisions muc 7): du lieu mang dau ZZFAKE luon co
  // banner du co fake bi tat (khong trinh bay fake nhu that);
  // fake:true ma khong dau ZZFAKE o co so/ma nguoi benh thi chan
  // (mau gia phai danh dau ZZFAKE, production nhap that).
  const fakeMarked = /ZZFAKE/i.test(
    `${data.facility.name} ${data.facility.code ?? ''} ${data.patient.code}`,
  );
  if (data.fake && !fakeMarked) {
    throw new Error(
      'Dữ liệu mẫu phải mang dấu ZZFAKE ở cơ sở/mã người bệnh',
    );
  }
  const fakeBanner =
    data.fake || fakeMarked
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
th { font-weight: normal; background: #f2f2f2; }
td.num, th.num { text-align: right; }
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
<p class="legal">${esc(form.legal)}</p>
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
