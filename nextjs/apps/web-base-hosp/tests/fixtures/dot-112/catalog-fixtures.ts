/**
 * Fixture dot-112 — dòng THẬT copy verbatim từ probe sống 2026-12-13
 * (`~/workspace/goals/openhis-local-runtime-and-role-screenshots/hidden_files/dot-112-probe/112-sample-rows.json`,
 * app-token His.NextJS → HIS.BaseAPI).
 * Dòng thứ 2 mỗi loại lấy từ probe dot-55 (cùng dữ liệu demo, đã verify).
 */
export const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
export const DEMO_TOP_ORG = 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8';
export const OTHER_ORG = '77b15b1e-d867-4317-b65b-7c534920d4ff';

export const DEPART_SAMPLES = [
  {
    id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
    organizeId: DEMO_ORG,
    topOrganizeId: DEMO_TOP_ORG,
    parentId: null,
    name: 'Khoa Phu san',
    code: 'KS04',
    py: 'FK',
    mzzybz: 0,
    yjbz: true,
    creatorCode: '000000',
    createTime: '2024-03-28T15:11:22.477',
    lastModifyTime: '2024-08-19T16:07:25.82',
    lastModifierCode: '000000',
    px: null,
    zt: '1',
    zxks: '1',
    ybksbm: 'A05.01',
    iscz: null,
    ybksbm2: null,
    zlks: '1',
  },
  {
    id: '09c8bf31-3bdf-4a4e-9d74-d31b9e6a2c3d',
    organizeId: DEMO_ORG,
    topOrganizeId: DEMO_TOP_ORG,
    parentId: null,
    name: 'Phong Xet nghiem',
    code: 'KS18',
    py: 'HYS',
    mzzybz: 0,
    yjbz: false,
    creatorCode: '000000',
    createTime: '2024-03-28T15:19:45.217',
    lastModifyTime: null,
    lastModifierCode: null,
    px: null,
    zt: '1',
    zxks: '0',
    ybksbm: 'KS18',
    iscz: null,
    ybksbm2: null,
    zlks: '0',
  },
];

/** Dòng khoa org khác — verbatim từ probe112-samples (BFF phải lọc bỏ). */
export const DEPART_OTHER_ORG = {
  id: '92b6017f-ceff-492c-831b-700cbee9fdf9',
  organizeId: OTHER_ORG,
  topOrganizeId: DEMO_TOP_ORG,
  parentId: null,
  name: 'Nha thuoc chi nhanh Minyang',
  code: '0001',
  py: 'MYFYYF',
  mzzybz: 0,
  yjbz: false,
  creatorCode: '000000',
  createTime: '2024-03-28T14:05:07.18',
  lastModifyTime: null,
  lastModifierCode: null,
  px: null,
  zt: '1',
  zxks: '0',
  ybksbm: null,
  iscz: null,
  ybksbm2: null,
  zlks: '0',
};

export const NATION_SAMPLES = [
  { mzId: 0, mzCode: '000000011', mzmc: 'Bo Y', py: 'BYZ', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
  { mzId: 0, mzCode: '000000012', mzmc: 'Dao', py: 'YZ', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
];

export const NATIONALITY_SAMPLES = [
  { gjId: 1, gjCode: 'cn', gjmc: 'Trung Quoc', py: 'zg', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
  { gjId: 2, gjCode: 'Ann2235', gjmc: 'My', py: 'MG', zt: null, createTime: '0001-01-01T00:00:00', creatorCode: null, lastModifyTime: null, lastModifierCode: null },
];

export const STAFF_DUTY_SAMPLES = [
  { staffId: '09da1944-9ed8-42ce-9e98-b3a3e56ab20b', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: DEMO_ORG, dutyCode: 'gatjys', dutyName: 'Bac si kham suc khoe', zt: '1', kflb: null },
  { staffId: '09da1944-9ed8-42ce-9e98-b3a3e56ab20b', staffName: 'Quan tri vien', staffPY: 'GLY', staffGh: '000000', organizeId: DEMO_ORG, dutyCode: 'tollman', dutyName: 'Nhan vien thu phi', zt: '1', kflb: null },
];
