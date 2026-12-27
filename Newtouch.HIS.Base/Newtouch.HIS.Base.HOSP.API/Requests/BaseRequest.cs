using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Newtouch.HIS.Base.HOSP.Request
{
    /// <summary>
    /// dot-147: request dùng chung cho POST /api/Base/&lt;Controller&gt;_&lt;Action&gt;
    /// (parity web .NET Base HOSP + Base Web cho Next.js qua BFF).
    /// Envelope: {Token, TokenType:"base.api", Timestamp, OrganizeId,
    /// userCode, userName, identitySig, identityNonce, ...params phẳng cùng
    /// cấp}. Kế thừa OrgRequestBase (OrganizeId [Required]; CommonExecute map
    /// identity token dịch vụ khi trống). OrganizeId/identity do BFF truyền từ
    /// session đã kiểm chứng và ký identitySig HMAC v2 (dot-2822); dot-2866
    /// backend verify chữ ký đó trên raw body khi BFF_SESSION_SECRET đặt phía
    /// backend (identitySig/identityNonce vẫn rơi vào Extra, không bind
    /// property). Entity ghi luôn ép OrganizeId/CreatorCode
    /// từ envelope, không tin entity client gửi cho các trường đó.
    ///
    /// Params động của từng action gốc (keyword/keyValue/entity/pagination +
    /// mọi tham số phẳng khác như ksCode, gh, permissionIds, orgList...) nằm
    /// cùng cấp; field không khai rõ rơi vào Extra ([JsonExtensionData]) và
    /// controller đọc qua helper P()/PInt()/PBool()/PList() (không phân biệt
    /// hoa thường). entity = object của form gốc; pagination = {page, rows}
    /// (cũng nhận page/rows phẳng). orgScope (tùy chọn): "*" để đọc/ghi danh
    /// mục dùng chung (bản Areas/Base Web) trong khi OrganizeId vẫn là tổ
    /// chức của session; giá trị khác "*" bị bỏ qua, luôn dùng OrganizeId.
    /// </summary>
    public class BaseRequest : OrgRequestBase
    {
        public string userCode { get; set; }
        public string userName { get; set; }
        public string rygh { get; set; }
        public string userId { get; set; }
        public string staffId { get; set; }
        public string deptCode { get; set; }
        public string deptName { get; set; }

        public string keyword { get; set; }
        public string keyWord { get; set; }
        public string keyValue { get; set; }
        public JObject entity { get; set; }
        public JObject pagination { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        public string orgScope { get; set; }

        [JsonExtensionData]
        public IDictionary<string, JToken> Extra { get; set; }
    }
}
