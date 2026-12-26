/**
 * dot-2769 (review139 slice6) — PRINT X-15 bước 1(b): xuất XML
 * giám định BHYT mẫu theo QĐ 130/QĐ-BYT (sửa đổi 4750/3176) —
 * quyết định docs/decisions-vn-group34.md mục 6+7, senior tự
 * approve.
 *
 * Phạm vi bước 1: gói GIAMDINHHS 1 hồ sơ với XML1 (tổng hợp),
 * XML2 (chi tiết thuốc), XML3 (chi tiết DVKT/VTYT), dữ liệu
 * ZZFAKE, CHƯA ký số thật: CHUKYDONVI mang dấu
 * ZZFAKE-CHUA-KY-SO-THAT và cert fake không được gắn dữ liệu
 * không có dấu ZZFAKE (chặn dùng cert giả cho hồ sơ thật).
 * Tổng tiền tính từ chi tiết, không nhận tổng truyền vào.
 *
 * Residual: XML0 check-in, XML4 cận lâm sàng, XML5 diễn biến
 * lâm sàng, XML6+ giấy tờ, bảng kê chi phí, ký số tổ chức bằng
 * chứng thư thật + gửi Cổng giám định BHXH (production), nối dữ
 * liệu chi phí thật từ Sett/CIS. File mẫu này KHÔNG gửi cổng
 * được và không trình bày là đã giám định/thanh toán.
 */

export interface BhytXmlLine {
  ma: string;
  ten: string;
  donViTinh?: string;
  soLuong: number;
  donGia: number;
}

export interface BhytXmlInput {
  facilityCode: string;
  facilityName: string;
  patient: {
    code: string;
    fullName: string;
    dob: string; // yyyyMMdd
    gender: '1' | '2';
    bhytCard: string;
    maDkbd: string;
    gtTheTu: string; // yyyyMMdd
    gtTheDen: string; // yyyyMMdd
  };
  encounter: {
    maLk: string;
    maDoiTuongKcb: string;
    ngayVao: string; // yyyyMMddHHmm
    ngayRa: string; // yyyyMMddHHmm
    maLoaiKcb: string;
    maBenh: string;
    maBenhKhac?: string;
    ketQuaDtri: string;
    tinhTrangRv: string;
  };
  drugs: BhytXmlLine[];
  services: BhytXmlLine[];
  /** ISO string; NGAYLAP yyyyMMddHHmm giờ Asia/Ho_Chi_Minh. */
  exportedAt: string;
}

export const ZZFAKE_CERT_MARK = 'ZZFAKE-CHUA-KY-SO-THAT';

export const ZZFAKE_SAMPLE_BHYT_INPUT: BhytXmlInput = {
  facilityCode: 'ZZFAKE-CSKCB-01',
  facilityName: 'ZZFAKE Bệnh viện Mẫu OpenHIS',
  patient: {
    code: 'ZZFAKE-BN-0001',
    fullName: 'ZZFAKE Nguyễn Văn Mẫu',
    dob: '19900101',
    gender: '1',
    bhytCard: 'ZZFAKE-BHYT-0001',
    maDkbd: 'ZZFAKE-DKBD-01',
    gtTheTu: '20260101',
    gtTheDen: '20261231',
  },
  encounter: {
    maLk: 'ZZFAKE-LK-0001',
    maDoiTuongKcb: '1',
    ngayVao: '202612260800',
    ngayRa: '202612261100',
    maLoaiKcb: '1',
    maBenh: 'K29.7',
    ketQuaDtri: '1',
    tinhTrangRv: '1',
  },
  drugs: [
    {
      ma: 'ZZFAKE-THUOC-01',
      ten: 'ZZFAKE Thuốc mẫu 500mg',
      donViTinh: 'Viên',
      soLuong: 10,
      donGia: 1000,
    },
  ],
  services: [
    {
      ma: 'ZZFAKE-DVKT-01',
      ten: 'ZZFAKE Khám bệnh mẫu',
      donViTinh: 'Lần',
      soLuong: 1,
      donGia: 50000,
    },
  ],
  exportedAt: '2026-12-26T05:00:00.000Z',
};

function escXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function tag(name: string, value: string | number): string {
  return `<${name}>${escXml(String(value))}</${name}>`;
}

function lineTotal(line: BhytXmlLine): number {
  if (!(line.soLuong > 0) || !(line.donGia >= 0)) {
    throw new Error(`Dòng chi phí không hợp lệ: ${line.ma}`);
  }
  return Math.round(line.soLuong * line.donGia * 100) / 100;
}

