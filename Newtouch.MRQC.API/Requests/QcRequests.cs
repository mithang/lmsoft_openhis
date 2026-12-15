using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using Newtouch.MRQC.Domain.ValueObjects;

namespace Newtouch.MRQC.API.Requests
{
    // dot-143: DTO cho QcController — bọc đúng action web .NET MRQC gốc
    // (Apply/MedicalCenter/SysItem) để cổng Next.js gọi cùng dữ liệu.
    // Mọi request đều OrgJSONRequestBase (OrganizeId bắt buộc) + token
    // [DefaultAuthorize] như Default/Query.

    /// <summary>Apply/GetBlApplyList (pagination jqGrid gốc).</summary>
    public class GetBlApplyListRequest : OrgJSONRequestBase
    {
        public int? page { get; set; }
        public int? rows { get; set; }
        public string sidx { get; set; }
        public string sord { get; set; }
        /// <summary>Đúng tên gốc (sic): "" tất cả, "0" chưa phê duyệt, "1" đã phê duyệt.</summary>
        public string applyStutas { get; set; }
        public DateTime ksrq { get; set; }
        public DateTime jsrq { get; set; }
    }

    /// <summary>Phần ghi cục bộ của Apply/ApprovalApply (sau ModifyApplyApprove ở Manage).</summary>
    public class UpdateApplyStatusRequest : OrgJSONRequestBase
    {
        [Required]
        public string shbhlist { get; set; }
        public string deptCode { get; set; }
        [Required]
        public string userCode { get; set; }
    }

    /// <summary>SysItem/GetZkxmList — keyword gốc thực chất là BlmbId.</summary>
    public class GetZkxmListRequest : OrgJSONRequestBase
    {
        public string keyword { get; set; }
    }

    /// <summary>SysItem/GetItemMXData + ZkDetailDel.</summary>
    public class QcItemIdRequest : OrgJSONRequestBase
    {
        public int Id { get; set; }
    }

    /// <summary>MedicalCenter/GetTyzkxm.</summary>
    public class GetTyzkxmRequest : OrgJSONRequestBase
    {
        public string bllx { get; set; }
        public string keyword { get; set; }
    }

    /// <summary>SysItem/SubmitForm (czlx insert/update như gốc).</summary>
    public class SubmitQcItemRequest : OrgJSONRequestBase
    {
        public ZkxmEntityVo item { get; set; }
        [Required]
        public string userCode { get; set; }
    }

    /// <summary>MedicalCenter/Getybbxbldata.</summary>
    public class GetScoreDataRequest : OrgJSONRequestBase
    {
        public string bllx { get; set; }
        public string zyh { get; set; }
    }

    /// <summary>MedicalCenter/SaveScoreDate.</summary>
    public class SaveScoreRequest : OrgJSONRequestBase
    {
        public List<ScoreEntity> entity { get; set; }
        public string bllx { get; set; }
        public string blmc { get; set; }
        public string zyh { get; set; }
        [Required]
        public string userCode { get; set; }
    }

    /// <summary>SystemManage/Common/GetStaffListByDutyCode.</summary>
    public class GetStaffByDutyCodeRequest : OrgJSONRequestBase
    {
        public string dutyCode { get; set; }
        public string keyword { get; set; }
    }
}
