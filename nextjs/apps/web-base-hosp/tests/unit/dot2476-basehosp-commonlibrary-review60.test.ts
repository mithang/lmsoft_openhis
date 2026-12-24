import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2476 review vòng 60 slice 1 (CommonLibrary
 * A035 ChargeItemForm/A041 SysCommonChargeCategoryForm/
 * A042 SysCommonMedicineAdd/A043 SysCommonStuffAdd/
 * A044 SysMedicalOrderFrequencyForm): đối chiếu form gốc
 * HOSP.Web Views/CommonLibrary + CommonLibraryController
 * (5 form chỉ return View, submit sang controller entity)
 * với Next /he-thong/thu-vien-chung.
 * Defect thật còn lại sau dot-2457/2469:
 * 1) A041: form gốc có 3 select hiện
 *    mzprintreportcode/mzprintbillcode/reportdlcode
 *    (bindSelect ChargeCategory/GetTreeSelectJson theo tổ
 *    chức, thư viện chung orgId="*") nhưng tab sfdl Next
 *    thiếu hẳn — không xem/sửa được 3 mã báo cáo/quyết
 *    toán của nhóm thu phí lớn thư viện chung (trang
 *    phan-loai-phi thường đã có đủ 3 field này).
 * 2) A044: nhãn zxzqdw tab yzpc thiếu "thực hiện" so với
 *    form + gridList5 gốc ("Đơn vị thời gian chu kỳ thực
 *    hiện", trang tan-suat-y-lenh đã đúng).
 * 3) Validator dot-2457 chỉ ép required/enum/số/cờ: field
 *    tùy chọn dạng chuỗi/mã của cả 4 form (gg/sccj/pzwh/
 *    gjybdm/ybdm/gjybmc/wjdm/bz/badlCode/zxks/sqlx/
 *    nbdlCode/xnhybdm; mzprint* /reportdlcode/fjmc;
 *    ycmc/spm/pzwh/gjybdm/gjybmc/ybdm/ybgg/bz/zxdw/
 *    ypflCode/mrpc/mryf/zbbz/yptssx/tsypbz/xnhybdm/
 *    djdw/ypbzdm/ypzsm/sfdlMc/ypflMc + mzzybz thuốc)
 *    nhận object/mảng/bool qua BFF lọt Ent overlay
 *    HOSP.API (entity đều string) thay vì 400 fail-closed.
 *    Fix kind clearableText: chuỗi trim, rỗng explicit giữ
 *    '' để xóa giá trị cũ như form gốc serialize (UI
 *    BaseCrud strip rỗng nên không đổi hành vi UI), lệch
 *    dạng chặn; mzzybz thuốc enum 0/1/2 như select gốc.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

async function expectBlocked(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(400);
  expect(callBaseMock).not.toHaveBeenCalled();
  callBaseMock.mockClear();
}

