import { z } from 'zod';
import {
  backRecord, commitRecord, createRecord, deleteRecord, getAdvice, getLisData, getOutRecordTree,
  getPacsData, getRecordContent, getRecordMeta, getRecordTree, getTemplateContent, lockRecord,
  mergeRecords, saveRecordContent,
} from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrDate, emrDocData, emrHtml, emrPage, emrReqStr, emrRows, emrStr,
} from '@/lib/emr-bff';

/**
 * /api/emr/records — văn bản bệnh án (MedicalRecord gốc) qua EMR.API 5335, dot-145.
 * GET action=tree|out-tree|meta|content|template-content|lis|pacs|advice.
 * POST action=create|save|delete|merge|lock|commit|back.
 * Đọc nội dung không side-effect khóa/backup như web gốc; lưu nội dung backend
 * suy đường dẫn từ DB (client không gửi bllj), backup trước ghi (contract).
 */
export const GET = emrBffGet({
  tree: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => getRecordTree(q.zyh, ctx)),
  'out-tree': emrAction(z.object({ mzh: emrReqStr }), (q, ctx) => getOutRecordTree(q.mzh, ctx)),
  meta: emrAction(
    z.object({ blid: emrReqStr, bllx: emrStr, zyh: emrStr }),
    (q, ctx) => getRecordMeta(q.blid, q.bllx, q.zyh || undefined, ctx),
  ),
  content: emrAction(
    z.object({ blid: emrReqStr, bllx: emrStr, zyh: emrReqStr }),
    (q, ctx) => getRecordContent(q.blid, q.bllx, q.zyh, ctx),
  ),
  'template-content': emrAction(
    z.object({ mbbh: emrReqStr, zyh: emrStr }),
    (q, ctx) => getTemplateContent(q.mbbh, q.zyh, ctx),
  ),
  lis: emrAction(
    z.object({ zymzh: emrReqStr, type: emrStr, ztmc: emrStr, kssj: emrDate, jssj: emrDate }),
    (q, ctx) => getLisData(q, ctx),
  ),
  pacs: emrAction(
    z.object({ zymzh: emrReqStr, type: emrStr, ztmc: emrStr, kssj: emrDate, jssj: emrDate }),
    (q, ctx) => getPacsData(q, ctx),
  ),
  advice: emrAction(
    z.object({ zyh: emrReqStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getAdvice(q, ctx),
  ),
});

export const POST = emrBffPost({
  // dot-1407: backend Require zyh + mbbh (mẫu), blmc rỗng thì tự sinh
  // tên từ mẫu — trước đây BFF bắt blmc mà thả mbbh, ngược Require gốc.
  create: emrAction(
    z.object({
      zyh: emrReqStr, mbbh: emrReqStr, blmc: emrStr, bllx: emrStr,
      html: emrHtml, docData: emrDocData,
    }),
    (q, ctx) => createRecord(q.zyh, q.mbbh, q.blmc, q.bllx, q.html, q.docData, ctx),
  ),
  save: emrAction(
    z.object({
      blid: emrReqStr, bllx: emrStr, zyh: emrReqStr, html: emrHtml, docData: emrDocData,
    }),
    (q, ctx) => saveRecordContent(q.blid, q.bllx, q.zyh, q.html, q.docData, ctx),
  ),
  delete: emrAction(
    z.object({ blid: emrReqStr, zyh: emrReqStr }),
    (q, ctx) => deleteRecord(q.blid, q.zyh, ctx),
  ),
  merge: emrAction(
    z.object({ zyh: emrReqStr, blids: z.array(emrReqStr).min(1).max(100) }),
    (q, ctx) => mergeRecords(q.zyh, q.blids, ctx),
  ),
  lock: emrAction(
    // dot-1407: isLock int 1=khóa/2=mở như gốc, không phải boolean.
    z.object({ blid: emrReqStr, bllx: emrStr, isLock: z.union([z.literal(1), z.literal(2)]) }),
    (q, ctx) => lockRecord(q.blid, q.bllx, q.isLock, ctx),
  ),
  commit: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => commitRecord(q.zyh, ctx)),
  back: emrAction(z.object({ zyh: emrReqStr }), (q, ctx) => backRecord(q.zyh, ctx)),
});
