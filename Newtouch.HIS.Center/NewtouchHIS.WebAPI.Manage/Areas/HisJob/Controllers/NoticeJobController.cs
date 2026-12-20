using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NewtouchHIS.Base.Domain.IDomainService;
using NewtouchHIS.Base.Domain.Organize;
using NewtouchHIS.Base.Domain.ValueObjects;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Services.HttpService;
using NewtouchHIS.WebAPI.Manage.Controllers;
using static NewtouchHIS.Lib.Base.BaseEnum;

namespace NewtouchHIS.WebAPI.Manage.Areas.HisJob.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class NoticeJobController : ApiBaseController
    {
        private readonly IMsgQueueDmnService _msgQueueDmn;
        private readonly ISysOrgDmnService _sysOrgVDmn;
        private readonly ILogger<NoticeJobController> _logger;
        public NoticeJobController(IHttpClientHelper httpClient,
            IMsgQueueDmnService msgQueueDmn, ISysOrgDmnService sysOrgVDmn,
            ILogger<NoticeJobController> logger) : base(httpClient)
        {
            _msgQueueDmn = msgQueueDmn;
            _sysOrgVDmn = sysOrgVDmn;
            _logger = logger;
        }
        /// <summary>
        /// Ghi log caller cho 4 action ghi anonymous (F-API-01 chờ quyết):
        /// chỉ thời gian/IP/User-Agent để có evidence job ngoài còn chạy hay không.
        /// Không log secret/token/header khác/body; không tin X-Forwarded-For.
        /// </summary>
        private void LogCaller(string action)
        {
            var userAgent = HttpContext.Request.Headers["User-Agent"].ToString()
                .Replace("\r", " ").Replace("\n", " ");
            if (userAgent.Length > 256)
            {
                userAgent = userAgent[..256];
            }
            _logger.LogInformation(
                "[NoticeJob caller] Action={Action} TimeUtc={TimeUtc} RemoteIp={RemoteIp} UserAgent={UserAgent}",
                action,
                DateTimeOffset.UtcNow.ToString("o"),
                HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                userAgent);
        }
        /// <summary>
        /// Tức thời chưa xử lý Tin nhắn
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeImmediatelyWaitProc")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<List<MsgNoticeQueueVO>>> NoticeImmediatelyWaitProcAsync(Request<string> request)
        {
            if (string.IsNullOrWhiteSpace(request.OrganizeId))
            {
                return new BusResult<List<MsgNoticeQueueVO>> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức không được để trống" };
            }
            var orgList = await _sysOrgVDmn.GetOrganizeList(request.OrganizeId);
            List<MsgNoticeQueueVO> msg = new List<MsgNoticeQueueVO>();
            if (orgList.Count > 0)
            {
                foreach (var org in orgList)
                {
                    var msgList = await _msgQueueDmn.NoticeInfoQuery(new MsgNoticeQueueBasicVO
                    {
                        NoticeStu = (int)NoticeStuEnum.Wait,
                        QueueExecType = (int)MsgQueueExecTypeEnum.Immediately,
                        RecipientType = (int)RecipientTypeEnum.user,
                        OrganizeId = org.OrganizeId
                    });
                    if (msgList.Count > 0)
                    {
                        msg.AddRange(msgList);
                    }
                }
            }
            return new BusResult<List<MsgNoticeQueueVO>> { code = ResponseResultCode.SUCCESS, Data = msg.Count == 0 ? null : msg };
        }
        /// <summary>
        /// Chưa đọc Tin nhắn
        /// Khoảng thời gian trong ngày vượt quá1h
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeUnReadProc")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<List<MsgNoticeQueueVO>>> NoticeUnReadProcAsync(Request<string> request)
        {
            if (string.IsNullOrWhiteSpace(request.OrganizeId))
            {
                return new BusResult<List<MsgNoticeQueueVO>> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức không được để trống" };
            }
            var orgList = await _sysOrgVDmn.GetOrganizeList(request.OrganizeId);
            List<MsgNoticeQueueVO> msg = new List<MsgNoticeQueueVO>();
            if (orgList.Count > 0)
            {
                foreach (var org in orgList)
                {
                    var msgList = await _msgQueueDmn.NoticeInfoQuery(new MsgNoticeQueueBasicVO
                    {
                        NoticeStu = (int)NoticeStuEnum.Send,
                        QueueExecType = (int)MsgQueueExecTypeEnum.Immediately,
                        RecipientType = (int)RecipientTypeEnum.user,
                        OrganizeId = org.OrganizeId
                    });
                    if (msgList.Count > 0)
                    {
                        msgList = msgList.Where(x => DateTime.Compare(Convert.ToDateTime(x.LastModifyTime), DateTime.Now) < 0).ToList();
                        msg.AddRange(msgList);
                    }
                }
            }
            return new BusResult<List<MsgNoticeQueueVO>> { code = ResponseResultCode.SUCCESS, Data = msg };
        }
        /// <summary>
        /// Tin nhắn Xử lý thành công
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeProcSuccess")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<bool>> NoticeProcSuccessAsync(Request<NoticeJobResult> request)
        {
            LogCaller("NoticeProcSuccessAsync");
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || string.IsNullOrWhiteSpace(request.Data.QueueId))
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueId, request.AppId, NoticeStuEnum.UnSend);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }
        /// <summary>
        /// Tin nhắn Xử lý thất bại
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeProcFailed")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<bool>> NoticeProcFailedAsync(Request<NoticeJobResult> request)
        {
            LogCaller("NoticeProcFailedAsync");
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || string.IsNullOrWhiteSpace(request.Data.QueueId))
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueId, request.AppId, NoticeStuEnum.Wait, false);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }
        /// <summary>
        /// Tin nhắn Gửi thành công
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeSendSuccess")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<bool>> NoticeSendSuccessAsync(Request<NoticeJobResult> request)
        {
            LogCaller("NoticeSendSuccessAsync");
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || string.IsNullOrWhiteSpace(request.Data.QueueId))
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueId, request.AppId, NoticeStuEnum.Send);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }
        /// <summary>
        /// Tin nhắn Gửi thất bại
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeSendFailed")]
        [AllowAnonymous, HttpPost]
        public async Task<BusResult<bool>> NoticeSendFailedAsync(Request<NoticeJobResult> request)
        {
            LogCaller("NoticeSendFailedAsync");
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || string.IsNullOrWhiteSpace(request.Data.QueueId))
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueId, request.AppId, NoticeStuEnum.UnSend, false);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }
        /// <summary>
        /// Tin nhắn đã đọc
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeRead")]
        [HttpPost]
        public async Task<BusResult<bool>> NoticeReadAsync(Request<NoticeJobResult> request)
        {
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || string.IsNullOrWhiteSpace(request.Data.QueueId))
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueId, request.AppId, NoticeStuEnum.Read);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }
        /// <summary>
        /// Tin nhắn đã đọc(Hàng loạt)
        /// </summary>
        /// <param name="request"></param>
        /// <returns></returns>
        [Route("NoticeListRead")]
        [HttpPost]
        public async Task<BusResult<bool>> NoticeListReadAsync(Request<NoticeJobResult> request)
        {
            if (string.IsNullOrWhiteSpace(request.OrganizeId) || request.Data == null || request.Data?.QueueIds?.Length == 0)
            {
                return new BusResult<bool> { code = ResponseResultCode.FAIL, msg = "Thông tin tổ chức,Tin nhắn Id không được để trống" };
            }
            //Cập nhật Tin nhắn Trạng thái xử lý
            var msgModify = await _msgQueueDmn.NoticeStuModify(request.Data.QueueIds, request.AppId, NoticeStuEnum.Read);
            return new BusResult<bool> { code = ResponseResultCode.SUCCESS, Data = msgModify };
        }

    }
}
