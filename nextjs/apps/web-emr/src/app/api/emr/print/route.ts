import { z } from 'zod';
import { getInpatInfo, getPrintCqyz, getPrintHljl, getPrintLsyz } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrReqStr, emrStr } from '@/lib/emr-bff';

/**
 * /api/emr/print — print-data YzPreView gốc qua EMR.API (dot-162):
 * GET action=cqyz|lsyz (zyh,isSign) | inpat (zyh) | hljl (zyh,hljb).
 * Chỉ dữ liệu in; bản xem DCWriter vẫn HARD-BAN (không gọi DCSoft).
 */
export const GET = emrBffGet({
  cqyz: emrAction(
    z.object({ zyh: emrReqStr, isSign: emrStr }),
    (q, ctx) => getPrintCqyz(q.zyh, q.isSign, ctx),
  ),
  lsyz: emrAction(
    z.object({ zyh: emrReqStr, isSign: emrStr }),
    (q, ctx) => getPrintLsyz(q.zyh, q.isSign, ctx),
  ),
  inpat: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => getInpatInfo(q.zyh, ctx)),
  hljl: emrAction(
    z.object({ zyh: emrReqStr, hljb: emrStr }),
    (q, ctx) => getPrintHljl(q.zyh, q.hljb, ctx),
  ),
});
