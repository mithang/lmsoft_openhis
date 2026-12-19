using Newtouch.EMR.Domain.DTO.InputDto;
using Newtouch.EMR.Domain.Entity;
using Newtouch.EMR.Domain.ValueObjects.MedicalRecord;
using Newtouch.EMR.Domain.ValueObjects.MRHomePage;
using Newtouch.HIS.API.Common;
using System;
using System.Collections.Generic;

namespace Newtouch.EMR.API.Requests
{
    /// <summary>
    /// dot-145: request base cho api/Emr. Kế thừa RequestBase gốc
    /// (AppId/OrganizeId/Token/TokenType/Timestamp) + identity do BFF
    /// (web-emr) truyền từ session đã kiểm chứng. GIỚI HẠN (ghi rõ theo
    /// contract): backend chỉ xác thực token dịch vụ (svc-nextjs) qua
    /// CommonExecute; OrganizeId/identity trong body được tin theo BFF —
    /// không có chữ ký riêng cho từng user. Mọi truy vấn/ghi vẫn ép
    /// predicate OrganizeId để không IDOR chéo tổ chức.
    /// </summary>
    public class EmrRequestBase : RequestBase
    {
        public string userCode { get; set; }
        public string rygh { get; set; }
        public string userName { get; set; }
        public string deptCode { get; set; }
        public string deptName { get; set; }
        public string staffId { get; set; }
    }

