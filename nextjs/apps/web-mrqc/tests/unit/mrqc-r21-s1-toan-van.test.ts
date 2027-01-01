import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildRecordContentEnvelope,
  normalizeRecordContentQuery,
  RecordContentSchema,
  recordContentErrorMessage,
  resolveRecordContentIdentity,
} from '@/lib/emr-record-content';

/**
 * Vòng 21 S1 — mục 5 toàn văn hồ sơ còn PARTIAL duy nhất: BFF chưa
 * từng được gọi live nên rà đường session/auth + envelope EMR.API
 * 5335 tìm defect khiến lần gọi thật đầu tiên có thể hỏng/lộ lỗi:
 *
 * - Route lấy identity bằng `(userCode ?? rygh).trim()`: userCode
 *   trắng/toàn ký tự vô hình (phiên vẫn hợp lệ khi userId thật,
 *   vòng 7) chặn mất rygh thật -> lỗi "thiếu mã người dùng" giả;
 *   ký tự vô hình kẹp hai đầu mã (ZWSP/BOM, trim không gỡ) gửi
 *   nguyên xuống EMR.API; rygh trắng gửi '' thay vì lùi userCode
 *   như backend UserCode()/Rygh() tự fallback hai chiều. Tổ chức
 *   đã chuẩn hóa normalizedIdentityText vòng 19 nhưng identity thì
 *   chưa — lệch luật danh tính vòng 13/14.
 * - Tham số blid/zyh/bllx chỉ trim khoảng trắng: mã kẹp ZWSP hai
 *   đầu (dữ liệu cây/dán tay) so khớp exact ở backend
 *   RequireRelation nên "Không tìm thấy bệnh án." giả; mã bẩn ký
 *   tự vô hình giữa chuỗi phải fail-closed 400 thay vì gửi mã
 *   lookalike. bllx bẩn/rỗng -> '' để backend lùi rel.bllx thật.
 * - recordContentErrorMessage bỏ qua sub_code của ApiError: lỗi
 *   Auth/GetToken của tài khoản dịch vụ (AUTH_FAILED "Tên đăng
 *   nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa",
 *   ORGANIZE_MISMATCH, TOKEN_SAVE_FAILED) có dấu tiếng Việt nên
 *   lọt nguyên ra giao diện — người dùng tưởng tài khoản của mình
 *   sai/khóa. INTERNAL_SERVER_ERROR mang inner.Message kỹ thuật
 *   cũng lọt nếu message tình cờ có dấu. Phải map theo sub_code
 *   trước nhánh giữ message nghiệp vụ.
 * - Giá trị rỗng thật giữ nguyên: html '' (tệp rỗng thật) và
 *   bllx '' vẫn qua, không biến thành lỗi.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');
const ZWSP = '​';

describe('r21-s1: identity toàn văn chuẩn hóa như tổ chức, fallback hai chiều', () => {
  it('userCode trắng/vô hình không chặn rygh thật; kẹp vô hình hai đầu được gỡ', () => {
    expect(resolveRecordContentIdentity({ userCode: '   ', rygh: 'NV001' })).toEqual({
      userCode: 'NV001',
      rygh: 'NV001',
    });
    expect(resolveRecordContentIdentity({ userCode: ZWSP, rygh: ' NV002 ' })).toEqual({
      userCode: 'NV002',
      rygh: 'NV002',
    });
    expect(
      resolveRecordContentIdentity({ userCode: `${ZWSP}NV003${ZWSP}`, rygh: '' }),
    ).toEqual({ userCode: 'NV003', rygh: 'NV003' });
  });

  it('rygh trắng lùi userCode; cả hai không thật thì null (fail-closed)', () => {
    expect(resolveRecordContentIdentity({ userCode: 'NV004', rygh: '  ' })).toEqual({
      userCode: 'NV004',
      rygh: 'NV004',
    });
    expect(resolveRecordContentIdentity({ userCode: '', rygh: null })).toBeNull();
    expect(resolveRecordContentIdentity({ userCode: undefined, rygh: undefined })).toBeNull();
    expect(resolveRecordContentIdentity({})).toBeNull();
  });

  it('mã bẩn ký tự vô hình giữa chuỗi không gửi lookalike: lùi ứng viên sạch hoặc null', () => {
    expect(
      resolveRecordContentIdentity({ userCode: `NV${ZWSP}005`, rygh: 'NV005' }),
    ).toEqual({ userCode: 'NV005', rygh: 'NV005' });
    expect(resolveRecordContentIdentity({ userCode: `NV${ZWSP}006`, rygh: '' })).toBeNull();
  });
});

describe('r21-s1: tham số toàn văn chuẩn hóa trước khi gửi EMR.API', () => {
  it('gỡ kẹp khoảng trắng/vô hình hai đầu blid/zyh/bllx', () => {
    expect(
      normalizeRecordContentQuery({
        blid: ` ${ZWSP}BL-1${ZWSP} `,
        bllx: ' LX1 ',
        zyh: `${ZWSP}01000`,
      }),
    ).toEqual({ blid: 'BL-1', bllx: 'LX1', zyh: '01000' });
  });

  it('bẩn giữa chuỗi: blid/zyh thành rỗng để route 400, bllx rỗng để backend lùi rel.bllx', () => {
    expect(
      normalizeRecordContentQuery({ blid: `BL${ZWSP}1`, bllx: `LX${ZWSP}1`, zyh: '01000' }),
    ).toEqual({ blid: '', bllx: '', zyh: '01000' });
    // bllx rỗng thật giữ nguyên '' (backend tự lùi loại mẫu của relation).
    expect(normalizeRecordContentQuery({ blid: 'BL-1', bllx: '', zyh: '01000' })).toEqual({
      blid: 'BL-1',
      bllx: '',
      zyh: '01000',
    });
  });
});

describe('r21-s1: lỗi GetToken tài khoản dịch vụ không lộ ra giao diện', () => {
  const withSub = (message: string, subCode: string) =>
    Object.assign(new Error(message), { code: 40004, subCode });

  it('AUTH_FAILED/ORGANIZE_MISMATCH/TOKEN_SAVE_FAILED thành lỗi xác thực EMR rõ việc', () => {
    const auth = recordContentErrorMessage(
      withSub('Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa', 'AUTH_FAILED'),
    );
    expect(auth).toContain('bệnh án điện tử');
    expect(auth).not.toContain('mật khẩu');
    expect(auth).not.toContain('tài khoản đã bị khóa');

    const org = recordContentErrorMessage(
      withSub('Tài khoản không thuộc phạm vi tổ chức của API này', 'ORGANIZE_MISMATCH'),
    );
    expect(org).toContain('bệnh án điện tử');
    expect(org).not.toContain('Tài khoản không thuộc');

    const save = recordContentErrorMessage(
      withSub('Không lưu được token, vui lòng thử lại', 'TOKEN_SAVE_FAILED'),
    );
    expect(save).not.toContain('token');
    expect(save).toContain('bệnh án điện tử');
  });

  it('INTERNAL_SERVER_ERROR không lộ inner.Message kỹ thuật dù có dấu tiếng Việt', () => {
    const msg = recordContentErrorMessage(
      withSub('Lỗi tại ĐọcTệp(): đường dẫn D:\\EmrFile\\x.html không truy cập được', 'INTERNAL_SERVER_ERROR'),
    );
    expect(msg).toContain('bệnh án điện tử');
    expect(msg).not.toContain('EmrFile');
    expect(msg).not.toContain('ĐọcTệp');
  });

  it('lỗi nghiệp vụ không sub_code giữ nguyên; EMR.API tắt vẫn câu kết nối', () => {
    expect(recordContentErrorMessage(new Error('Không tìm thấy bệnh án.'))).toBe(
      'Không tìm thấy bệnh án.',
    );
    expect(recordContentErrorMessage(new Error('Không tìm thấy tệp bệnh án.'))).toBe(
      'Không tìm thấy tệp bệnh án.',
    );
    const down = recordContentErrorMessage(
      Object.assign(new Error('fetch failed'), { code: 'NETWORK' }),
    );
    expect(down).toContain('Không kết nối được hệ thống bệnh án điện tử');
  });
});

describe('r21-s1: giá trị rỗng thật giữ nguyên, route dùng chuẩn hóa mới', () => {
  it('html rỗng thật qua schema; envelope giữ bllx rỗng và identity canonical', () => {
    expect(RecordContentSchema.parse({ html: '', meta: {} })).toEqual({ html: '', meta: {} });
    const env = buildRecordContentEnvelope(
      { blid: 'BL-1', bllx: '', zyh: '01000' },
      'tok',
      { userCode: 'NV001', rygh: 'NV001' },
      'ORG1',
      new Date('2027-01-01T08:00:00+07:00'),
    );
    expect(env.bllx).toBe('');
    expect(env.userCode).toBe('NV001');
    expect(env.OrganizeId).toBe('ORG1');
  });

  it('route dùng resolveRecordContentIdentity + normalizeRecordContentQuery, 400 khi blid/zyh rỗng sau chuẩn hóa', () => {
    const route = read('app/api/qc/toan-van-ho-so/route.ts');
    expect(route).toContain('resolveRecordContentIdentity(operator)');
    expect(route).toContain('normalizeRecordContentQuery(parsed.data)');
    expect(route).not.toContain('(operator.userCode ?? operator.rygh');
    expect(route).toContain('Phiên đăng nhập thiếu mã người dùng');
  });
});
