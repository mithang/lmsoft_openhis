import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1462 (BaseHosp nhan-vien, xếp chồng dot-1456): residual dot-1405 —
// mbqx/asLoginUser/dutyList/dzqmUpload + blur zjh. Đối chiếu 3 chiều:
// (1) Gốc HOSP Staff/Form.cshtml: mbqx DropDownList EnumTcfw.Person
//     'Quyền mẫu' + option rỗng; asLoginUser checkbox checked 'Làm người
//     dùng đăng nhập', ẩn #divCreateAsLoginUser khi sửa; dutyList tree
//     bước 2 (Duty/GetDutyList {staffId}), submit dutyList=csv checked;
//     dzqmUpload file jpg/png <=10kb, upload riêng Staff/FileUpLoad sau
//     SubmitForm; blur zjh (zjlx='1', 15/18 ký tự) suy Birthday/Gender.
// (2) Backend BaseController.UserStaff: Staff_SubmitForm Ent<SysStaffEntity>
//     (mbqx string trong entity, EnumTcfw Person=1/Dept=2/Ward=3/Hosp=4,
//     ToDescSelectList Value=(int)enum/Text=Description) +
//     PBool(r,false,'asLoginUser') và PListOrClear(r,'dutyList') đọc
//     param phẳng Extra cấp cao nhất — lồng trong entity là bị bỏ (field
//     giả). Duty_GetDutyList trả Node{id,text,checkstate}; vắng dutyList
//     = giữ gán cũ, có mặt rỗng = xóa hết. Staff_FileUpLoad Blocked +
//     BFF không allowlist -> dzqmUpload giữ chặn, không field giả.
// (3) Blur: chỉ nhánh 18 ký tự đúng ngữ nghĩa substr(6,8)=yyyyMMdd +
//     ký tự 17 lẻ/chẵn; CCCD 12/CMND 9 gốc không suy; nhánh 15 gốc lỗi
//     (năm ~90xx, Gender luôn true) không replicate.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import {
  dutyListSubmitValue,
  dutySelectionFromRows,
  formFields,
  staffIdentityDerive,
  tableFields,
  type BaseField,
} from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const src = readFileSync(join(appDir, 'app/to-chuc/nhan-vien/page.tsx'), 'utf8');
const crudSrc = readFileSync(join(appDir, 'components/BaseCrudClient.tsx'), 'utf8');
const actionsSrc = readFileSync(join(appDir, 'lib/base-actions.ts'), 'utf8');

describe('dot-1462 mbqx/asLoginUser đúng key/kiểu backend', () => {
  it('mbqx: select entity EnumTcfw 1-4 + rỗng, hideInTable, không required', () => {
    expect(src).toContain(
      "{ name: 'mbqx', label: 'Quyền mẫu', type: 'select', hideInTable: true, options: [" +
        "{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Cá nhân' }, " +
        "{ value: '2', label: 'Khoa' }, { value: '3', label: 'Khu bệnh' }, " +
        "{ value: '4', label: 'Toàn viện' }] }",
    );
    expect(src.match(/name: 'mbqx'/g)).toHaveLength(1);
  });

  it('asLoginUser: checkbox checked gốc, createOnly, gửi top-level không lồng entity', () => {
    expect(src).toContain(
      "{ name: 'asLoginUser', label: 'Làm người dùng đăng nhập', type: 'checkbox', " +
        "createOnly: true, submitTopLevel: true, hideInTable: true, defaultValue: '1' }",
    );
    // Submit: submitTopLevel vào topLevel spread cấp cao nhất, không entity;
    // createOnly bị skip khi sửa và ẩn hẳn (không ô ****** cho checkbox).
    expect(crudSrc).toContain('topLevel[f.name] = value;');
    expect(crudSrc).toContain('...topLevel,');
    expect(crudSrc).toContain('if (f.createOnly && editingId) continue;');
    expect(crudSrc).toContain(
      ".filter((f) => !(f.createOnly && editingId && f.type !== 'password'))",
    );
    // Checkbox '0' vẫn gửi (PBool đọc false), không bị bỏ như chuỗi rỗng.
    expect(crudSrc).toContain("e.target.checked ? '1' : '0'");
  });

  it('mbqx/asLoginUser vào form, không lộ cột bảng (grid gốc không có)', () => {
    const fields: BaseField[] = [
      { name: 'mbqx', label: 'Quyền mẫu', type: 'select', hideInTable: true },
      {
        name: 'asLoginUser',
        label: 'Làm người dùng đăng nhập',
        type: 'checkbox',
        createOnly: true,
        submitTopLevel: true,
        hideInTable: true,
        defaultValue: '1',
      },
    ];
    expect(formFields(fields).map((f) => f.name)).toEqual(['mbqx', 'asLoginUser']);
    expect(tableFields(fields)).toEqual([]);
  });
});

