using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Base.HOSP.API.Envelope;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Base.HOSP.API.Services;
using Newtouch.HIS.Domain.IRepository;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>Liên quan khu bệnh</summary>
    [Route("api/Ward")]
    [ApiController]
    [DefaultAuthorize]
    public class WardController : ApiControllerBase
    {
        private readonly ISysWardBedRepo _sysWardBedRepo;

        public WardController(TokenStore tokenStore, ISysWardBedRepo sysWardBedRepo)
            : base(tokenStore)
        {
            _sysWardBedRepo = sysWardBedRepo;
        }

        /// <summary>Cập nhật giường có bị chiếm không</summary>
        [HttpPost("UpdateBedOccupy")]
        public ContentResult UpdateBedOccupy([FromBody] UpdateBedOccupyRequest request)
        {
            System.Action<UpdateBedOccupyRequest, DefaultResponse> ac = (req, resp) =>
            {
                // dot-478: UpdateOccupyByCode im lặng khi không tìm thấy
                // giường (0 dòng ghi) — kiểm đúng predicate của repo
                // (cwCode + OrganizeId + zt="1") để fail rõ thay vì
                // SUCCESS giả; giường hợp lệ đi nguyên đường cũ.
                var orgId = UserIdentity.OrganizeId;
                if (string.IsNullOrWhiteSpace(req.cwCode)
                    || !_sysWardBedRepo.IQueryable()
                        .Any(p => p.cwCode == req.cwCode && p.OrganizeId == orgId && p.zt == "1"))
                    throw new FailedException("Không tìm thấy giường bệnh.");
                _sysWardBedRepo.UpdateOccupyByCode(req.cwCode, orgId, req.isOccupy);

                resp.code = ResponseResultCode.SUCCESS;
            };

            var response = CommonExecute(ac, request);
            return CreateResponse(response);
        }
    }
}