function ngayLap(exportedAt: string): string {
  const date = new Date(exportedAt);
  if (Number.isNaN(date.getTime())) throw new Error('Thời gian xuất XML không hợp lệ');
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}${get('month')}${get('day')}${get('hour')}${get('minute')}`;
}

function fileHoso(loai: string, innerXml: string): string {
  // Nội dung đã escape từng trường; chặn tuyệt đối phá CDATA.
  const safe = innerXml.replace(/\]\]>/g, ']]&gt;');
  return `<FILEHOSO><LOAIHOSO>${loai}</LOAIHOSO><NOIDUNGFILE><![CDATA[${safe}]]></NOIDUNGFILE></FILEHOSO>`;
}

export interface BhytXmlOutput {
  xml: string;
  signed: false;
  certMark: string;
  totals: { thuoc: number; dichVu: number; tongChi: number };
}

export function buildBhytGiamDinhXml(input: BhytXmlInput): BhytXmlOutput {
  const fakeMarked =
    input.encounter.maLk.includes('ZZFAKE') ||
    input.patient.code.includes('ZZFAKE');
  if (!fakeMarked) {
    throw new Error(
      'Cert fake ZZFAKE chỉ dùng cho dữ liệu mẫu có dấu ZZFAKE; hồ sơ thật phải ký số tổ chức bằng chứng thư thật',
    );
  }
  const thuoc = input.drugs.reduce((s, l) => s + lineTotal(l), 0);
  const dichVu = input.services.reduce((s, l) => s + lineTotal(l), 0);
  const tongChi = Math.round((thuoc + dichVu) * 100) / 100;
  const p = input.patient;
  const e = input.encounter;

  const xml1 =
    '<DSACH_TONGHOP><TONGHOP>' +
    tag('MA_LK', e.maLk) +
    tag('STT', 1) +
    tag('MA_BN', p.code) +
    tag('HO_TEN', p.fullName) +
    tag('NGAY_SINH', p.dob) +
    tag('GIOI_TINH', p.gender) +
    tag('MA_THE_BHYT', p.bhytCard) +
    tag('MA_DKBD', p.maDkbd) +
    tag('GT_THE_TU', p.gtTheTu) +
    tag('GT_THE_DEN', p.gtTheDen) +
    tag('MA_DOITUONG_KCB', e.maDoiTuongKcb) +
    tag('NGAY_VAO', e.ngayVao) +
    tag('NGAY_RA', e.ngayRa) +
    tag('MA_LOAI_KCB', e.maLoaiKcb) +
    tag('MA_CSKCB', input.facilityCode) +
    tag('MA_BENH', e.maBenh) +
    tag('MA_BENH_KHAC', e.maBenhKhac ?? '') +
    tag('KET_QUA_DTRI', e.ketQuaDtri) +
    tag('TINH_TRANG_RV', e.tinhTrangRv) +
    tag('T_THUOC', thuoc) +
    tag('T_DVKT', dichVu) +
    tag('T_TONGCHI', tongChi) +
    '</TONGHOP></DSACH_TONGHOP>';

  const xml2 =
    '<DSACH_CHI_TIET_THUOC>' +
    input.drugs
      .map(
        (l, i) =>
          '<CHI_TIET_THUOC>' +
          tag('MA_LK', e.maLk) +
          tag('STT', i + 1) +
          tag('MA_THUOC', l.ma) +
          tag('TEN_THUOC', l.ten) +
          tag('DON_VI_TINH', l.donViTinh ?? '') +
          tag('SO_LUONG', l.soLuong) +
          tag('DON_GIA', l.donGia) +
          tag('THANH_TIEN', lineTotal(l)) +
          '</CHI_TIET_THUOC>',
      )
      .join('') +
    '</DSACH_CHI_TIET_THUOC>';

  const xml3 =
    '<DSACH_CHI_TIET_DVKT>' +
    input.services
      .map(
        (l, i) =>
          '<CHI_TIET_DVKT>' +
          tag('MA_LK', e.maLk) +
          tag('STT', i + 1) +
          tag('MA_DICH_VU', l.ma) +
          tag('TEN_DICH_VU', l.ten) +
          tag('DON_VI_TINH', l.donViTinh ?? '') +
          tag('SO_LUONG', l.soLuong) +
          tag('DON_GIA', l.donGia) +
          tag('THANH_TIEN', lineTotal(l)) +
          '</CHI_TIET_DVKT>',
      )
      .join('') +
    '</DSACH_CHI_TIET_DVKT>';

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!-- ZZFAKE: XML giám định BHYT mẫu theo QĐ 130/QĐ-BYT (sửa đổi 4750/3176), CHƯA ký số thật, không gửi Cổng giám định -->\n' +
    '<GIAMDINHHS><THONGTINHOSO>' +
    tag('NGAYLAP', ngayLap(input.exportedAt)) +
    tag('SOLUONGHOSO', 1) +
    '</THONGTINHOSO><DANHSACHHOSO><HOSO>' +
    fileHoso('XML1', xml1) +
    fileHoso('XML2', xml2) +
    fileHoso('XML3', xml3) +
    '</HOSO></DANHSACHHOSO>' +
    tag('CHUKYDONVI', ZZFAKE_CERT_MARK) +
    '</GIAMDINHHS>\n';

  return { xml, signed: false, certMark: ZZFAKE_CERT_MARK, totals: { thuoc, dichVu, tongChi } };
}
