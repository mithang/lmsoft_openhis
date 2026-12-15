using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.MRMS.API.Envelope;
using Newtouch.MRMS.API.Services;
using Newtouch.MR.ManageSystem.Domain.Entity;
using Newtouch.MR.ManageSystem.Domain.IRepository;

namespace Newtouch.MRMS.API.Controllers
{
    /// <summary>dot-153: boc scaffold root Mrbasy/Mrbasyss/Mrbasyzd/Mrdicblzd/Mrdicdept/Mrreldept
    /// (GetFormJson/SubmitForm/DeleteForm) nguyen repo goc.</summary>

    [ApiController][Route("api/Mrbasy")][DefaultAuthorize]
    public class MrbasyController : ParityBase
    {
        private readonly IMrbasyRepo _repo;
        public MrbasyController(TokenStore t, IMrbasyRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrbasyEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrbasyEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/Mrbasyss")][DefaultAuthorize]
    public class MrbasyssController : ParityBase
    {
        private readonly IMrbasyssRepo _repo;
        public MrbasyssController(TokenStore t, IMrbasyssRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrbasyssEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrbasyssEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/Mrbasyzd")][DefaultAuthorize]
    public class MrbasyzdController : ParityBase
    {
        private readonly IMrbasyzdRepo _repo;
        public MrbasyzdController(TokenStore t, IMrbasyzdRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrbasyzdEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrbasyzdEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/Mrdicblzd")][DefaultAuthorize]
    public class MrdicblzdController : ParityBase
    {
        private readonly IMrdicblzdRepo _repo;
        public MrdicblzdController(TokenStore t, IMrdicblzdRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrdicblzdEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrdicblzdEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue); return Ok(); });
    }

    [ApiController][Route("api/Mrdicdept")][DefaultAuthorize]
    public class MrdicdeptController : ParityBase
    {
        private readonly IMrdicdeptRepo _repo;
        public MrdicdeptController(TokenStore t, IMrdicdeptRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrdicdeptEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrdicdeptEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }

    [ApiController][Route("api/Mrreldept")][DefaultAuthorize]
    public class MrreldeptController : ParityBase
    {
        private readonly IMrreldeptRepo _repo;
        public MrreldeptController(TokenStore t, IMrreldeptRepo repo) : base(t) { _repo = repo; }
        public class SubmitRequest : ParityRequest { public MrreldeptEntity entity { get; set; } }
        [HttpPost("GetFormJson")]
        public IActionResult GetFormJson([FromBody] ParityRequest req) => Run(req, r => _repo.FindEntity(r.keyValue));
        [HttpPost("SubmitForm")]
        public IActionResult SubmitForm([FromBody] SubmitRequest req) => Run(req, r =>
        { _repo.SubmitForm(r.entity ?? new MrreldeptEntity(), r.keyValue); return Ok(); });
        [HttpPost("DeleteForm")]
        public IActionResult DeleteForm([FromBody] ParityRequest req) => Run(req, r =>
        { _repo.DeleteForm(r.keyValue, r.OrganizeId); return Ok(); });
    }
}
