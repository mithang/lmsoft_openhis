/**
 * dot-2769 (review139 slice6) bước 1 + dot-2775 (review140
 * slice6) bước 2 — PRINT/XML X-15: xuất XML giám định BHYT mẫu
 * theo QĐ 130/QĐ-BYT (sửa đổi 4750/3176) — quyết định
 * docs/decisions-vn-group34.md mục 6+7, senior tự approve.
 *
 * Gói GIAMDINHHS 1 hồ sơ: XML1 tổng hợp, XML2 thuốc, XML3
 * DVKT/VTYT, XML4 cận lâm sàng + XML5 diễn biến lâm sàng (bước
 * 2, chỉ phát khi có dữ liệu, MA_LK khóa xuyên bảng,
 * MA_BENH_CHINH/MA_BENH_KT đúng QĐ 130). Validate chặt định
 * dạng ngày/giới tính/giá trị thẻ/vào-ra/tiền trước khi xuất.
 * Dữ liệu ZZFAKE, CHƯA ký số thật: CHUKYDONVI mang dấu
 * ZZFAKE-CHUA-KY-SO-THAT, cert fake không gắn dữ liệu không có
 * dấu ZZFAKE. Tổng tiền tính từ chi tiết, làm tròn 2 số lẻ.
 *
 * Residual: XML0 check-in, XML6+ giấy tờ, ký số tổ chức bằng
 * chứng thư thật + gửi Cổng giám định BHXH (production), nối dữ
 * liệu chi phí thật từ Sett/CIS. File mẫu KHÔNG gửi cổng được,
 * không trình bày là đã giám định/thanh toán.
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
  /** XML4 cận lâm sàng (tùy chọn, chỉ phát khi có dòng). */
  canLamSang?: Array<{
    maDichVu: string;
    tenDichVu?: string;
    ngayYl: string; // yyyyMMddHHmm
    ngayKq?: string; // yyyyMMddHHmm
    ketQua?: string;
    donViDo?: string;
  }>;
  /** XML5 diễn biến lâm sàng (tùy chọn, chỉ phát khi có dòng). */
  dienBien?: Array<{
    thoiGian: string; // yyyyMMddHHmm
    dienBien: string;
    nguoiThucHien?: string;
  }>;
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
  canLamSang: [
    {
      maDichVu: 'ZZFAKE-CLS-01',
      tenDichVu: 'ZZFAKE Xét nghiệm mẫu',
      ngayYl: '202612260900',
      ngayKq: '202612261000',
      ketQua: 'ZZFAKE Kết quả mẫu',
      donViDo: 'ZZFAKE mg/dL',
    },
  ],
  dienBien: [
    {
      thoiGian: '202612260830',
      dienBien: 'ZZFAKE Diễn biến lâm sàng mẫu',
      nguoiThucHien: 'ZZFAKE BS. Mẫu',
    },
  ],
  exportedAt: '2026-12-26T05:00:00.000Z',
};

