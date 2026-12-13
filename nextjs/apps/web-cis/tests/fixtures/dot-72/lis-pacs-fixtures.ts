/**
 * Fixture dot-72 #89 — VÀI DÒNG THẬT copy từ probe WebAPI.Manage 8016
 * (/tmp/dot72-probe/ep*.json, probe 2026-12-12). Test KHÔNG đọc /tmp, KHÔNG gọi mạng;
 * dữ liệu ở đây là bản sao tĩnh để khóa schema/lọc/phân trang.
 * Tên chẩn đoán/phẫu thuật tiếng Trung giữ nguyên như API trả, không dịch.
 */
export const HIS_DEPT_ROWS = [
  {
    "KSDM": "KS04",
    "KSMC": "Khoa Phu san",
    "KSLX": "",
    "KSDM_HIS": "KS04",
    "YLJGDM": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "KSZYLB": "",
    "KSLXDH": ""
  },
  {
    "KSDM": "KS18",
    "KSMC": "Phong Xet nghiem",
    "KSLX": "",
    "KSDM_HIS": "KS18",
    "YLJGDM": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "KSZYLB": "",
    "KSLXDH": ""
  }
] as const;

export const HIS_DOCTOR_ROWS = [
  {
    "RYDM": "000000",
    "RYXM": "Quan tri vien",
    "RYGW": "Bac si kham suc khoe",
    "RYDM_HIS": "000000",
    "RYLXDH": null,
    "RYKSJS": "zzys",
    "RYZC": "Bac si kham suc khoe"
  },
  {
    "RYDM": "000000",
    "RYXM": "Quan tri vien",
    "RYGW": "Nhan vien thu phi",
    "RYDM_HIS": "000000",
    "RYLXDH": null,
    "RYKSJS": "zzys",
    "RYZC": "Nhan vien thu phi"
  }
] as const;

export const HIS_DIAGNOSE_ROWS = [
  {
    "ZDDM": "ZYXH20",
    "ZDMC": "血虚寒凝证",
    "ZDDM_ICD10": "ZYXH20"
  },
  {
    "ZDDM": "ZYXJ10",
    "ZDMC": "瘀阻胃络证",
    "ZDDM_ICD10": "ZYXJ10"
  },
  {
    "ZDDM": "ZYXJ20",
    "ZDMC": "血虚络损证",
    "ZDDM_ICD10": "ZYXJ20"
  },
  {
    "ZDDM": "ZYXJ30",
    "ZDMC": "血瘀络滞证",
    "ZDDM_ICD10": "ZYXJ30"
  },
  {
    "ZDDM": "ZYXJ31",
    "ZDMC": "血瘀阻络证",
    "ZDDM_ICD10": "ZYXJ31"
  },
  {
    "ZDDM": "ZYXJ40",
    "ZDMC": "瘀血阻络证",
    "ZDDM_ICD10": "ZYXJ40"
  }
] as const;

export const HIS_OPERATION_ROWS = [
  {
    "SSDM": "27.2401",
    "SSMC": "颊黏膜活组织检查",
    "SSJB": "1",
    "SSDM_HIS": "27.2401"
  },
  {
    "SSDM": "01.6 001",
    "SSMC": "颅骨病损切除术",
    "SSJB": "1",
    "SSDM_HIS": "01.6 001"
  },
  {
    "SSDM": "34.7400x011",
    "SSMC": "漏斗胸Wang手术",
    "SSJB": "1",
    "SSDM_HIS": "34.7400x011"
  },
  {
    "SSDM": "17.95120",
    "SSMC": "贴敷治疗(中)",
    "SSJB": "1",
    "SSDM_HIS": "17.95120"
  },
  {
    "SSDM": "82.9900",
    "SSMC": "手肌、腱和筋膜的其他手术",
    "SSJB": "1",
    "SSDM_HIS": "82.9900"
  },
  {
    "SSDM": "90.4300",
    "SSMC": "气管、支气管、胸膜、肺标本和其他胸部标本和痰的显微",
    "SSJB": "1",
    "SSDM_HIS": "90.4300"
  }
] as const;

