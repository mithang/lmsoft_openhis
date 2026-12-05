using Microsoft.AspNetCore.Mvc;
using NewtouchHIS.Base.Domain.IDomainService;
using NewtouchHIS.Framework.Web.Controllers;
using NewtouchHIS.Framework.Web.Implementation;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Framework.Filter;
using Newtouch.Sett.Infrastructure;
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;

namespace Newtouch.Sett.Web.Controllers
{
    /// <summary>
    /// Home/Indexkhi tải mặc định nhận thêm tải của chậm lưu số dữ liệu
    /// </summary>
    public class ClientsDataController : ClientsDataBaseController
    {
        private readonly ISystemAppService _sysApp;

        public ClientsDataController(ISystemAppService systemApp, ISysConfigDmnService sysConfigDmn)
            : base(systemApp, sysConfigDmn)
        {
            _sysApp = systemApp;
        }

        [HttpGet]
        [HandlerAjaxOnly]
        public async Task<IActionResult> GetModuleDataJson()
        {
            var data = new
            {
                authorizeMenu = await this.GetMenuList(),
            };
            return Content(data.ToJson());
        }

        /// <summary>
        /// được lấy cùng bước của bộ phân
        /// </summary>
        [HttpGet]
        [HandlerAjaxOnly]
        public IActionResult GetClientsDataJson()
        {
            var data = new
            {
            };
            return Content(data.ToJson());
        }

        /// <summary>
        /// được lấy khác bước của bộ phân (enums the QC pages need: ApplyTypeEnum, ApplyStatusEnum)
        /// </summary>
        [HttpGet]
        [HandlerAjaxOnly]
        public async Task<IActionResult> GetAsyncClientsDataJson()
        {
            var data = new
            {
                itemDetails = this.GetItemDetailsList(),
                // K2-01: cash-pay method list. SSO/CIS populate SysForCashPayList
                // in their ClientsData; Sett never did, so every Sett view doing
                // $.each(top.clients.SysForCashPayList, ...) threw on load
                // (DischargeSettle/ConfirmForm proven 2/2 + stack). Null on
                // failure so the endpoint still answers; views guard with || [].
                SysForCashPayList = await GetSysForCashPayListSafeAsync(),
                // Sett area enums are added here by the area ports if their pages
                // call GetAsyncClientsDataJson (MRQC's ApplyType/ApplyStatus enums removed).
                // PayManage enums (Infrastructure ns, no clash with Domain enums).
                enums = new[]
                {
                    new { Type = "EnumTradeType", Items = EnumItems<EnumTradeType>() },
                    new { Type = "EnumRefundStatus", Items = EnumItems<EnumRefundStatus>() },
                },
            };
            return Content(data.ToJson());
        }

        private async Task<object> GetSysForCashPayListSafeAsync()
        {
            try
            {
                return await _sysApp.GetSysForCashPayAsync("");
            }
            catch
            {
                return null;
            }
        }

        private static List<object> EnumItems<T>() where T : Enum
        {
            var list = new List<object>();
            foreach (var value in Enum.GetValues(typeof(T)))
            {
                var field = typeof(T).GetField(value.ToString());
                var desc = field?.GetCustomAttribute<DescriptionAttribute>()?.Description ?? value.ToString();
                list.Add(new { Name = value.ToString(), Value = Convert.ToInt32(value), Desc = desc });
            }
            return list;
        }
    }
}