function escXml(value: string): string {
  // dot-2785: loai ky tu dieu khien khong hop le trong XML 1.0
  // (giu tab/xuong dong/CR), tranh file giam dinh hong cau truc.
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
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
  if (!line.ma.trim() || !line.ten.trim()) {
    throw new Error('Dòng chi phí thiếu mã/tên');
  }
  if (!Number.isFinite(line.soLuong) || line.soLuong <= 0) {
    throw new Error(`Số lượng chi phí không hợp lệ: ${line.ma}`);
  }
  if (!Number.isFinite(line.donGia) || line.donGia < 0) {
    throw new Error(`Đơn giá chi phí không hợp lệ: ${line.ma}`);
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
    hourCycle: 'h23',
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

function isRealDate8(v: string): boolean {
  if (!/^\d{8}$/.test(v)) return false;
  const y = Number(v.slice(0, 4));
  const m = Number(v.slice(4, 6));
  const d = Number(v.slice(6, 8));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isRealDateTime12(v: string): boolean {
  if (!/^\d{12}$/.test(v)) return false;
  const hh = Number(v.slice(8, 10));
  const mm = Number(v.slice(10, 12));
  return isRealDate8(v.slice(0, 8)) && hh <= 23 && mm <= 59;
}

function validateBhytXmlInput(input: BhytXmlInput): void {
  const p = input.patient;
  const e = input.encounter;
  if (!input.facilityCode.trim() || !input.facilityName.trim()) {
    throw new Error('Thiếu mã/tên cơ sở KCB (MA_CSKCB)');
  }
  if (!p.code.trim() || !p.fullName.trim() || !p.bhytCard.trim() || !p.maDkbd.trim()) {
    throw new Error('Thiếu mã người bệnh/họ tên/thẻ BHYT/MA_DKBD');
  }
  if (!isRealDate8(p.dob)) throw new Error('NGAY_SINH không hợp lệ (yyyyMMdd)');
  if (p.gender !== '1' && p.gender !== '2') {
    throw new Error('GIOI_TINH không hợp lệ (1=Nam, 2=Nữ)');
  }
  if (!isRealDate8(p.gtTheTu) || !isRealDate8(p.gtTheDen) || p.gtTheTu > p.gtTheDen) {
    throw new Error('GT_THE_TU/GT_THE_DEN giá trị thẻ không hợp lệ');
  }
  if (!e.maLk.trim()) throw new Error('Thiếu MA_LK');
  if (!isRealDateTime12(e.ngayVao)) throw new Error('NGAY_VAO không hợp lệ (yyyyMMddHHmm)');
  if (!isRealDateTime12(e.ngayRa) || e.ngayRa < e.ngayVao) {
    throw new Error('NGAY_RA không hợp lệ hoặc trước NGAY_VAO');
  }
  if (!e.maBenh.trim()) throw new Error('Thiếu MA_BENH_CHINH (mã bệnh chính)');
  // dot-2785 (review142): ma bat buoc XML1 + quan he thoi gian
  // nghiep vu — truoc day thieu ma/ngay sinh sau ngay vao/dieu tri
  // ngoai han the/NGAY_KQ truoc NGAY_YL/dien bien ngoai dot dieu
  // tri/ho so 0 dong chi phi van xuat duoc XML giam dinh sai.
  if (!e.maDoiTuongKcb.trim()) throw new Error('Thiếu MA_DOITUONG_KCB');
  if (!e.maLoaiKcb.trim()) throw new Error('Thiếu MA_LOAI_KCB');
  if (!e.ketQuaDtri.trim()) throw new Error('Thiếu KET_QUA_DTRI');
  if (!e.tinhTrangRv.trim()) throw new Error('Thiếu TINH_TRANG_RV');
  if (p.dob > e.ngayVao.slice(0, 8)) {
    throw new Error('NGAY_SINH sau NGAY_VAO không hợp lệ');
  }
  if (e.ngayVao.slice(0, 8) < p.gtTheTu || e.ngayRa.slice(0, 8) > p.gtTheDen) {
    throw new Error('GT_THE_TU/GT_THE_DEN: đợt điều trị ngoài hạn thẻ BHYT');
  }
  if (!input.drugs.length && !input.services.length) {
    throw new Error('Hồ sơ giám định thiếu dòng chi phí (thuốc/DVKT)');
  }
  for (const c of input.canLamSang ?? []) {
    if (!c.maDichVu.trim()) throw new Error('XML4 thiếu MA_DICH_VU cận lâm sàng');
    if (!isRealDateTime12(c.ngayYl)) throw new Error('XML4 NGAY_YL y lệnh không hợp lệ');
    if (c.ngayKq !== undefined && !isRealDateTime12(c.ngayKq)) {
      throw new Error('XML4 NGAY_KQ không hợp lệ');
    }
    if (c.ngayKq !== undefined && c.ngayKq < c.ngayYl) {
      throw new Error('XML4 NGAY_KQ kết quả trước NGAY_YL y lệnh');
    }
  }
  for (const d of input.dienBien ?? []) {
    if (!isRealDateTime12(d.thoiGian)) throw new Error('XML5 thời gian diễn biến không hợp lệ');
    if (!d.dienBien.trim()) throw new Error('XML5 thiếu nội dung diễn biến lâm sàng');
    if (d.thoiGian < e.ngayVao || d.thoiGian > e.ngayRa) {
      throw new Error('XML5 diễn biến ngoài đợt điều trị NGAY_VAO/NGAY_RA');
    }
  }
}

export function buildBhytGiamDinhXml(input: BhytXmlInput): BhytXmlOutput {
  validateBhytXmlInput(input);
  // dot-2785: cert fake can DU dau ZZFAKE o moi dinh danh khoa
  // (co so, ma nguoi benh, the BHYT, MA_LK) — truoc day chi can
  // 1 trong MA_LK/ma BN la qua du co so/the la du lieu that.
  const fakeMarked = [
    input.facilityCode,
    input.patient.code,
    input.patient.bhytCard,
    input.encounter.maLk,
  ].every((v) => v.includes('ZZFAKE'));
  if (!fakeMarked) {
    throw new Error(
      'Cert fake ZZFAKE chỉ dùng cho dữ liệu mẫu có dấu ZZFAKE ở cơ sở/mã người bệnh/thẻ BHYT/MA_LK; hồ sơ thật phải ký số tổ chức bằng chứng thư thật',
    );
  }
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const thuoc = round2(input.drugs.reduce((s, l) => s + lineTotal(l), 0));
  const dichVu = round2(input.services.reduce((s, l) => s + lineTotal(l), 0));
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
    tag('MA_BENH_CHINH', e.maBenh) +
    tag('MA_BENH_KT', e.maBenhKhac ?? '') +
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

  const xml4 = input.canLamSang?.length
    ? '<DSACH_CHI_TIET_CLS>' +
      input.canLamSang
        .map(
          (c, i) =>
            '<CHI_TIET_CLS>' +
            tag('MA_LK', e.maLk) +
            tag('STT', i + 1) +
            tag('MA_DICH_VU', c.maDichVu) +
            tag('TEN_DICH_VU', c.tenDichVu ?? '') +
            tag('NGAY_YL', c.ngayYl) +
            tag('NGAY_KQ', c.ngayKq ?? '') +
            tag('KET_QUA', c.ketQua ?? '') +
            tag('DON_VI_DO', c.donViDo ?? '') +
            '</CHI_TIET_CLS>',
        )
        .join('') +
      '</DSACH_CHI_TIET_CLS>'
    : '';

  const xml5 = input.dienBien?.length
    ? '<DSACH_DIEN_BIEN>' +
      input.dienBien
        .map(
          (d, i) =>
            '<DIEN_BIEN>' +
            tag('MA_LK', e.maLk) +
            tag('STT', i + 1) +
            tag('THOI_GIAN_DIEN_BIEN', d.thoiGian) +
            tag('DIEN_BIEN_LAM_SANG', d.dienBien) +
            tag('NGUOI_THUC_HIEN', d.nguoiThucHien ?? '') +
            '</DIEN_BIEN>',
        )
        .join('') +
      '</DSACH_DIEN_BIEN>'
    : '';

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
    (xml4 ? fileHoso('XML4', xml4) : '') +
    (xml5 ? fileHoso('XML5', xml5) : '') +
    '</HOSO></DANHSACHHOSO>' +
    tag('CHUKYDONVI', ZZFAKE_CERT_MARK) +
    '</GIAMDINHHS>\n';

  return { xml, signed: false, certMark: ZZFAKE_CERT_MARK, totals: { thuoc, dichVu, tongChi } };
}