export const HIS_PATIENT_INFO_ROWS = [
  {
    "YLJGDM": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "BRBH": "2410120860003",
    "BRID": "100000",
    "BRKH": "11000",
    "ZYCS": "1",
    "RYRQ": "1900-01-01 00:00:00.000",
    "BRXM": "A Binh",
    "BRXB": "1",
    "BRCSRQ": "2000-01-01 00:00:00.000",
    "BRNL": "26",
    "BRLX": "1",
    "SFLX": "0",
    "SQYS": "",
    "SQKS": "KS01",
    "SQBQ": "",
    "BRCWH": "",
    "ZDMC": null,
    "ZDDM": null,
    "BRTXDZ": "Thanh pho Thuong HaiKhu moi Pho DongKhu moi Pho Dong",
    "BRMZ": "00000001",
    "BRSFZH": "142726200001010001",
    "BRLXDH": null,
    "BRSG": "",
    "BRTZ": "",
    "ABO": "",
    "RH": "",
    "QTHM": "",
    "SSDM": "",
    "HZSSD": "",
    "CHXH": "0",
    "SXS": "",
    "RSS": "",
    "YYCS": "",
    "SCCS": ""
  },
  {
    "YLJGDM": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "BRBH": "2410150920001",
    "BRID": "100000",
    "BRKH": "11000",
    "ZYCS": "1",
    "RYRQ": "1900-01-01 00:00:00.000",
    "BRXM": "A Binh",
    "BRXB": "1",
    "BRCSRQ": "2000-01-01 00:00:00.000",
    "BRNL": "26",
    "BRLX": "1",
    "SFLX": "0",
    "SQYS": "000000",
    "SQKS": "KS01",
    "SQBQ": "",
    "BRCWH": "",
    "ZDMC": "Viem da day ruot nhiem trung",
    "ZDDM": "A09.001",
    "BRTXDZ": "Thanh pho Thuong HaiKhu moi Pho DongKhu moi Pho Dong",
    "BRMZ": "00000001",
    "BRSFZH": "142726200001010001",
    "BRLXDH": null,
    "BRSG": "",
    "BRTZ": "",
    "ABO": "",
    "RH": "",
    "QTHM": "",
    "SSDM": "",
    "HZSSD": "",
    "CHXH": "0",
    "SXS": "",
    "RSS": "",
    "YYCS": "",
    "SCCS": ""
  }
] as const;

export const HIS_USER_DEPT_ROWS = [
  {
    "RYDM": "000000",
    "KSDM": "KS01"
  },
  {
    "RYDM": "xzadmin",
    "KSDM": "KS01"
  }
] as const;

export const LIS_DEPT_ROWS = [
  {
    "areaCode": "1",
    "name": "Khoa Phu san",
    "code": "KS04",
    "source": "HIS",
    "isUse": "1",
    "mobile": null
  },
  {
    "areaCode": "1",
    "name": "Phong Xet nghiem",
    "code": "KS18",
    "source": "HIS",
    "isUse": "1",
    "mobile": null
  }
] as const;

export const LIS_DOCTOR_ROWS = [
  {
    "areaCode": "1",
    "name": "Quan tri vien",
    "code": "000000",
    "source": "HIS",
    "isUse": "1",
    "mobile": null,
    "dptCode": "KS01"
  },
  {
    "areaCode": "1",
    "name": "Nguoi dung demo Newtouch",
    "code": "xzadmin",
    "source": "HIS",
    "isUse": "1",
    "mobile": null,
    "dptCode": "KS01"
  }
] as const;

export const LIS_FEE_ITEM_ROWS = [
  {
    "areaCode": "1",
    "name": "Chuc nang than 4 chi tieu",
    "code": "089c9776-e836-4ffc-83a8-976fe75f8514",
    "source": "HIS",
    "isUse": "1",
    "money": 19.44
  },
  {
    "areaCode": "1",
    "name": "Mo mau 7 chi tieu",
    "code": "093c3bfc-8173-4cc5-8f82-09c0d937f202",
    "source": "HIS",
    "isUse": "1",
    "money": 46.22
  },
  {
    "areaCode": "1",
    "name": "Hemoglobin glycated",
    "code": "0b6c84bd-5b22-4816-833b-71b489b3e3bc",
    "source": "HIS",
    "isUse": "1",
    "money": 40.5
  }
] as const;

export const PACS_DEPT_ROWS = [
  {
    "OrganizeId": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "ks": "KS04",
    "ksmc": "Khoa Phu san",
    "yjbz": true,
    "mzzybz": 0,
    "zt": "1"
  },
  {
    "OrganizeId": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "ks": "KS01",
    "ksmc": "Khoa Noi",
    "yjbz": true,
    "mzzybz": 0,
    "zt": "1"
  },
  {
    "OrganizeId": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "ks": "KS07",
    "ksmc": "Khoa Y hoc co truyen",
    "yjbz": true,
    "mzzybz": 0,
    "zt": "1"
  }
] as const;

export const PACS_DOC_ROWS = [
  {
    "OrganizeId": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "code": "000000",
    "name": "Quan tri vien",
    "dutyCode": "Doctor",
    "dutyName": "Bac si",
    "ks": null,
    "ksmc": null
  },
  {
    "OrganizeId": "6d5752a7-234a-403e-aa1c-df8b45d3469f",
    "code": "xzadmin",
    "name": "Nguoi dung demo Newtouch",
    "dutyCode": "Doctor",
    "dutyName": "Bac si",
    "ks": null,
    "ksmc": null
  }
] as const;