async function expectPassed(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(200);
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
  callBaseMock.mockClear();
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

const CHARGE_ITEM = {
  sfxmmc: 'Khám bệnh',
  sfxmCode: 'KB01',
  py: 'KB',
  zfxz: '1',
  jjcl: '2',
  dj: 50000,
  dw: 'Lần',
  sfdlCode: '1002',
  ybbz: '1',
  mzzybz: '0',
};
const CHARGE_CATEGORY = {
  dlmc: 'Phí khám',
  dlCode: '1002',
  py: 'PK',
  dllb: '2',
  fjCode: '1002',
  mzzybz: '0',
};
const MEDICINE = {
  ypmc: 'Paracetamol',
  py: 'P',
  dlCode: '01',
  ypCode: 'YP01',
  ypgg: '500mg',
  jldw: 'Viên',
  jl: 1,
  ybbz: '1',
  zfxz: '4',
  lsj: 1000,
  zycldw: 'Viên',
  mzcldw: 'Viên',
  bzdw: 'Hộp',
  jzlx: '1',
  jybz: '1',
  jx: 'Viên nén',
  zycls: 10,
  mzcls: 10,
  bzs: 10,
  isKss: '0',
  kssId: '',
};

describe('dot-2476 A041 sfdl đủ 3 select báo cáo gốc', () => {
  it('mzprintreportcode/mzprintbillcode/reportdlcode select FK hideInTable, nhãn gốc', () => {
    const byName = new Map(
      commonLibraryTabConfigs.sfdl.fields.map((f) => [f.name, f]),
    );
    const expected: Record<string, string> = {
      mzprintreportcode: 'Nhóm lớn báo cáo ngoại trú',
      mzprintbillcode: 'Nhóm lớn quyết toán ngoại trú',
      reportdlcode: 'Nhóm lớn báo cáo chung',
    };
    for (const [name, label] of Object.entries(expected)) {
      const f = byName.get(name);
      expect(f, name).toBeTruthy();
      expect(f?.label).toBe(label);
      expect(f?.type).toBe('select');
      expect(f?.optionsAction).toBe('ChargeCategory_GetTreeSelectJson');
      expect(f?.hideInTable).toBe(true);
      expect(f?.hideInForm).toBeUndefined();
      expect(f?.required).toBeUndefined();
    }
  });

  it('A044 nhãn zxzqdw đủ "thực hiện" như form/grid gốc', () => {
    const f = commonLibraryTabConfigs.yzpc.fields.find(
      (x) => x.name === 'zxzqdw',
    );
    expect(f?.label).toBe('Đơn vị thời gian chu kỳ thực hiện');
  });
});

describe('dot-2476 validator field tùy chọn chuỗi/mã', () => {
  it('A035 ChargeItem: object/mảng/bool ở field tùy chọn bị chặn', async () => {
    for (const field of [
      'gg', 'sccj', 'pzwh', 'gjybdm', 'ybdm', 'gjybmc', 'wjdm',
      'bz', 'badlCode', 'zxks', 'sqlx', 'nbdlCode', 'xnhybdm',
    ]) {
      await expectBlocked('SysChargeItem_SubmitForm', {
        entity: { ...CHARGE_ITEM, [field]: { x: 1 } },
      });
    }
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, gg: ['a'] },
    });
    await expectBlocked('SysChargeItem_SubmitForm', {
      entity: { ...CHARGE_ITEM, bz: true },
    });
  });

  it('A035 hợp lệ: chuỗi trim, rỗng explicit giữ để xóa như form gốc', async () => {
    const payload = await expectPassed('SysChargeItem_SubmitForm', {
      keyValue: '7',
      entity: { sfxmId: '7', gg: '  hộp  ', bz: '', badlCode: '' },
    });
    expect(payload.entity).toMatchObject({ gg: 'hộp', bz: '', badlCode: '' });
  });

  it('A041 ChargeCategory: 3 mã báo cáo + fjmc lệch dạng chặn, hợp lệ qua', async () => {
    for (const field of [
      'mzprintreportcode', 'mzprintbillcode', 'reportdlcode', 'fjmc',
    ]) {
      await expectBlocked('ChargeCategory_SubmitForm', {
        entity: { ...CHARGE_CATEGORY, [field]: ['1002'] },
      });
    }
    const payload = await expectPassed('ChargeCategory_SubmitForm', {
      entity: {
        ...CHARGE_CATEGORY,
        mzprintreportcode: ' 1002 ',
        mzprintbillcode: '',
        reportdlcode: '1001',
      },
    });
    expect(payload.entity).toMatchObject({
      mzprintreportcode: '1002',
      mzprintbillcode: '',
      reportdlcode: '1001',
    });
  });

  it('A042/A043 SysMedicine: field tùy chọn lệch dạng chặn', async () => {
    for (const field of [
      'ycmc', 'spm', 'pzwh', 'gjybdm', 'gjybmc', 'ybdm', 'ybgg',
      'bz', 'zxdw', 'ypflCode', 'mrpc', 'mryf', 'zbbz', 'yptssx',
      'tsypbz', 'xnhybdm', 'djdw', 'ypbzdm', 'ypzsm', 'sfdlMc',
      'ypflMc',
    ]) {
      await expectBlocked('SysMedicine_SubmitForm', {
        entity: { ...MEDICINE, [field]: { x: 1 } },
      });
    }
  });

  it('A042/A043 hợp lệ + mzzybz enum 0/1/2, lạ chặn', async () => {
    const payload = await expectPassed('SysMedicine_SubmitForm', {
      entity: {
        ...MEDICINE,
        ycmc: '  Nhà sản xuất A ',
        bz: '',
        zbbz: '1',
        mzzybz: '2',
      },
    });
    expect(payload.entity).toMatchObject({
      ycmc: 'Nhà sản xuất A',
      bz: '',
      zbbz: '1',
      mzzybz: '2',
    });
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, mzzybz: '9' },
    });
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, mzzybz: { x: 1 } },
    });
  });
});