describe('dot-1462 dutyList bước 2, không xóa gán khi lỗi tải', () => {
  it('config staffDutyList + nạp Duty_GetDutyList theo staffId, gửi csv top-level', () => {
    expect(src).toContain('staffDutyList: true');
    expect(actionsSrc).toContain("'Duty_GetDutyList': 'rows'");
    expect(crudSrc).toContain("bffGet('Duty_GetDutyList', staffId ? { staffId } : {})");
    expect(crudSrc).toContain('...(dutyList !== undefined ? { dutyList } : {})');
    expect(crudSrc).toContain('Vị trí liên quan');
    // dutyList không khai thành field entity (backend đọc Extra).
    expect(src).not.toContain("name: 'dutyList'");
  });

  it('dutySelectionFromRows: checkstate>0 là đang gán, bỏ row thiếu id/text', () => {
    expect(
      dutySelectionFromRows([
        { id: 'D1', text: 'Bác sĩ', value: 'BS', checkstate: 1 },
        { id: 'D2', text: 'Điều dưỡng', value: 'DD', checkstate: 0 },
        { id: '', text: 'rỗng', checkstate: 1 },
        { id: 'D3' },
        null,
        'junk',
      ]),
    ).toEqual({
      options: [
        { id: 'D1', text: 'Bác sĩ' },
        { id: 'D2', text: 'Điều dưỡng' },
      ],
      selected: ['D1'],
    });
    expect(dutySelectionFromRows(null)).toEqual({ options: [], selected: [] });
  });

  it('dutyListSubmitValue: chưa tải/lỗi -> vắng mặt (giữ cũ); đã tải rỗng -> xóa hết', () => {
    expect(dutyListSubmitValue(false, ['D1'])).toBeUndefined();
    expect(dutyListSubmitValue(false, [])).toBeUndefined();
    expect(dutyListSubmitValue(true, [])).toBe('');
    expect(dutyListSubmitValue(true, ['D1', 'D2'])).toBe('D1,D2');
  });
});

describe('dot-1462 dzqmUpload giữ chặn trung thực', () => {
  it('không field upload giả; note nêu chặn; BFF không allowlist Staff_FileUpLoad', () => {
    expect(src).not.toContain("name: 'dzqmUpload'");
    expect(src).toContain('tải ảnh/chữ ký (dzqmUpload) không mở'); // dot-2559: note thuong hoa dau cau doi
    expect(actionsSrc).not.toContain("'Staff_FileUpLoad':");
  });
});

describe('dot-1462 blur zjh suy Birthday/Gender như gốc (18 ký tự)', () => {
  it('zjh khai identityBlur và input gắn onBlur qua helper', () => {
    expect(src).toContain(
      "{ name: 'zjh', label: 'Số giấy tờ', hideInTable: true, identityBlur: true }",
    );
    expect(crudSrc).toContain('staffIdentityDerive(form.zjlx ?? \'\', e.target.value)');
  });

  it('18 ký tự: Birthday ký tự 7-14, Gender ký tự 17 lẻ Nam/chẵn Nữ', () => {
    // 110101 19900102 12 3 4: sinh 1990-01-02, ký tự 17='3' lẻ -> Nam.
    expect(staffIdentityDerive('1', '110101199001021234')).toEqual({
      Birthday: '1990-01-02',
      Gender: 'true',
    });
    expect(staffIdentityDerive('1', '110101199001021224')).toEqual({
      Birthday: '1990-01-02',
      Gender: 'false',
    });
  });

  it('không suy: CCCD 12/CMND 9/15 ký tự, zjlx khác 1, ngày không tồn tại', () => {
    expect(staffIdentityDerive('1', '001090001234')).toBeNull(); // CCCD 12
    expect(staffIdentityDerive('1', '123456789')).toBeNull(); // CMND 9
    expect(staffIdentityDerive('1', '110101900102123')).toBeNull(); // 15, gốc lỗi
    expect(staffIdentityDerive('', '110101199001021234')).toBeNull();
    expect(staffIdentityDerive('2', '110101199001021234')).toBeNull();
    expect(staffIdentityDerive('1', '110101199002301234')).toBeNull(); // 30/02
    expect(staffIdentityDerive('1', '11010119900102123X')).toEqual({
      Birthday: '1990-01-02',
      Gender: 'true',
    });
    expect(staffIdentityDerive('1', '11010119900102X234')).toBeNull();
  });
});
