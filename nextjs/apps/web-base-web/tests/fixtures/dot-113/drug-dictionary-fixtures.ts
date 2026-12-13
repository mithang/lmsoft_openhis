/**
 * Fixture dot-113 — dòng THẬT copy verbatim từ probe sống 2026-12-14
 * (`~/workspace/goals/openhis-local-runtime-and-role-screenshots/hidden_files/dot-113-probe/usage.json`
 * + `formulations.json`, BaseAPI 7001 AllowAnonymous, không token).
 * GetMediUsageList: 43 dòng (yplx "1" = thuốc tây 30 dòng, "2" = thuốc đông y 13 dòng; zt "1" cả 43).
 * GetDrugFormulationUsageList: 36 dòng, CHỈ 3 field (jxCode/yfCode/zt) — không có jxmc.
 */
export const DRUG_USAGE_SAMPLES = [
  {
    yfId: '10',
    yfCode: '00001',
    yfmc: 'Sac truoc',
    py: 'XJ',
    px: 1,
    yplx: '2',
    createTime: '2019-04-18T20:40:16.623',
    creatorCode: 'root',
    lastModifyTime: '2023-08-25T16:18:23.397',
    lastModifierCode: 'root',
    zt: '1',
  },
  {
    yfId: '17',
    yfCode: '5',
    yfmc: 'Dung thuoc hit',
    py: 'XRYY ',
    px: 8,
    yplx: '1',
    createTime: '2019-04-23T18:01:43.353',
    creatorCode: 'root',
    lastModifyTime: null,
    lastModifierCode: null,
    zt: '1',
  },
];

export const DRUG_FORMULATION_SAMPLES = [
  {
    jxCode: '1',
    yfCode: '5,402,601,609,1,610,608,2,401,607,404,3,605,602,9,403,4,6,604,10,11,405,008,46,611,612,613',
    zt: '1',
  },
  {
    jxCode: '33',
    yfCode: '00001,00002,00003,00004,00005,00006,00007,603,604,00000011,620,700,701',
    zt: '1',
  },
];
