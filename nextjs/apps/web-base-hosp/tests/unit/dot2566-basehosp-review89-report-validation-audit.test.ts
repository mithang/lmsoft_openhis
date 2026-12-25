import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateReportManagementWrite } from '../../src/lib/report-management-submit';

/**
 * dot-2566 (review89 slice3 X-22/X-23): họ ReportManagement
 * (A187-A196) là họ ghi PARTIAL chưa có validator BFF — 5 action
 * ghi trong allowlist (SubmitForm/SubmitFormMain/ReportStopOrON/
 * ReportDel/ReportDelMain) trước đây đi đường generic của
 * base-bff, không nêu tên trong dispatch. Backend HOSP.API
 * (BaseController.Sys2.cs) Ent<ReortMXListVO> không Require
 * trường nào; SysReportDmnService.SubmitFormMain int.Parse
 * ReportType/px (lạ/thiếu -> exception message trả client),
 * Insert Sys_Report với ReportName/HospitalCode/SystemCode/
 * SystemName null và ParentId=ReportID bất kỳ (0/âm = nút gốc
 * giả/mồ côi); SubmitForm Type lạ (không phải "update") rơi
 * nhánh Insert tạo trùng thay vì sửa, thêm mới thiếu
 * ReportCode/SystemCode/HospitalCode/ReportName tạo
 * Sys_ReportTemplate mồ côi không join được cây, sửa thiếu
 * ReportID/HospitalCode/ReportName ghi đè null hoặc NRE;
 * ReportStopOrON ReportStatus bất kỳ int.Parse ghi thẳng
 * (vd "9"), ReportDel/ReportDelMain ReportId thiếu/lạ
 * int.Parse/NRE. Form gốc MianForm/Form.cshtml bắt buộc
 * Tổ chức (HospitalCode, alert "Vui lòng chọn bệnh viện"),
 * Loại báo cáo 1/2, Tên báo cáo/Tên, SystemName/SystemCode/
 * ReportCode nạp disabled/ẩn từ nút cha; UI Next report.ts đã
 * chặn phía client nhưng gọi thẳng /api/base bỏ qua được.
 * Audit: VO không có CreatorCode/LastModifierCode/CreateTime/
 * LastModifyTime, service tự đóng từ OperatorProvider — nhưng
 * entity client khai kèm trường audit/identity/entity-only
 * (zt/ReportStatus/Content/ParentId...) trước đây lọt nguyên
 * qua BFF tới Ent (chỉ sanitize toàn cục cắt vài trường);
 * validator nay allowlist đúng trường VO của từng form, cắt
 * phần còn lại fail-closed. HospitalCode "*" (wildcard join
 * mọi cơ sở ở GetReportTree) giữ nguyên như dữ liệu gốc nạp
 * lại khi sửa — residual ghi trong docs, không tự quyết.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function mainPayload(): Record<string, unknown> {
  return {
    entity: {
      ReportID: 12,
      HospitalCode: 'org-1',
      SystemName: 'Hệ thống HIS',
      SystemCode: 'HIS',
      ReportType: '1',
      ReportName: 'Báo cáo doanh thu',
      px: '3',
    },
  };
}

function detailAddPayload(): Record<string, unknown> {
  return {
    entity: {
      ReportID: 34,
      HospitalCode: 'org-1',
      ReportName: 'Chi tiết doanh thu',
      ReportCode: '1001',
      SystemCode: 'HIS',
    },
  };
}

describe('dot2566 ReportManagement SubmitFormMain fail-closed', () => {
  it('payload đúng form gốc qua, trim + chuẩn hóa ReportID/px', () => {
    const p = mainPayload();
    (p.entity as Record<string, unknown>).ReportName = '  Báo cáo doanh thu  ';
    (p.entity as Record<string, unknown>).ReportID = '012';
    expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).toBeNull();
    const e = p.entity as Record<string, unknown>;
    expect(e.ReportName).toBe('Báo cáo doanh thu');
    expect(e.ReportID).toBe(12);
  });

  it('thiếu/rỗng required gốc bị chặn (HospitalCode/ReportType/ReportName/SystemName/SystemCode)', () => {
    for (const field of [
      'HospitalCode',
      'ReportType',
      'ReportName',
      'SystemName',
      'SystemCode',
    ]) {
      for (const bad of [undefined, '', '   ', null, 123, {}, []]) {
        const p = mainPayload();
        const e = p.entity as Record<string, unknown>;
        if (bad === undefined) delete e[field];
        else e[field] = bad;
        expect(
          validateReportManagementWrite('ReportManagement_SubmitFormMain', p),
          `${field}=${JSON.stringify(bad)}`,
        ).not.toBeNull();
      }
    }
  });

  it('ReportType ngoài 1/2 và px lệch dạng bị chặn thay vì int.Parse exception', () => {
    for (const bad of ['0', '3', 'abc', '1.5']) {
      const p = mainPayload();
      (p.entity as Record<string, unknown>).ReportType = bad;
      expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).not.toBeNull();
    }
    for (const bad of ['-1', '1.5', 'abc', {}, []]) {
      const p = mainPayload();
      (p.entity as Record<string, unknown>).px = bad;
      expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).not.toBeNull();
    }
    // px vắng/rỗng = service gốc để null, không tự chặt hơn gốc
    const p = mainPayload();
    (p.entity as Record<string, unknown>).px = '';
    expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).toBeNull();
    expect((p.entity as Record<string, unknown>).px).toBeUndefined();
  });

  it('ReportID cha phải nguyên dương (0/âm/lệch dạng = nút gốc giả/mồ côi)', () => {
    for (const bad of [undefined, 0, -1, 1.5, '0', 'abc', true, {}, []]) {
      const p = mainPayload();
      const e = p.entity as Record<string, unknown>;
      if (bad === undefined) delete e.ReportID;
      else e.ReportID = bad;
      expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).not.toBeNull();
    }
  });

  it('entity thiếu/lệch dạng và khóa trùng khác hoa/thường xung đột bị chặn', () => {
    expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', {})).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_SubmitFormMain', { entity: 'x' }),
    ).not.toBeNull();
    const p = mainPayload();
    (p.entity as Record<string, unknown>).reportname = 'Tên khác';
    expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).not.toBeNull();
  });

  it('audit/identity/entity-only client khai bị cắt khỏi entity (allowlist VO)', () => {
    const p = mainPayload();
    Object.assign(p.entity as Record<string, unknown>, {
      CreatorCode: 'gia-mao',
      LastModifierCode: 'gia-mao',
      CreateTime: '2000-01-01',
      LastModifyTime: '2000-01-01',
      OrganizeId: 'org-khac',
      zt: '0',
      ReportStatus: 1,
      Content: '<xml/>',
      ParentId: 0,
      mc: 'x',
      ly: '1',
    });
    expect(validateReportManagementWrite('ReportManagement_SubmitFormMain', p)).toBeNull();
    expect(Object.keys(p.entity as Record<string, unknown>).sort()).toEqual(
      ['HospitalCode', 'ReportID', 'ReportName', 'ReportType', 'SystemCode', 'SystemName', 'px'].sort(),
    );
  });
});

describe('dot2566 ReportManagement SubmitForm thêm/sửa fail-closed', () => {
  it('thêm mới đúng form gốc qua; sửa Type=update qua kể cả ReportCode/SystemCode rỗng nạp lại', () => {
    expect(validateReportManagementWrite('ReportManagement_SubmitForm', detailAddPayload())).toBeNull();
    const upd = detailAddPayload();
    upd.Type = 'update';
    (upd.entity as Record<string, unknown>).ReportCode = '';
    (upd.entity as Record<string, unknown>).SystemCode = '';
    expect(validateReportManagementWrite('ReportManagement_SubmitForm', upd)).toBeNull();
  });

  it('Type lạ bị chặn thay vì rơi nhánh Insert tạo trùng; Type lệch dạng/xung đột bị chặn', () => {
    for (const bad of ['Update', 'delete', 'add', 1, true, {}, []]) {
      const p = detailAddPayload();
      p.Type = bad;
      expect(validateReportManagementWrite('ReportManagement_SubmitForm', p)).not.toBeNull();
    }
    const conflict = detailAddPayload();
    conflict.Type = 'update';
    conflict.type = 'x';
    expect(validateReportManagementWrite('ReportManagement_SubmitForm', conflict)).not.toBeNull();
    const empty = detailAddPayload();
    empty.Type = '  ';
    expect(validateReportManagementWrite('ReportManagement_SubmitForm', empty)).toBeNull();
    expect(empty.Type).toBeUndefined();
  });

  it('thêm mới thiếu ReportCode/SystemCode/HospitalCode/ReportName/ReportID bị chặn (mồ côi)', () => {
    for (const field of ['ReportCode', 'SystemCode', 'HospitalCode', 'ReportName', 'ReportID']) {
      const p = detailAddPayload();
      delete (p.entity as Record<string, unknown>)[field];
      expect(validateReportManagementWrite('ReportManagement_SubmitForm', p), field).not.toBeNull();
    }
  });

  it('sửa thiếu ReportID/HospitalCode/ReportName bị chặn (ghi đè null/NRE gốc)', () => {
    for (const field of ['ReportID', 'HospitalCode', 'ReportName']) {
      const p = detailAddPayload();
      p.Type = 'update';
      (p.entity as Record<string, unknown>)[field] = field === 'ReportID' ? 0 : '  ';
      expect(validateReportManagementWrite('ReportManagement_SubmitForm', p), field).not.toBeNull();
    }
  });

  it('audit/identity client khai trong entity chi tiết bị cắt', () => {
    const p = detailAddPayload();
    Object.assign(p.entity as Record<string, unknown>, {
      creatorcode: 'gia-mao',
      LastModifyTime: '2000-01-01',
      TemplateID: 999,
      zt: 0,
    });
    expect(validateReportManagementWrite('ReportManagement_SubmitForm', p)).toBeNull();
    expect(Object.keys(p.entity as Record<string, unknown>).sort()).toEqual(
      ['HospitalCode', 'ReportCode', 'ReportID', 'ReportName', 'SystemCode'].sort(),
    );
  });
});

describe('dot2566 ReportManagement bật/tắt + xóa fail-closed', () => {
  it('ReportStopOrON chỉ nhận ReportId nguyên dương + ReportStatus 0/1', () => {
    const ok: Record<string, unknown> = { ReportId: '56', ReportStatus: '1' };
    expect(validateReportManagementWrite('ReportManagement_ReportStopOrON', ok)).toBeNull();
    expect(ok).toEqual({ ReportId: '56', ReportStatus: '1' });
    for (const bad of [
      {},
      { ReportId: '56' },
      { ReportStatus: '1' },
      { ReportId: '0', ReportStatus: '1' },
      { ReportId: '-1', ReportStatus: '1' },
      { ReportId: 'abc', ReportStatus: '1' },
      { ReportId: ['56'], ReportStatus: '1' },
      { ReportId: '56', ReportStatus: '9' },
      { ReportId: '56', ReportStatus: 'true' },
      { ReportId: '56', ReportStatus: '' },
      { ReportId: '56', reportid: '57', ReportStatus: '1' },
    ]) {
      expect(
        validateReportManagementWrite('ReportManagement_ReportStopOrON', { ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('ReportDel/ReportDelMain thiếu/lệch ReportId bị chặn thay vì int.Parse/NRE', () => {
    for (const action of ['ReportManagement_ReportDel', 'ReportManagement_ReportDelMain']) {
      expect(validateReportManagementWrite(action, { ReportId: 78 })).toBeNull();
      for (const bad of [{}, { ReportId: '' }, { ReportId: 0 }, { ReportId: 'x' }, { ReportId: {} }]) {
        expect(validateReportManagementWrite(action, { ...bad })).not.toBeNull();
      }
    }
  });

  it('action ngoài họ trả null (không chặn nhầm action khác)', () => {
    expect(validateReportManagementWrite('Duty_SubmitForm', {})).toBeNull();
  });
});

describe('dot2566 wiring + docs khóa', () => {
  it('base-bff dispatch nêu tên đủ 5 action ghi ReportManagement qua validator', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain('validateReportManagementWrite');
    for (const action of [
      'ReportManagement_SubmitForm',
      'ReportManagement_SubmitFormMain',
      'ReportManagement_ReportStopOrON',
      'ReportManagement_ReportDel',
      'ReportManagement_ReportDelMain',
    ]) {
      expect(bff, action).toContain(`'${action}'`);
    }
  });

  it('docs validation-audit-matrix ghi họ ReportManagement + residual', () => {
    const docs = readFileSync(join(appRoot, 'docs/validation-audit-matrix.md'), 'utf8');
    expect(docs).toContain('dot-2566');
    expect(docs).toContain('ReportManagement');
  });
});
