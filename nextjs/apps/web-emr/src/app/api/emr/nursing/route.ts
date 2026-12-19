import { z } from 'zod';
import {
  deleteHljl, deleteNursing, getHljlData, getNursingForm, getNursingGrid, getNursingPatTree,
  getSrlScl, saveSrlScl, submitHljl, submitNursing,
} from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrDate, emrEntity, emrHljlEntity, emrPage, emrReqStr, emrRows, emrStr,
} from '@/lib/emr-bff';

/**
 * /api/emr/nursing — hồ sơ điều dưỡng (NursingRecord gốc) qua EMR.API, dot-145.
 * hllx grid gốc: "1"=theo dõi (WZ), "2"=sau mổ (SS), còn lại phiếu chung (YB)
 * — đúng GetGridJson của NursingRecordController .NET.
 * GET action=pat-tree|grid|form|srlscl|hljl; POST action=submit|delete|save-srlscl|submit-hljl|delete-hljl.
 */
export const GET = emrBffGet({
  'pat-tree': emrAction(
    z.object({ zyzt: emrStr, keyword: emrStr }),
    (q, ctx) => getNursingPatTree(q.zyzt, q.keyword, ctx),
  ),
  grid: emrAction(
    z.object({
      hllx: emrStr, kssj: emrDate, jsrq: emrDate, zyh: emrStr, wardCode: emrStr,
      isShowDelete: emrStr, page: emrPage, rows: emrRows,
    }),
    (q, ctx) => getNursingGrid(q, ctx),
  ),
  form: emrAction(
    z.object({ hllx: emrStr, keyValue: emrReqStr }),
    (q, ctx) => getNursingForm(q.hllx, q.keyValue, ctx),
  ),
  srlscl: emrAction(
    z.object({ zyh: emrReqStr, rq: emrDate, sj: emrStr, bllx: emrStr }),
    (q, ctx) => getSrlScl(q.zyh, q.rq ?? '', q.sj, q.bllx, ctx),
  ),
  hljl: emrAction(
    z.object({ zyh: emrStr, blId: emrStr, kssj: emrDate, jssj: emrDate, page: emrPage, rows: emrRows }),
    (q, ctx) => getHljlData(q, ctx),
  ),
});

export const POST = emrBffPost({
  submit: emrAction(
    z.object({ hllx: emrStr, entity: emrEntity, keyValue: emrStr }),
    (q, ctx) => submitNursing(q.hllx, q.entity, q.keyValue, ctx),
  ),
  delete: emrAction(
    z.object({ hllx: emrStr, keyValue: emrReqStr }),
    (q, ctx) => deleteNursing(q.hllx, q.keyValue, ctx),
  ),
  // dot-1407: segments = List<string[]> [mc,ml,dw,tj|ysxz] (không phải
  // object); backend Require cả zyh/rq/sj/bllx + mỗi đoạn đủ 4 phần
  // không rỗng như SubmitSrl/SubmitScl gốc — chặn ngay ở BFF.
  'save-srlscl': emrAction(
    z.object({
      kind: z.enum(['srl', 'scl']),
      segments: z.array(
        z.array(z.string().trim().max(512)).min(4).max(16)
          .refine((seg) => seg.slice(0, 4).every((part) => part.length > 0),
            'Mỗi đoạn lượng vào/ra cần đủ tên|số lượng|đơn vị|cách dùng'),
      ).min(1).max(200),
      zyh: emrReqStr,
      rq: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải dạng yyyy-MM-dd'),
      sj: emrReqStr, bllx: emrReqStr,
    }),
    (q, ctx) => saveSrlScl(q.kind, q.segments, q.zyh, q.rq, q.sj, q.bllx, ctx),
  ),
  // dot-1463: blId rỗng -> backend bỏ RequireRelation và BtnSubmit insert
  // dòng mồ côi blId='' mà HljlLoadData (cần cả zyh+blId) không đọc lại
  // được; contract SubmitHljl không có mbbh để server tự tạo blId như
  // BtnSubmit web gốc nên bắt buộc blId + jlwzsj/jlrq (emrHljlEntity).
  'submit-hljl': emrAction(
    z.object({ data: emrHljlEntity, blId: emrReqStr, zyh: emrReqStr }),
    (q, ctx) => submitHljl(q.data, q.blId, q.zyh, ctx),
  ),
  'delete-hljl': emrAction(
    z.object({ id: emrReqStr }),
    (q, ctx) => deleteHljl(q.id, ctx),
  ),
});
