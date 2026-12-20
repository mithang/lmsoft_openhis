import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity, type SettParityAction } from '@/lib/sett-parity';

/**
 * dot-1378 (xếp chồng dot-1359): rà cột tường minh nhạy cảm/kỹ thuật còn lại
 * trong mọi SettParityPanel config web-sett.
 * - Không còn cột sfzh/zjh/organizeid/email/mobile/lxrdh/jkkh/sbkh nào
 *   (dot-1471 ngoại lệ hẹp: cột zjh 'Số giấy tờ' list BHYT đúng gốc
 *   MedicalInsurance/Index.cshtml:68 + selector dot-1505, đúng 2 cột
 *   ở bao-hiem-y-te;
 *   dot-1985 ghi nhận dot-1479/1505: bao-hiem đúng gốc
 *   CommercialInsuranceFiling/Index.cshtml:69 + selector tra bệnh nhân
 *   Form.cshtml hiện blh/xm/zjh/csny — đúng 2 cột zjh ở trang đó).
 * - Cột thừa duy nhất: kh 'Số thẻ' ở danh sách đăng ký khám (rowAction mzh,
 *   hideWhen ghzt) + danh sách nội trú (rowAction zyh) -> bỏ cột 3 trang,
 *   strip payload hẹp theo action (+ alias cùng backend RegList/
 *   InpatientList, không consumer UI) gồm denylist + kh/csny.
 * - Giữ có consumer/mục đích thật: CardNo/cardNo (Hủy thẻ/cấp thẻ),
 *   patid/csny/phone (tra cứu nhận diện bệnh nhân), jyyzm (mục đích tra mã
 *   xác thực), Id/CreatorCode/Account/IP (quản trị/audit).
 * Field nhập kh (đăng ký/nhập viện, người dùng tự gõ) giữ nguyên — không
 * đổi payload ghi.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

function mockSettFetch(data: unknown) {
  const orig = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    json: async () => ({ code: 10000, msg: '', data, sub_code: '', sub_msg: '' }),
  })) as unknown as typeof fetch;
  return () => {
    globalThis.fetch = orig;
  };
}

function parityPages(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...parityPages(p));
    else if (name === 'page.tsx') out.push(p);
  }
  return out;
}

describe('dot-1378 Sett parity cột nhạy cảm còn lại', () => {
  it('không trang parity nào còn cột sfzh/zjh/organizeid/email/mobile/lxrdh/jkkh/sbkh/kh', () => {
    const banned = ['sfzh', 'sfz', 'zjh', 'organizeid', 'email', 'mobilephone', 'lxrdh', 'jkkh', 'sbkh', 'kh'];
    for (const page of parityPages(join(process.cwd(), 'src/app'))) {
      const t = readFileSync(page, 'utf8');
      if (!t.includes('SettParityPanel')) continue;
      for (const key of banned) {
        // dot-1471: zjh chỉ được hiện đúng 1 cột ở list BHYT (gốc
        // MedicalInsurance/Index.cshtml:68 'Số giấy tờ'); mọi trang
        // khác vẫn cấm như cũ.
        // dot-1985: bao-hiem-y-te (dot-1471 list + dot-1505 selector)
        // và bao-hiem (dot-1479 list + dot-1505 selector) mỗi trang
        // đúng 2 cột zjh 'Số giấy tờ', không hơn; trang khác vẫn cấm.
        if (
          key === 'zjh' &&
          (page.endsWith('bao-hiem-y-te/page.tsx') || page.endsWith('bao-hiem/page.tsx'))
        ) {
          expect(t.split("{ key: 'zjh', label: 'Số giấy tờ' }")).toHaveLength(3);
          expect(t.toLowerCase().split("key: 'zjh'")).toHaveLength(3);
          continue;
        }
        expect(t.toLowerCase(), `${page} cột ${key}`).not.toContain(`key: '${key}'`);
      }
    }
  });

  it('3 trang bỏ cột kh, cột còn lại + rowAction/hideWhen + field nhập kh nguyên', () => {
    for (const rel of ['src/app/dang-ky-ngoai-tru/page.tsx', 'src/app/huy-dang-ky/page.tsx']) {
      const t = read(rel);
      expect(t).not.toContain("{ key: 'kh'");
      for (const col of ["{ key: 'mzh'", "{ key: 'xm'", "{ key: 'blh'", "{ key: 'ghzt'", "{ key: 'ghrq'"]) {
        expect(t).toContain(col);
      }
      expect(t).toContain("paramKey: 'mzh', rowKey: 'mzh'");
    }
    expect(read('src/app/dang-ky-ngoai-tru/page.tsx')).toContain(
      "hideWhen: { key: 'ghzt', values: ['2'] }",
    );
    // Field nhập kh đăng ký mới giữ nguyên (payload ghi không đổi).
    expect(read('src/app/dang-ky-ngoai-tru/page.tsx')).toContain("{ name: 'kh', label: 'Số thẻ' , required: true}");

    const nv = read('src/app/nhap-vien/page.tsx');
    expect(nv).not.toContain("{ key: 'kh'");
    for (const col of ["{ key: 'zyh'", "{ key: 'xm'", "{ key: 'blh'", "{ key: 'cw'", "{ key: 'cyrq'"]) {
      expect(nv).toContain(col);
    }
    expect(nv).toContain("paramKey: 'zyh', rowKey: 'zyh'");
    expect(nv).toContain("{ name: 'kh', label: 'Số thẻ' , required: true}");
  });

  it('payload RegList/InpatientList (+alias) strip kh/csny/denied mọi case/nested, giữ rowKey/hideWhen/cột', async () => {
    const reg = {
      rows: [{
        ghnm: 1, mzh: 'MZ1', blh: 'BA1', kh: 'THE001', KH: 'THE002', xm: 'A', xb: '1',
        csny: '1990-01-01', ks: 'K1', ys: 'BS1', ghf: 1, zlf: 2, ghzt: '2', ghrq: '2026-01-01',
        CreatorCode: '000000', nested: { Kh: 'THE003', Csny: '1991-01-01', OrganizeId: 'org-1', je: 1 },
      }],
      records: 1,
    };
    for (const action of ['OutpatientReg_SelectRegisterlist', 'OutpatientReg_GetRegListJson'] as SettParityAction[]) {
      const restore = mockSettFetch(reg);
      try {
        const result = await callSettParity('org', '000000', action, {});
        expect(result.data).toEqual({
          rows: [{
            ghnm: 1, mzh: 'MZ1', blh: 'BA1', xm: 'A', xb: '1', ks: 'K1', ys: 'BS1',
            ghf: 1, zlf: 2, ghzt: '2', ghrq: '2026-01-01', nested: { je: 1 },
          }],
          records: 1,
        });
        const payload = JSON.stringify(result.data);
        for (const leaked of ['THE001', 'THE002', 'THE003', '1990-01-01', 'org-1']) {
          expect(payload).not.toContain(leaked);
        }
      } finally {
        restore();
      }
    }

    const inp = {
      rows: [{
        syxh: 1, zyh: '00001', patid: '100000', xm: 'A', blh: 'BA1', kh: 'THE001',
        ks: 'K1', bq: 'B1', cw: 'G1', zybz: '1', ryrq: '2026-01-01', cyrq: null,
        CreatorCode: '000000', nested: { KH: 'THE002', CardNo: 'THE003', je: 1 },
      }],
      records: 1,
    };
    for (const action of [
      'Inpatient_GetInpatientListJson',
      'Inpatient_GridInPatientGridJson',
      'AccountManage_PatSearchInfo',
      'PatientInHosList_LoadData',
    ] as SettParityAction[]) {
      const restore = mockSettFetch(inp);
      try {
        const result = await callSettParity('org', '000000', action, {});
        expect(result.data).toEqual({
          rows: [{
            syxh: 1, zyh: '00001', xm: 'A', blh: 'BA1', ks: 'K1', bq: 'B1', cw: 'G1',
            zybz: '1', ryrq: '2026-01-01', cyrq: null, nested: { je: 1 },
          }],
          records: 1,
        });
        expect(JSON.stringify(result.data)).not.toContain('THE00');
      } finally {
        restore();
      }
    }
  });

  it('không strip diện rộng: cột giữ có consumer/mục đích thật nguyên payload + cột', async () => {
    // Tra cứu bệnh nhân: patid nhập đăng ký, csny/phone nhận diện trùng tên.
    const pat = [{ patid: '100000', xm: 'A', blh: 'BA1', xb: '1', csny: '1990-01-01', phone: '0900000000', zjh: '001' }];
    let restore = mockSettFetch(pat);
    try {
      const result = await callSettParity('org', '000000', 'OutpatientReg_PatSearchInfo', {});
      expect(result.data).toEqual(pat);
    } finally {
      restore();
    }
    const dk = read('src/app/dang-ky-ngoai-tru/page.tsx');
    expect(dk).toContain("{ key: 'csny', label: 'Ngày sinh' }");
    expect(dk).toContain("{ key: 'phone', label: 'Điện thoại' }");

    // jyyzm là mục đích của section tra mã xác thực BHYT.
    const jy = [{ prm_ykc010: 'DK1', jylsh: 'GD1', jyyzm: 'XYZ' }];
    restore = mockSettFetch(jy);
    try {
      const result = await callSettParity('org', '000000', 'DealGuiAnNotConfirm_GetJyyzmByJylsh', {});
      expect(result.data).toEqual(jy);
    } finally {
      restore();
    }
    expect(read('src/app/dang-ky-giu-cho/page.tsx')).toContain("{ key: 'jyyzm', label: 'Mã xác thực' }");

    // CardNo Hủy thẻ + cardNo cấp thẻ (ho-so-benh-nhan).
    const hs = read('src/app/ho-so-benh-nhan/page.tsx');
    expect(hs).toContain("{ key: 'CardNo', label: 'Số thẻ' }");
    expect(hs).toContain("rowAction: { label: 'Hủy thẻ', action: 'HospiterRes_CardVoids', paramKey: 'CardNo', rowKey: 'CardNo'");
    expect(hs).toContain("{ key: 'cardNo', label: 'Số thẻ' }");
    expect(hs).toContain("{ key: 'phone', label: 'Điện thoại' }");
  });
});
