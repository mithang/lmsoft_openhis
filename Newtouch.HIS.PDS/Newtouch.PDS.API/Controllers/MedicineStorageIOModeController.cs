using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.PDS.API.Envelope;
using Newtouch.PDS.API.Services;

namespace Newtouch.PDS.API.Controllers
{
    /// <summary>
    /// dot-150: bọc MedicineStorageIOModeController của PDS Web (1 action).
    /// Bản Web khai báo field IXtypcrkfsRepo nhưng không có ctor inject nên
    /// action gốc sẽ NullReference; bản API inject qua DI nên chạy thật
    /// (cùng mẫu sửa bug PharmacyDepartment/Stock).
    /// </summary>
    [ApiController]
    [Route("api/MedicineStorageIOMode")]
    public class MedicineStorageIOModeController : ApiControllerBase
    {
        private readonly IXtypcrkfsRepo _repo;

        public MedicineStorageIOModeController(TokenStore tokenStore, IXtypcrkfsRepo repo)
            : base(tokenStore)
        {
            _repo = repo;
        }

        public class ListRequest : ParityRequest
        {
            public string crkbz { get; set; }
        }

        [HttpPost("MedicineStorageIOModeList")]
        [DefaultAuthorize]
        public IActionResult MedicineStorageIOModeList([FromBody] ListRequest par)
        {
            var response = CommonExecute<ListRequest, DefaultResponse>((req, resp) =>
            {
                resp.data = _repo.GetCrkfsList(req.crkbz)
                    .Select(i => new { id = i.crkfsCode, text = i.crkfsmc })
                    .ToList();
                resp.code = ResponseResultCode.SUCCESS;
            }, par);
            return CreateResponse(par, response);
        }
    }
}
