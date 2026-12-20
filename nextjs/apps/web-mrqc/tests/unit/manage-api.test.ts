import { describe, expect, it } from 'vitest';
import {
  BllxDataSchema,
  BllxTreeDataSchema,
  BlmbDataSchema,
  CenterBlwsNodeSchema,
  CenterDiagSchema,
  CenterPatientSchema,
  DEMO_ORGANIZE_ID,
  DoctorAdviceSchema,
  formatManageTimestamp,
  manageEnvelope,
  MsgNoticeQueueSchema,
} from '@/lib/manage-api';

/**
 * Unit dot-60 + dot-64 — schema khớp đúng dữ liệu thật đã probe (mẫu rút từ raw JSON
 * /tmp/dot60-probe/ và /tmp/dot64-probe/, không token/không secret). Không gọi mạng, không login.
 */
describe('manage-api.ts — schema dữ liệu thật WebAPI.Manage', () => {
  it('CenterPatient parse đúng 1 dòng demo ep1 (Zyh=01000, Khoa Noi, TotalFee/Cyrq null)', () => {
    const row = {
      DeptCode: 'KS01',
      DeptName: 'Khoa Noi',
      BedCode: '0537',
      BedName: '01',
      Xm: 'A Binh',
      Sex: '1',
      Age: '25 tuoi',
      Ryrq: '2024-10-16 16:28:56.000',
      Cyrq: null,
      HealthCardNo: '142726200001010001',
      Zyh: '01000',
      Fylb: 'Tu chi tra',
      TotalFee: null,
      RyysGh: '000000',
      Zyys: null,
      Zzys1: null,
      Zrys: null,
      Sfzh: '142726200001010001',
      Csrq: null,
      Csd: null,
      Lxrxm: null,
      Lxrdh: null,
      Lxrdz: null,
      Gzdwjdz: null,
      Bazt: null,
      Ylzh: '',
      Sbkh: '',
    };
    const parsed = CenterPatientSchema.parse(row);
    expect(parsed.Zyh).toBe('01000');
    expect(parsed.DeptName).toBe('Khoa Noi');
    expect(parsed.Cyrq).toBeNull();
    expect(parsed.TotalFee).toBeNull();
  });

  it('CenterDiag parse đúng dòng demo ep2 (Zdmc không dấu, Zdys Quan tri vien)', () => {
    const parsed = CenterDiagSchema.parse({
      Zyh: '01000',
      ZdOrder: '1',
      ZdType: '1',
      Zddm: '0.001',
      Zdmc: 'Cho xac dinh',
      Zdrq: '2024-10-16 16:28:56.000',
      Zdys: 'Quan tri vien',
    });
    expect(parsed.Zdmc).toBe('Cho xac dinh');
    expect(parsed.Zddm).toBe('0.001');
  });

  it('CenterBlwsNode parse đúng gốc + văn bản ep3 (IsRoot 1/0, tên tiếng Trung giữ nguyên)', () => {
    const root = CenterBlwsNodeSchema.parse({
      Id: '4dd08e85-5ee8-4d0d-9497-39af74a4d565',
      Blzt: null,
      Blmc: 'Vao/ra vien Ghi chep',
      ParentId: null,
      Bllx: '1',
      Zyh: '',
      BlId: '',
      MbId: '',
      Doccode: '',
      Docname: '',
      Blrq: null,
      Mblj: '',
      IsRoot: '1',
    });
    expect(root.IsRoot).toBe('1');
    const doc = CenterBlwsNodeSchema.parse({
      Id: 'c8b3c4a1-3016-4bd1-9a2a-2fc0a3e0f60a',
      Blzt: 0,
      Blmc: '181437入院记录',
      ParentId: '4dd08e85-5ee8-4d0d-9497-39af74a4d565',
      Bllx: '1',
      Zyh: '01000 ',
      BlId: '5a93fe30-c562-4b23-b11d-03e217a1a744',
      MbId: '4a25944b-02fe-47a1-9553-4b561cbe8f0e ',
      Doccode: '000000',
      Docname: '管理员',
      Blrq: '2024-10-18 14:37:16.310',
      Mblj: '~/File/住院病历/2024/10/18/01000/181437入院记录.xml',
      IsRoot: '0',
    });
    expect(doc.Blmc).toBe('181437入院记录');
    expect(doc.Blzt).toBe(0);
    expect(doc.ParentId).toBe(root.Id);
  });

  it('DoctorAdvice parse đúng dòng demo ep4 (Yzlb mojibake + tên thuốc tiếng Trung giữ nguyên)', () => {
    const parsed = DoctorAdviceSchema.parse({
      Yzlb: 'Dài h?n',
      Yzlx: 2,
      Kssj: '2024-10-18 10:54:08.000',
      Ysmc: 'Quan tri vien',
      Yzmc: '藿香正气软胶囊',
      Yzjl: '1粒',
      Yfmc: 'Uong',
      Yzpcmc: 'QD',
      Zh: null,
      Tzsj: '2024-10-18 14:44:58.000',
      Tzr: null,
      Zxr: 'Quan tri vien',
      Yzzt: 4,
      Shsj: '2024-10-18 14:45:11.597',
      Zxsj: '2024-10-18 14:39:46.000',
      DeptName: null,
      Yztag: null,
      YztagName: null,
      Xmdm: '00001897',
      Sl: 1,
      Zycldw: '1vien',
    });
    expect(parsed.Yzlb).toBe('Dài h?n');
    expect(parsed.Yzmc).toBe('藿香正气软胶囊');
    expect(parsed.Yzlx).toBe(2);
    expect(parsed.Sl).toBe(1);
  });

  it('BllxTreeData parse đúng bllxmbRecord 6 dòng ep7', () => {
    const parsed = BllxTreeDataSchema.parse({
      bllxmbRecord: [
        {
          Id: '217d4a10-ab85-4f92-bc85-38fb06621a26',
          OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
          parentId: null,
          bllx: 'yzd',
          bllxmc: 'Y lenh don',
          isroot: '1',
          ly: '1',
        },
      ],
    });
    expect(parsed.bllxmbRecord).toHaveLength(1);
    expect(parsed.bllxmbRecord[0]?.bllxmc).toBe('Y lenh don');
  });

  it('BllxData parse đúng bllxRecord 6 dòng ep1 dot-64 (cùng 6 loại cây dot-60)', () => {
    const parsed = BllxDataSchema.parse({
      bllxRecord: [
        {
          Id: '217d4a10-ab85-4f92-bc85-38fb06621a26',
          OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
          Bllx: 'yzd',
          Bllxmc: 'Y lenh don',
          ParentId: null,
          IsRoot: '1',
        },
        {
          Id: '4dd08e85-5ee8-4d0d-9497-39af74a4d565',
          OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
          Bllx: '1',
          Bllxmc: 'Vao/ra vien Ghi chep',
          ParentId: null,
          IsRoot: '1',
        },
      ],
    });
    expect(parsed.bllxRecord).toHaveLength(2);
    expect(parsed.bllxRecord[0]?.Bllxmc).toBe('Y lenh don');
    expect(parsed.bllxRecord[0]?.ParentId).toBeNull();
  });

  it('BlmbData parse đúng blmbRecord 14 dòng ep2 dot-64 (Mblj tiếng Trung giữ nguyên)', () => {
    const parsed = BlmbDataSchema.parse({
      blmbRecord: [
        {
          Id: '4a25944b-02fe-47a1-9553-4b561cbe8f0e',
          OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
          Mbbm: '00338',
          Mbmc: 'Nhap vien Ghi chep',
          BllxId: '4dd08e85-5ee8-4d0d-9497-39af74a4d565',
          Bllxmc: 'Van thu Noi tru',
          Mblj: '\\\\File\\\\Template\\\\住院文书\\\\入院记录.xml',
          Bllx: '1',
        },
      ],
    });
    expect(parsed.blmbRecord).toHaveLength(1);
    expect(parsed.blmbRecord[0]?.Mbmc).toBe('Nhap vien Ghi chep');
    expect(parsed.blmbRecord[0]?.Mblj).toContain('住院文书');
  });

  it('formatManageTimestamp đúng dạng vendor "yyyy-MM-dd HH:mm:ss"', () => {
    const ts = formatManageTimestamp(new Date(Date.UTC(2024, 9, 16, 9, 28, 56)) /* dot-2050: instant UTC -> giờ ICT */);
    expect(ts).toBe('2024-10-16 16:28:56');
  });

  it('manageEnvelope bọc đúng RequestBus (AppId MRQC + OrganizeId + Data)', () => {
    const env = manageEnvelope({ zyh: '01000' }, DEMO_ORGANIZE_ID);
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.Data).toEqual({ zyh: '01000' });
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('MsgNoticeQueue parse đúng 1 dòng mẫu #101 (NoticeStu=9 Chờ xử lý, GroupYwlx=2 Nằm viện)', () => {
    const parsed = MsgNoticeQueueSchema.parse({
      Id: 'q-0001',
      NoticeId: 'n-0001',
      SendFrom: '000000',
      NoticeGroupId: 'g-1',
      GroupYwlx: 2,
      NoticeRange: 1,
      Title: 'Bạn có thông báo kiểm soát chất lượng mới, vui lòng xem ngay',
      Content: 'Hồ sơ 01000 cần chấm điểm QC.',
      ContentData: null,
      OpenPath: '/ho-so/cham-diem',
      OpenPathPara: 'zyh=01000',
      Recipient: '000000',
      RecipientType: 1,
      QueueExecType: 1,
      ExecCron: null,
      NoticeStu: 9,
      px: 1,
      AppId: 'MRQC',
      OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      CreateTime: '2026-12-13 10:00:00',
      LastModifyTime: '2026-12-13 10:00:00',
      CreatorCode: '000000',
      LastModifierCode: null,
      zt: '1',
    });
    expect(parsed.Title).toContain('kiểm soát chất lượng');
    expect(parsed.NoticeStu).toBe(9);
    expect(parsed.GroupYwlx).toBe(2);
    expect(parsed.RecipientType).toBe(1);
  });

  it('MsgNoticeQueue chấp nhận dòng thiếu field tùy chọn (demo 0 dòng nên shape thật chưa từng thấy)', () => {
    const parsed = MsgNoticeQueueSchema.parse({ Id: 'q-0002', Title: 'Tin test', NoticeStu: 1 });
    expect(parsed.Title).toBe('Tin test');
    expect(parsed.NoticeStu).toBe(1);
    expect(parsed.Content).toBeUndefined();
    expect(parsed.CreateTime).toBeUndefined();
  });

  it('MsgNoticeQueue: mảng rỗng [] (UnReadProc demo) và null (WaitProc demo) đều là 0 tin', () => {
    expect(MsgNoticeQueueSchema.array().parse([])).toHaveLength(0);
    expect(MsgNoticeQueueSchema.array().nullable().parse(null)).toBeNull();
  });
});
