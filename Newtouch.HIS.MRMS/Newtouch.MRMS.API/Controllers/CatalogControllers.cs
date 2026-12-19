using System;
using System.Collections.Generic;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Services;
using Newtouch.MR.ManageSystem.Domain.Entity;
using Newtouch.MR.ManageSystem.Domain.IDomainServices;
using Newtouch.MR.ManageSystem.Domain.IRepository;
using Newtouch.MR.ManageSystem.Domain.ValueObjects;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>dot-153: boc MrDept/MrFee/MrFeeItem/MrFeeRel (RecordManage) nguyen logic/guard G21.</summary>
    public abstract class ParityBase : ApiControllerBase
    {
        protected ParityBase(TokenStore t) : base(t) { }
        protected IActionResult Run(ParityRequest req, Func<ParityRequest, object> f)
        {
            var resp = CommonExecute<ParityRequest, DefaultResponse>((r, x) =>
            { x.data = f(r); x.code = ResponseResultCode.SUCCESS; }, req);
            return CreateResponse(resp);
        }
        protected IActionResult Run<T>(T req, Func<T, object> f) where T : ParityRequest
        {
            var resp = CommonExecute<T, DefaultResponse>((r, x) =>
            { x.data = f(r); x.code = ResponseResultCode.SUCCESS; }, req);
            return CreateResponse(resp);
        }
        protected static object Ok(string m = "Thao tác thành công.") => new { message = m };
    }

    [ApiController][Route("api/MrDept")][DefaultAuthorize]
    public class MrDeptController : ParityBase
    {
        private readonly IMrdicdeptRepo _dic; private readonly IMrDeptDmnService _svc; private readonly IMrreldeptRepo _rel;
        public MrDeptController(TokenStore t, IMrdicdeptRepo dic, IMrDeptDmnService svc, IMrreldeptRepo rel) : base(t)
        { _dic = dic; _svc = svc; _rel = rel; }
        public class DicRequest : ParityRequest { public MrdicdeptEntity entity { get; set; } }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_svc.GetPaginationList(p, r.OrganizeId), p); });

        // Goc tra HTML <select>; API tra JSON rows (cung du lieu GetDicDeptList).
        [HttpPost("GetDicDeptList")]
        public IActionResult GetDicDeptList([FromBody] ParityRequest req) => Run(req, r => _dic.GetDicDeptList(r.OrganizeId));

        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] ParityRequest req) => Run(req, r =>
        {
            var e = new MrreldeptEntity { hisdept = r.hisdept, hisdeptname = r.hisdeptname, baksId = r.baksId,
                OrganizeId = r.OrganizeId, zt = "1", CreateTime = DateTime.Now, CreatorCode = r.UserCode };
            _rel.Save(e); return Ok();
        });

        [HttpPost("GetPagintionDicDeptList")]
        public IActionResult GetPagintionDicDeptList([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_dic.GetPagintionDicDeptList(p, r.OrganizeId, r.keyword), p); });

        [HttpPost("SubmitDicDept")]
        public IActionResult SubmitDicDept([FromBody] DicRequest req) => Run(req, r =>
        {
            var e = r.entity ?? new MrdicdeptEntity();
            if (string.IsNullOrWhiteSpace(e.OrganizeId)) e.OrganizeId = r.OrganizeId;
            _dic.SubmitForm(e, r.keyValue); return Ok();
        });

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _dic.FindEntity(r.keyValue));

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req) => Run(req, r =>
        { _dic.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/MrFee")][DefaultAuthorize]
    public class MrFeeController : ParityBase
    {
        private readonly IMrFeeDmnService _svc; private readonly IMrFeeRepo _repo;
        public MrFeeController(TokenStore t, IMrFeeDmnService svc, IMrFeeRepo repo) : base(t) { _svc = svc; _repo = repo; }
        public class FeeRequest : ParityRequest { public bafeeVO entity { get; set; } }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_svc.GetPaginationList(p, r.OrganizeId, r.keyword), p); });

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _svc.GetFormJson(r.keyValue, r.index ?? 0));

        [HttpPost("GetFeeOne")]
        public IActionResult GetFeeOne([FromBody] ParityRequest req) => Run(req, r => _svc.GetFeeOne(r.OrganizeId));

        [HttpPost("GetFeeTwo")]
        public IActionResult GetFeeTwo([FromBody] ParityRequest req) => Run(req, r => _svc.GetFeeTwo(r.OrganizeId, r.parentCode));

        [HttpPost("submitForm")]
        public IActionResult submitForm([FromBody] FeeRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new bafeeVO(), r.keyValue, r.OrganizeId); return Ok(); });

        [HttpPost("DeleteData")]
        public IActionResult DeleteData([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/MrFeeItem")][DefaultAuthorize]
    public class MrFeeItemController : ParityBase
    {
        private readonly IMrFeeRepo _fee; private readonly IMrFeeRelDmnService _svc; private readonly IMrFeeRelRepo _rel;
        public MrFeeItemController(TokenStore t, IMrFeeRepo fee, IMrFeeRelDmnService svc, IMrFeeRelRepo rel) : base(t)
        { _fee = fee; _svc = svc; _rel = rel; }
        public class SaveRequest : ParityRequest { public List<itemEntity> list { get; set; } }

        // Goc tra TreeViewJson; API tra list TreeViewModel (cung truong) de Next dung cay.
        [HttpPost("getFeeTree")]
        public IActionResult getFeeTree([FromBody] ParityRequest req) => Run(req, r =>
        {
            var feeList = _fee.GetAllFeeList(r.OrganizeId);
            var treeList = new List<TreeViewModel>();
            foreach (var list in feeList)
            {
                bool has = false;
                foreach (var o in feeList) if (o.ParentCode == list.Code) { has = true; break; }
                treeList.Add(new TreeViewModel { id = list.Code, text = list.Name, value = list.Id,
                    parentId = list.ParentCode, isexpand = true, complete = true, showcheck = false,
                    checkstate = 0, hasChildren = has, Ex1 = "c" });
            }
            return treeList;
        });

        [HttpPost("GetPagintionListById")]
        public IActionResult GetPagintionListById([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_svc.GetPagintionListById(p, r.OrganizeId, r.id), p); });

        [HttpPost("GetPagintionItem")]
        public IActionResult GetPagintionItem([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_svc.GetPagintionItem(p, r.OrganizeId, r.keyword, r.hissfdl, r.code), p); });

        [HttpPost("Save")]
        public IActionResult Save([FromBody] SaveRequest req) => Run(req, r =>
        {
            if (string.IsNullOrWhiteSpace(r.code)) throw new FailedException("Nhóm thu phí bệnh án không được để trống");
            if (r.list == null || r.list.Count == 0) throw new FailedException("Chưa chọn khoản thu nào để lưu");
            foreach (var o in r.list)
                if (string.IsNullOrWhiteSpace(o.sfxmCode)) throw new FailedException("Mã khoản thu không được để trống");
            var seen = new HashSet<string>();
            foreach (var o in r.list)
            {
                if (!seen.Add(o.sfxmCode)) continue;
                var rel = new bafeeRelEntity { sfxm = o.sfxmCode, sfxmmc = o.sfxmmc, feetypecode = r.code,
                    OrganizeId = r.OrganizeId, zt = "1", CreateTime = DateTime.Now, CreatorCode = r.UserCode };
                _rel.SaveForm(rel);
            }
            return Ok();
        });

        [HttpPost("SavebyHISsfdl")]
        public IActionResult SavebyHISsfdl([FromBody] ParityRequest req) => Run(req, r =>
        { _svc.SaveRelbyHissfdl(r.code, r.hissfdl, r.rygh, r.OrganizeId); return Ok(); });

        [HttpPost("SavebySfxm")]
        public IActionResult SavebySfxm([FromBody] ParityRequest req) => Run(req, r =>
        { _svc.SaveRelbyhissfxm(r.code, r.ids, r.rygh, r.OrganizeId); return Ok(); });

        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _rel.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/MrFeeRel")][DefaultAuthorize]
    public class MrFeeRelController : ParityBase
    {
        private readonly IMrFeeRelDmnService _svc;
        public MrFeeRelController(TokenStore t, IMrFeeRelDmnService svc) : base(t) { _svc = svc; }
        public class SaveRequest : ParityRequest { public List<bafeeRelVO> list { get; set; } }

        [HttpPost("GetPagintionList")]
        public IActionResult GetPagintionList([FromBody] ParityRequest req) => Run(req, r =>
        { var p = ParityPaging.ToPagination(r); return ParityPaging.PageResult(_svc.GetPagintionList(p, r.keyword, r.OrganizeId, r.code), p); });

        [HttpPost("GetFeeSel")]
        public IActionResult GetFeeSel([FromBody] ParityRequest req) => Run(req, r => _svc.GetFeeSel(r.OrganizeId));

        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _svc.GetFormJson(r.keyValue, r.OrganizeId));

        [HttpPost("Save")]
        public IActionResult Save([FromBody] SaveRequest req) => Run(req, r =>
        {
            if (r.list == null || r.list.Count == 0) throw new FailedException("Chưa chọn quan hệ thu phí nào để lưu");
            // dot-473: kiem tra toan bo danh sach TRUOC khi ghi dong dau
            // tien (cung dieu kien/message domain SubmitForm throw). Truoc
            // day dong loi o giua danh sach lam cac dong truoc da ghi xong
            // moi fail = partial-write. Id khong ton tai/khac org van chi
            // phat hien duoc khi UPDATE (rows=0) nen van fail ro giua ghi.
            foreach (var o in r.list)
            {
                if (string.IsNullOrWhiteSpace(o.Id)) throw new FailedException("Không tìm thấy thông tin quan hệ thu phí.");
                if (string.IsNullOrWhiteSpace(o.feetypecode)) throw new FailedException("Nhóm thu phí bệnh án không được để trống");
            }
            foreach (var o in r.list)
            {
                if (string.IsNullOrWhiteSpace(o.OrganizeId)) o.OrganizeId = r.OrganizeId;
                o.CreateTime = DateTime.Now; o.CreatorCode = r.UserCode;
                if (_svc.SubmitForm(o) == 0) throw new FailedException("Không tìm thấy thông tin quan hệ thu phí.");
            }
            return Ok();
        });
    }
}
