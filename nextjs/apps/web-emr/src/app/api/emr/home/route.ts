import { z } from 'zod';
import {
  getBasyReportData, getHomeDiag, getHomeOp, getHomePageList, getMainRecord,
  getPatientFeeDetail, getPatientInsuranceFee, getSettlement,
  submitHomeBasic, submitHomeDiag, submitHomeOp,
} from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrDate, emrEntity, emrEntityList, emrPage, emrReqStr, emrRows, emrStr,
} from '@/lib/emr-bff';

/**
 * /api/emr/home — trang bìa bệnh án MRHomePage/BASY qua EMR.API, dot-145.
 * GET action=list|main|diag|op|settlement|fee|insurance-fee|basy-report;
 * POST action=submit-basic|submit-diag|submit-op (backend mang logic cổng
 * quyết toán như web gốc). basy-report trả dữ liệu để Next tự render bản in
 * (SSRS ngoài không có — contract).
 */
export const GET = emrBffGet({
  list: emrAction(
    z.object({
      cyksrq: emrDate, cyjsrq: emrDate, bazt: emrStr, keyword: emrStr, cyts: emrStr,
      page: emrPage, rows: emrRows,
    }),
    (q, ctx) => getHomePageList(q, ctx),
  ),
  main: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => getMainRecord(q.zyh, ctx)),
  diag: emrAction(
    z.object({ bah: emrStr, zyh: emrReqStr }),
    (q, ctx) => getHomeDiag(q.bah, q.zyh, ctx),
  ),
  op: emrAction(
    z.object({ bah: emrStr, zyh: emrReqStr }),
    (q, ctx) => getHomeOp(q.bah, q.zyh, ctx),
  ),
  settlement: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => getSettlement(q.zyh, ctx)),
  fee: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => getPatientFeeDetail(q.zyh, ctx)),
  'insurance-fee': emrAction(
    z.object({ zyh: emrReqStr }),
    (q, ctx) => getPatientInsuranceFee(q.zyh, ctx),
  ),
  'basy-report': emrAction(
    z.object({ zyh: emrReqStr }),
    (q, ctx) => getBasyReportData(q.zyh, ctx),
  ),
});

export const POST = emrBffPost({
  'submit-basic': emrAction(
    z.object({ vo: emrEntity, reldto: emrEntity.nullable().optional().default(null), blmbId: emrStr }),
    (q, ctx) => submitHomeBasic(q.vo, q.reldto, q.blmbId, ctx),
  ),
  // dot-1407: backend chặn list rỗng cả diag/op; submit-diag cần zyh
  // kèm theo (cổng quyết toán + đồng bộ DiagnosticSave như gốc).
  'submit-diag': emrAction(
    z.object({ list: emrEntityList.min(1), zyh: emrReqStr }),
    (q, ctx) => submitHomeDiag(q.list, q.zyh, ctx),
  ),
  'submit-op': emrAction(
    z.object({ list: emrEntityList.min(1) }),
    (q, ctx) => submitHomeOp(q.list, ctx),
  ),
});