    // ---- Bệnh nhân nội trú (PatInfo) ----
    public class GetMyPatientsRequest : EmrRequestBase
    {
        public string ksrq { get; set; }
        public string jsrq { get; set; }
        public string zyh { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetZbqPatientsRequest : EmrRequestBase
    {
        public string bqcode { get; set; }
        public string cw { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetYcqPatientsRequest : EmrRequestBase
    {
        public string cqksrq { get; set; }
        public string cqjsrq { get; set; }
        public string zyh { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetPatListRequest : EmrRequestBase
    {
        public string keyword { get; set; }
        public string zyh { get; set; }
        public string cyts { get; set; }
        public string blzt { get; set; }
        public string type { get; set; }
        public string bq { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    // ---- Cây / văn bản bệnh án ----
    public class GetRecordTreeRequest : EmrRequestBase
    {
        public string zyh { get; set; }
    }

    public class GetOutRecordTreeRequest : EmrRequestBase
    {
        public string mzh { get; set; }
    }

    public class GetRecordMetaRequest : EmrRequestBase
    {
        public string blid { get; set; }
        public string bllx { get; set; }
        public string zyh { get; set; }
    }

    public class GetRecordContentRequest : EmrRequestBase
    {
        public string blid { get; set; }
        public string bllx { get; set; }
        public string zyh { get; set; }
    }

    public class GetTemplateContentRequest : EmrRequestBase
    {
        public string mbbh { get; set; }
        public string zyh { get; set; }
    }

    public class SaveRecordContentRequest : EmrRequestBase
    {
        public string blid { get; set; }
        public string bllx { get; set; }
        public string zyh { get; set; }
        public string html { get; set; }
        public List<Blyyjgh> docData { get; set; }
    }

    public class CreateRecordRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public string mbbh { get; set; }
        public string blmc { get; set; }
        public string bllx { get; set; }
        public string html { get; set; }
        public List<Blyyjgh> docData { get; set; }
    }

    public class DeleteRecordRequest : EmrRequestBase
    {
        public string blid { get; set; }
        public string zyh { get; set; }
    }

    public class MergeRecordsRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public List<string> blids { get; set; }
    }

    public class LockRecordRequest : EmrRequestBase
    {
        public string blid { get; set; }
        public string bllx { get; set; }
        public int isLock { get; set; }
    }

    public class CommitBackRecordRequest : EmrRequestBase
    {
        public string zyh { get; set; }
    }

    // ---- LIS / PACS / y lệnh ----
    public class GetLisPacsDataRequest : EmrRequestBase
    {
        public string zymzh { get; set; }
        public string type { get; set; }
        public string ztmc { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
    }

    public class GetAdviceRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        // Ngoài contract tối thiểu: cho phép BFF thu hẹp khoảng ngày;
        // trống = toàn bộ y lệnh của đợt điều trị.
        public DateTime? kssj { get; set; }
        public DateTime? jssj { get; set; }
    }

    // ---- Điều dưỡng ----
    public class GetNursingPatTreeRequest : EmrRequestBase
    {
        public string zyzt { get; set; }
        public string keyword { get; set; }
    }

    public class GetNursingGridRequest : EmrRequestBase
    {
        public string hllx { get; set; }
        public DateTime? kssj { get; set; }
        public DateTime? jsrq { get; set; }
        public string zyh { get; set; }
        public string wardCode { get; set; }
        public string isShowDelete { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetNursingFormRequest : EmrRequestBase
    {
        public string hllx { get; set; }
        public string keyValue { get; set; }
    }

    public class GetSrlSclRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public string rq { get; set; }
        public string sj { get; set; }
        public string bllx { get; set; }
    }

    /// <summary>entity gửi dạng JSON thô, controller bind theo hllx
    /// (1=wz, 2=ss, còn lại=yb — đúng rẽ nhánh GetGridJson web gốc).</summary>
    public class SubmitNursingRequest : EmrRequestBase
    {
        public string hllx { get; set; }
        public Newtonsoft.Json.Linq.JObject entity { get; set; }
        public string keyValue { get; set; }
    }

    public class DeleteNursingRequest : EmrRequestBase
    {
        public string hllx { get; set; }
        public string keyValue { get; set; }
    }

    public class SaveSrlSclRequest : EmrRequestBase
    {
        public string kind { get; set; }
        public List<string[]> segments { get; set; }
        public string zyh { get; set; }
        public string rq { get; set; }
        public string sj { get; set; }
        public string bllx { get; set; }
    }

    // ---- Cấu trúc bệnh án / phần tử (Bljgh) ----
    public class EmptyEmrRequest : EmrRequestBase
    {
    }

    public class GetElementDetailRequest : EmrRequestBase
    {
        public string elementId { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class KeywordEmrRequest : EmrRequestBase
    {
        public string keyword { get; set; }
    }

    // dot-1573 TabColumnFloatingSelector gốc Bljgh: TableName là
    // Table_EngLish_Name của nút cây đã chọn, keyword là chữ đang gõ.
    public class GetTableColumnListRequest : EmrRequestBase
    {
        public string tableName { get; set; }
        public string keyword { get; set; }
    }

    public class SubmitElementRequest : EmrRequestBase
    {
        public bl_ElementDomainEntity entity { get; set; }
        public string keyValue { get; set; }
    }

    public class SubmitElementDetailRequest : EmrRequestBase
    {
        public bl_ElementDomain_DetailEntity entity { get; set; }
        public string keyValue { get; set; }
    }

    public class DeleteByKeyRequest : EmrRequestBase
    {
        public string keyValue { get; set; }
    }

    // ---- Quy tắc viết bệnh án ----
    public class GetRulesListRequest : EmrRequestBase
    {
        public string bllx { get; set; }
    }

    public class GetRuleItemRequest : EmrRequestBase
    {
        public string id { get; set; }
    }

    public class SubmitRuleRequest : EmrRequestBase
    {
        public string bllx { get; set; }
        public string rulesType { get; set; }
        public int rulesDay { get; set; }
        public string remark { get; set; }
        public int? px { get; set; }
        public string id { get; set; }
        public string czlx { get; set; }
    }

    public class DeleteRuleRequest : EmrRequestBase
    {
        public string id { get; set; }
    }

    // ---- Từ mục (Blctgl) ----
    public class GetBlctglTreeRequest : EmrRequestBase
    {
        public string parentId { get; set; }
        public int? qx { get; set; }
    }

    public class GetBlctglDiagRequest : EmrRequestBase
    {
        public string keyword { get; set; }
        public int? zdlx { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class SubmitBlctglRequest : EmrRequestBase
    {
        public BlctglEntity entity { get; set; }
        public string keyValue { get; set; }
        public string type { get; set; }
        public string mlqx { get; set; }
        public string mlmc { get; set; }
        public string parentId { get; set; }
    }

    // ---- Phần tử bệnh án (Blys) ----
    public class GetBlysTreeRequest : EmrRequestBase
    {
        public string yssjid { get; set; }
    }

    public class GetBlysGridRequest : EmrRequestBase
    {
        public string keyword { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class SubmitBlysRequest : EmrRequestBase
    {
        public BlysEntity entity { get; set; }
        public string keyValue { get; set; }
    }

    // ---- Ngoại trú ----
    public class GetOutpatientListRequest : EmrRequestBase
    {
        public string mjzbz { get; set; }
        public string keyword { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetOutpatientPatRequest : EmrRequestBase
    {
        public string mzh { get; set; }
    }

    // ---- Trang đầu bệnh án (MRHomePage) ----
    public class GetHomePageListRequest : EmrRequestBase
    {
        public string cyksrq { get; set; }
        public string cyjsrq { get; set; }
        public string bazt { get; set; }
        public string keyword { get; set; }
        public string cyts { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
    }

    public class GetMainRecordRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        // Ngoài contract tối thiểu: keyValue (Id mr_basy) như GetFormJson web.
        public string keyValue { get; set; }
    }

    public class GetHomeDiagOpRequest : EmrRequestBase
    {
        public string bah { get; set; }
        public string zyh { get; set; }
    }

    public class GetSettlementRequest : EmrRequestBase
    {
        public string zyh { get; set; }
    }

    // dot-160: phí chi tiết + phí BHYT theo số nhập viện (chỉ đọc).
    public class GetPatFeeRequest : EmrRequestBase
    {
        public string zyh { get; set; }
    }

    public class SubmitHomeBasicRequest : EmrRequestBase
    {
        public BasyVO vo { get; set; }
        public BasyRelVO reldto { get; set; }
        public string blmbId { get; set; }
        // Ngoài contract tối thiểu: keyValue như SubmitPatBasic web
        // (kiểm tra khớp vo.Id khi có).
        public string keyValue { get; set; }
    }

    public class SubmitHomeDiagRequest : EmrRequestBase
    {
        public List<BasyZdDto> list { get; set; }
        // Cổng quyết toán như SubmitZdList/SubmitMR web cần zyh + Code
        // (mã tham số đồng bộ chẩn đoán); BFF truyền kèm.
        public string zyh { get; set; }
        public string code { get; set; }
    }

    public class SubmitHomeOpRequest : EmrRequestBase
    {
        public List<BasyOpDto> list { get; set; }
    }

    public class GetBasyReportDataRequest : EmrRequestBase
    {
        public string zyh { get; set; }
    }

    // ---- Ghi chép điều dưỡng theo mẫu (TemplateDesign/HljlData) ----
    public class GetHljlDataRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public string blId { get; set; }
        public string kssj { get; set; }
        public string jssj { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        // Ngoài contract tối thiểu: mbbh như HljlLoadData web.
        public string mbbh { get; set; }
    }

    public class SubmitHljlRequest : EmrRequestBase
    {
        public List<HljldataVO> data { get; set; }
        public string blId { get; set; }
        public string zyh { get; set; }
    }

    public class DeleteHljlRequest : EmrRequestBase
    {
        public string id { get; set; }
    }

    // ---- dot-162: SysConfig (Default) + nhân viên + in y lệnh/điều dưỡng ----
    /// <summary>api/Default/SysConfigList|SysConfigSubmit — keyword lọc
    /// Code/Name; code/value cho submit; userCode ở EmrRequestBase,
    /// OrganizeId ở envelope RequestBase.</summary>
    public class SysConfigRequest : EmrRequestBase
    {
        public string keyword { get; set; }
        public string code { get; set; }
        public string value { get; set; }
    }

    public class GetStaffListRequest : EmrRequestBase
    {
    }

    /// <summary>Print-data gốc YzPreView: zyh + isSign (y lệnh dài/lâm thời)
    /// hoặc hljb (phiếu điều dưỡng); OrganizeId lấy từ envelope, không
    /// nhận orgId từ client như action web gốc.</summary>
    public class GetPrintDataRequest : EmrRequestBase
    {
        public string zyh { get; set; }
        public string isSign { get; set; }
        public string hljb { get; set; }
    }

    // ---- Quyền mẫu bệnh án ----
    public class GetTemplateDutyRequest : EmrRequestBase
    {
        public string blmbId { get; set; }
    }

    public class AssignTemplateDutyRequest : EmrRequestBase
    {
        /// <summary>JSON string đúng định dạng TempCtrlAssigned web gốc:
        /// mảng [{gxId,dutyCode,dutyName,ctrlLevel,zt}].</summary>
        public string list { get; set; }
        public string mbId { get; set; }
    }
}
