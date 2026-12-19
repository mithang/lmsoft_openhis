using HIS.SSO.Domain.Entity.SysManage;
using HIS.SSO.Domain.IDomainServices;
using HIS.SSO.Domain.Model.SysManage;
using HIS.SSO.Domain.ValueObjects.SysManage;
using Mapster;
using Microsoft.AspNetCore.Mvc;
using NewtouchHIS.Base.Domain;
using NewtouchHIS.Base.Domain.Entity;
using NewtouchHIS.Base.Domain.Entity.SysManage;
using NewtouchHIS.Base.Domain.IDomainService;
using NewtouchHIS.Base.Domain.Model;
using NewtouchHIS.Base.Domain.Organize;
using NewtouchHIS.Base.Domain.ValueObjects;
using NewtouchHIS.Lib.Base;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.DataBaseSvr;
using SqlSugar;
using static NewtouchHIS.Lib.Base.BaseEnum;

namespace HIS.BaseAPI.Controllers
{
    /// <summary>
    /// dot-142: endpoint quản trị SSO cho cổng Next.js web-sso, bọc đúng domain
    /// service + logic của controller web .NET SSO gốc (HomeController,
    /// SysManage/Common+Notice+SysModule+SysRole+UserController và các base
    /// SysNoticeBase/SysModuleBase/SystemBase trong Framework.Web) để gỡ web
    /// .NET mà không đổi dữ liệu/logic. JWT-gated bởi AuthorizeFilter toàn cục
    /// như mọi endpoint BaseAPI; danh tính (userCode/userId/organizeId...) do
    /// BFF Next.js điền từ session server-side sau đăng nhập SSO, không nhận
    /// từ browser. Kiến trúc đăng nhập (SSO 5208 + CheckPwd + Redis) không đổi.
    /// </summary>
    [Route("api/ssoadmin")]
    [ApiController]
    public class SsoAdminController : ControllerBase
    {
        private readonly IShortcutMenuDmnService _shortcutMenu;
        private readonly ISysUserStaffDutyDmnService _staffDuty;
        private readonly ISysOrgDmnService _sysOrg;
        private readonly IMsgQueueDmnService _msgQueue;
        private readonly ISysModuleDmnService _sysModule;
        private readonly ISysConfigDmnService _sysConfig;
        private readonly IRoleAuthorizeApp _roleAuthorize;
        private readonly ISysRoleDmnService _sysRole;
        private readonly IUserRoleAuthDmnService _userRoleAuth;
        private readonly ISysUserDmnService _sysUser;
        private readonly ISysDepartmentDmnService _sysDepartment;

        public SsoAdminController(
            IShortcutMenuDmnService shortcutMenu,
            ISysUserStaffDutyDmnService staffDuty,
            ISysOrgDmnService sysOrg,
            IMsgQueueDmnService msgQueue,
            ISysModuleDmnService sysModule,
            ISysConfigDmnService sysConfig,
            IRoleAuthorizeApp roleAuthorize,
            ISysRoleDmnService sysRole,
            IUserRoleAuthDmnService userRoleAuth,
            ISysUserDmnService sysUser,
            ISysDepartmentDmnService sysDepartment)
        {
            _shortcutMenu = shortcutMenu;
            _staffDuty = staffDuty;
            _sysOrg = sysOrg;
            _msgQueue = msgQueue;
            _sysModule = sysModule;
            _sysConfig = sysConfig;
            _roleAuthorize = roleAuthorize;
            _sysRole = sysRole;
            _userRoleAuth = userRoleAuth;
            _sysUser = sysUser;
            _sysDepartment = sysDepartment;
            // SSO web cấu hình MainDB=UnionDb còn BaseAPI MainDB=BaseDb: 4
            // service dưới đây dùng MainDB làm Context nên phải ép UnionDb để
            // dữ liệu giống hệt controller SSO gốc (vai trò/menu/quyền ở
            // Newtouch_Union). Service scoped theo request nên không ảnh
            // hưởng endpoint BaseAPI khác.
            _sysRole.UseDb("UnionDb");
            _userRoleAuth.UseDb("UnionDb");
            _sysModule.UseDb("UnionDb");
            _sysConfig.UseDb("UnionDb");
        }

        private static BusResult<T> Ok<T>(T data) =>
            new BusResult<T> { code = ResponseResultCode.SUCCESS, Data = data };
        private static BusResult<T> Fail<T>(string msg) =>
            new BusResult<T> { code = ResponseResultCode.FAIL, msg = msg };

        #region Home (HomeController bàn làm việc)

        /// <summary>Home/GetShortcutMenuList — menu phím tắt của user, lọc keyword theo MenuName.</summary>
        [HttpPost, Route("GetShortcutMenuList")]
        public async Task<BusResult<List<SysShortcutMenuEntity>>> GetShortcutMenuList(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var data = await _shortcutMenu.GetShortcutMenuList(q.userCode, request.OrganizeId);
            if (!string.IsNullOrWhiteSpace(q.keyword))
            {
                data = data.Where(p => p.MenuName.Contains(q.keyword)).ToList();
            }
            return Ok(data);
        }

        /// <summary>Home/SaveShortcutMenu — lưu/ghim menu phím tắt (logic gốc, trừ tra AppId theo host config của web SSO: BFF truyền thẳng AppId).</summary>
        [HttpPost, Route("SaveShortcutMenu")]
        public async Task<BusResult<string>> SaveShortcutMenu(Request<ShortcutSaveQuery> request)
        {
            var q = request.Data ?? new ShortcutSaveQuery();
            if (string.IsNullOrWhiteSpace(q.returnUrl))
            {
                return Fail<string>("Thao tác thất bại. Lỗi dữ liệu");
            }
            // DTO riêng vì ShorcutMenuModel có [Required] MenuUrl/OrganizeId/
            // CreatorCode mà controller gốc tự điền sau model binding — qua
            // [ApiController] validation chạy trước action nên phải điền ở đây.
            var model = new ShorcutMenuModel
            {
                MenuName = q.MenuName,
                returnUrl = q.returnUrl,
                AppId = q.AppId,
                host = q.host,
                access_token = q.access_token,
                OrganizeId = request.OrganizeId,
                CreatorCode = q.userCode,
                MenuUrl = q.returnUrl,
            };
            var data = await _shortcutMenu.SaveShortcutMenu(model);
            return data != null && data.code == ResponseResultCode.SUCCESS
                ? Ok("Thao tác thành công")
                : Fail<string>($"{data?.msg}");
        }

        /// <summary>Home/GetUserDutyList — vị trí đăng nhập (tollman/Doctor/Nurse) của nhân viên.</summary>
        [HttpPost, Route("GetUserDutyList")]
        public async Task<BusResult<List<DutyOption>>> GetUserDutyList(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var list = await _staffDuty.GetStaffDutyListByOrganizeId(request.OrganizeId, q.staffId);
            var dutyList = list
                .Where(p => p.StaffId != null && (p.DutyCode == "tollman" || p.DutyCode == "Doctor" || p.DutyCode == "Nurse"))
                .Select(p => new DutyOption { id = p.DutyCode, text = p.DutyName })
                .ToList();
            return Ok(dutyList);
        }

        /// <summary>Home/GetDutyTotalList — thống kê theo vai trò + dòng Tổng cộng như gốc.</summary>
        [HttpPost, Route("GetDutyTotalList")]
        public async Task<BusResult<List<HomeDataTotalVo>>> GetDutyTotalList(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var data = await _shortcutMenu.GetDutyTotalList(q.dutycode, q.tjrq ?? DateTime.Now, q.userCode, request.OrganizeId, q.isHospAdministrator);
            if (q.dutycode == "tollman" || q.dutycode == "Doctor")
            {
                data.Add(new HomeDataTotalVo
                {
                    brxz = "Tổng cộng",
                    ghrc = data.Sum(p => p.ghrc),
                    thrc = data.Sum(p => p.thrc),
                    jsje = data.Sum(p => p.jsje),
                    tfje = data.Sum(p => p.tfje)
                });
            }
            else if (q.dutycode == "Nurse")
            {
                data.Add(new HomeDataTotalVo
                {
                    brxz = "Tổng cộng",
                    yrqrc = data.Sum(p => p.yrqrc),
                    wrqrc = data.Sum(p => p.wrqrc),
                    zcw = data.Select(p => p.zcw).FirstOrDefault(),
                    sycw = data.Select(p => p.sycw).FirstOrDefault(),
                    jrcqrc = data.Sum(p => p.jrcqrc),
                    jrwcqrc = data.Sum(p => p.jrwcqrc),
                });
            }
            return Ok(data);
        }

        #endregion

        #region Common (SysManage/CommonController)

        /// <summary>Common/GetOrgTreeSelectJson — cây tổ chức 2 cấp như gốc.</summary>
        [HttpPost, Route("GetOrgTreeSelectJson")]
        public async Task<BusResult<List<TreeSelectCModel>>> GetOrgTreeSelectJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var orgId = string.IsNullOrWhiteSpace(q.orgId) ? request.OrganizeId : q.orgId;
            var data = await _sysOrg.GetOrganizeTree(orgId);
            var treeList = data.Where(p => string.IsNullOrWhiteSpace(p.ParentId)).Select(p => new TreeSelectCModel
            {
                id = p.OrganizeId,
                text = p.Name
            }).ToList();
            if (treeList == null || treeList.Count == 0)
            {
                treeList = data.Select(p => new TreeSelectCModel
                {
                    id = p.OrganizeId,
                    text = p.Name
                }).ToList();
            }
            else
            {
                foreach (var item in treeList)
                {
                    item.children = data.Where(p => p.ParentId == item.id).Select(p => new TreeSelectCModel
                    {
                        id = p.OrganizeId,
                        text = p.Name
                    }).ToList();
                }
            }
            return Ok(treeList);
        }

        #endregion

        #region Notice (SysNoticeBaseController)

        /// <summary>Notice/GetNoticeList — mặc định UnSend 12 tháng; msgtype 1=nhận, 2=đã gửi (logic gốc).</summary>
        [HttpPost, Route("GetNoticeList")]
        public async Task<BusResult<PageResponseRow<List<MsgNoticeQueueQueryRspoVO>>>> GetNoticeList(Request<NoticeListQuery> request)
        {
            var q = request.Data ?? new NoticeListQuery();
            var page = q.page ?? new OLPagination<MsgNoticeQueueQueryVO>();
            if (page.queryParams == null)
            {
                page.queryParams = new MsgNoticeQueueQueryVO
                {
                    OrganizeId = request.OrganizeId,
                    NoticeStu = (int)NoticeStuEnum.UnSend,
                    ksrq = DateTime.Now.AddMonths(-12)
                };
            }
            if (page.queryParams.msgtype == 1)
            {
                page.queryParams.Recipient = q.userCode;
            }
            else if (page.queryParams.msgtype == 2)
            {
                page.queryParams.SendFrom = q.userCode;
            }
            page.queryParams.OrganizeId = request.OrganizeId;
            var data = await _msgQueue.NoticeQueryPage(page, "");
            return Ok(data);
        }

        /// <summary>Notice/NoticeStuRead — đánh dấu đã đọc.</summary>
        [HttpPost, Route("NoticeStuRead")]
        public async Task<BusResult<string>> NoticeStuRead(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            if (!string.IsNullOrEmpty(q.keyValue))
            {
                var result = await _msgQueue.NoticeStuModify(q.keyValue, q.userCode, NoticeStuEnum.Read);
                if (result)
                {
                    return Ok("Tin nhắn đã đọc");
                }
            }
            return Fail<string>("Xử lý tác vụ đánh dấu tin nhắn đã đọc thất bại");
        }

        #endregion

        #region SysModule (SysModuleController + SysModuleBaseController)

        /// <summary>SysModule/GetPermissionTree — cây quyền menu+nút, checkstate theo role.</summary>
        [HttpPost, Route("GetPermissionTree")]
        public async Task<BusResult<List<TreeViewModel>>> GetPermissionTree(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var moduledata = await _sysModule.GetEntitybyorgId(request.OrganizeId);
            var authorizedata = new List<SysRoleAuthorizeEntity>();
            if (!string.IsNullOrEmpty(q.roleId))
            {
                authorizedata = await _roleAuthorize.GetValidList(q.roleId);
            }
            var treeList = new List<TreeViewModel>();
            foreach (SysModuleEntity item in moduledata)
            {
                treeList.Add(new TreeViewModel
                {
                    id = item.Id,
                    text = item.Name,
                    value = item.Code,
                    parentId = item.ParentId,
                    isexpand = true,
                    complete = true,
                    showcheck = true,
                    checkstate = authorizedata.Count(t => t.ItemId == item.Id),
                    hasChildren = true,
                    img = item.Icon == "" ? "" : item.Icon,
                });
            }
            return Ok(treeList);
        }

        /// <summary>SysModule/GetBsTreeSelectJson + GetTreeSelectJson — cây chọn menu cha (AppId His.SSO như web gốc).</summary>
        [HttpPost, Route("GetMenuTreeSelectJson")]
        public async Task<BusResult<List<TreeSelectModel>>> GetMenuTreeSelectJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var tree = new List<TreeSelectModel>();
            var data = await _sysConfig.GetMenuListbyAppId(request.OrganizeId, "His.SSO", q.userId, true, q.withSystemMenu ?? true);
            if (data == null || data.Count == 0)
            {
                return Ok(tree);
            }
            tree = (q.justTop ?? true)
                ? data.Where(p => string.IsNullOrWhiteSpace(p.ParentId))
                    .Select(m => new TreeSelectModel { id = m.Id, text = m.Name, parentId = m.ParentId }).ToList()
                : data.Select(m => new TreeSelectModel { id = m.Id, text = m.Name, parentId = m.ParentId }).ToList();
            return Ok(tree);
        }

        /// <summary>SysModule/GetAppMenuTreeGridJson — menu của app khác + cờ IsSync so với menu hệ thống này.</summary>
        [HttpPost, Route("GetAppMenuTreeGridJson")]
        public async Task<BusResult<List<SysModuleExtendVO>>> GetAppMenuTreeGridJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            if (string.IsNullOrWhiteSpace(q.menuAppId))
            {
                return Ok(new List<SysModuleExtendVO>());
            }
            var appMenuData = await _sysConfig.GetMenuListbyAppId(request.OrganizeId, q.menuAppId, q.userId, q.validLimit ?? true);
            if (appMenuData == null || appMenuData.Count == 0)
            {
                return Ok(new List<SysModuleExtendVO>());
            }
            var thisSysMenu = await _sysConfig.GetMenuList(request.OrganizeId, q.roleIdList ?? new List<string>(), q.isRoot, q.isAdministrator, q.userId, q.validLimit ?? true);
            var appMenuList = appMenuData.GroupJoin(thisSysMenu, a => new { a.Name, a.UrlAddress }, b => new { b.Name, b.UrlAddress }, (a, c) => new SysModuleExtendVO
            {
                Id = a.Id,
                Name = a.Name,
                Icon = a.Icon,
                zt = a.zt,
                UrlAddress = a.UrlAddress,
                px = a.px,
                Description = a.Description,
                ParentId = a.ParentId,
                OrganizeId = a.OrganizeId,
                IsSync = c.Select(ac => ac.Id).Count() > 0,
                CustomOrder = string.IsNullOrEmpty(a.ParentId) ? a.Id.Replace("-", "") + "0" : a.ParentId.Replace("-", "") + "1" + a.px
            }).ToList();
            if (!(q.showSync ?? false))
            {
                appMenuList = appMenuList.Where(p => p.IsSync == false).ToList();
            }
            return Ok(appMenuList);
        }

        /// <summary>SysModule/GetTreeGridJson — lưới menu hệ thống này (nhánh root + non-root như gốc).</summary>
        [HttpPost, Route("GetTreeGridJson")]
        public async Task<BusResult<List<SysModuleEntity>>> GetTreeGridJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            if (q.isRoot)
            {
                var rootMenu = await _sysConfig.GetMenuListbyAppId(request.OrganizeId, "His.SSO", q.userId, false, false);
                return Ok(rootMenu?.Adapt<List<SysModuleEntity>>() ?? new List<SysModuleEntity>());
            }
            var data = await _sysConfig.GetMenuList(request.OrganizeId, q.roleIdList ?? new List<string>(), q.isRoot, q.isAdministrator, q.userId, q.validLimit ?? false);
            if (data == null || data.Count == 0)
            {
                return Ok(new List<SysModuleEntity>());
            }
            if (!string.IsNullOrWhiteSpace(q.keyword))
            {
                data = data.Where(p => p.Name.Contains(q.keyword)).ToList();
            }
            return Ok(data);
        }

        /// <summary>SysModule/GetFormJson — chi tiết 1 menu.</summary>
        [HttpPost, Route("GetMenuFormJson")]
        public async Task<BusResult<SysModuleEntity>> GetMenuFormJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var data = await _sysModule.GetEntity(q.keyValue);
            return data == null ? Fail<SysModuleEntity>("Không tìm thấy menu") : Ok(data);
        }

        /// <summary>SysModule/SubmitForm — thêm/sửa menu (kiểm tra quyền tổ chức như gốc).</summary>
        [HttpPost, Route("SubmitMenuForm")]
        public async Task<BusResult<string>> SubmitMenuForm(Request<MenuSubmitQuery> request)
        {
            var q = request.Data ?? new MenuSubmitQuery();
            var moduleEntity = q.module ?? new SysModuleVO();
            if (string.IsNullOrEmpty(q.keyValue))
            {
                if (!q.isRoot && !q.isAdministrator)
                {
                    if (string.IsNullOrEmpty(request.OrganizeId))
                    {
                        return Fail<string>("Thao tác thất bại.");
                    }
                    moduleEntity.OrganizeId = request.OrganizeId;
                }
            }
            else
            {
                if (request.OrganizeId != ConfigInitHelper.SysConfig.Top_OrganizeId
                    && request.OrganizeId != moduleEntity.OrganizeId)
                {
                    return Fail<string>("Thao tác thất bại. Lỗi dữ liệu");
                }
                moduleEntity.Id = moduleEntity.Id ?? q.keyValue;
            }
            moduleEntity.zt = moduleEntity.zt == "true" ? "1" : "0";
            var vo = moduleEntity.Adapt<SysModuleVO>();
            var response = string.IsNullOrEmpty(q.keyValue)
                ? await _sysModule.AddEntity(vo, q.userCode, request.OrganizeId)
                : await _sysModule.UpdateEntity(vo, q.userCode, request.OrganizeId);
            return response != null && response.code == ResponseResultCode.SUCCESS
                ? Ok(string.IsNullOrWhiteSpace(response.Data) ? "Thao tác thành công" : response.Data)
                : Fail<string>($"{response?.msg}({moduleEntity.Name})");
        }

        /// <summary>SysModule/DeleteForm — xóa menu.</summary>
        [HttpPost, Route("DeleteMenuForm")]
        public async Task<BusResult<string>> DeleteMenuForm(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            if (string.IsNullOrEmpty(q.keyValue))
            {
                return Fail<string>("Thông tin menu bất thường, vui lòng tải lại và thử lại");
            }
            var response = await _sysModule.DelEntity(q.keyValue, q.userCode, request.OrganizeId);
            return response != null && response.code == ResponseResultCode.SUCCESS
                ? Ok("Thao tác thành công")
                : Fail<string>($"{response?.msg}");
        }

        /// <summary>SysModule/SubmitMenuSync — đồng bộ menu từ app khác (logic gốc nguyên vẹn).</summary>
        [HttpPost, Route("SubmitMenuSync")]
        public async Task<BusResult<string>> SubmitMenuSync(Request<MenuSyncQuery> request)
        {
            var q = request.Data ?? new MenuSyncQuery();
            var list = q.list ?? new List<SysModuleExtendVO>();
            // dot-479: list rỗng thì AddRange không ghi dòng nào nhưng vẫn
            // trả SUCCESS (silent success, lại còn tạo menu cha mồ côi ở
            // dưới). UI đã disable nút khi chưa chọn; API fail rõ tại đây,
            // trước mọi side-effect.
            if (list.Count == 0)
            {
                return Fail<string>("Chưa chọn menu để đồng bộ");
            }
            SysModuleEntity? parentEty = new SysModuleEntity();
            if (!string.IsNullOrWhiteSpace(q.parentMenuId))
            {
                parentEty = await _sysModule.GetEntity(q.parentMenuId);
            }
            if (!string.IsNullOrWhiteSpace(q.parentMenu) && (parentEty == null || string.IsNullOrWhiteSpace(q.parentMenuId)))
            {
                var addParentResp = await _sysModule.AddEntity(new SysModuleVO
                {
                    Name = q.parentMenu,
                    Target = "expand",
                    OrganizeId = request.OrganizeId,
                    Icon = "fa fa-laptop",
                }, q.userCode, request.OrganizeId);
                if (addParentResp == null || addParentResp.code != ResponseResultCode.SUCCESS || addParentResp?.Data == null)
                {
                    return Fail<string>($"Thêm menu cha thất bại: {addParentResp?.msg}|{addParentResp?.Data}");
                }
                q.parentMenuId = addParentResp.Data;
            }
            var selectedParentMenu = list.Where(p => !string.IsNullOrWhiteSpace(p.ParentId))?.Select(p => p.ParentId).Distinct().ToList();
            if (selectedParentMenu != null)
            {
                var parentExists = list.Where(p => selectedParentMenu.Contains(p.Id)).ToList();
                if (selectedParentMenu.Count != parentExists.Count && string.IsNullOrWhiteSpace(q.parentMenuId))
                {
                    return Fail<string>("Vui lòng chọn menu cha");
                }
            }
            list.ForEach(p =>
            {
                p.AppId = string.IsNullOrWhiteSpace(p.ParentId) ? null : q.fromAppId;
            });
            var result = await _sysModule.AddRange(list.Adapt<List<SysModuleVO>>(), q.userCode, request.OrganizeId, q.parentMenuId);
            return result.code != ResponseResultCode.SUCCESS
                ? Fail<string>($"Thao tác thất bại: {result.msg}")
                : Ok("Thao tác thành công");
        }

        #endregion

        #region SysRole (SysManage/SysRoleController)

        /// <summary>SysRole/GetRoleList — cây vai trò + selected theo user.</summary>
        [HttpPost, Route("GetRoleList")]
        public async Task<BusResult<List<RoleTreeNode>>> GetRoleList(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var orgId = string.IsNullOrWhiteSpace(q.orgId) ? request.OrganizeId : q.orgId;
            var roleList = await _sysRole.GetRoleList(orgId);
            if (roleList == null || roleList.Count == 0)
            {
                return Ok(new List<RoleTreeNode>());
            }
            var userRoles = (await _sysRole.GetUserRoleList(q.userId, orgId))!.Select(p => p.Id).ToList();
            var treeList = roleList.Select(x =>
            {
                var isSelected = userRoles.Any(y => y == x.Id);
                return new RoleTreeNode
                {
                    id = x.Id,
                    href = x.Id,
                    text = x.Name,
                    code = x.Code,
                    selected = isSelected,
                    showcheck = true,
                    checkstate = isSelected ? 1 : 0
                };
            }).ToList();
            return Ok(treeList);
        }

        /// <summary>SysRole/GetGridJson — lưới vai trò, lọc keyword + phân trang tại controller như gốc (FA-001).</summary>
        [HttpPost, Route("GetRoleGridJson")]
        public async Task<BusResult<RoleGridResult>> GetRoleGridJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var organizeId = string.IsNullOrWhiteSpace(q.orgId) ? request.OrganizeId : q.orgId;
            if (string.IsNullOrWhiteSpace(organizeId))
            {
                return Fail<RoleGridResult>("Thiếu Id tổ chức");
            }
            var list = await _sysRole.GetPagintionList(organizeId, q.keyword) ?? new List<SysRoleEntity>();
            if (!string.IsNullOrWhiteSpace(q.keyword))
            {
                list = list.Where(p => (p.Name != null && p.Name.Contains(q.keyword, StringComparison.OrdinalIgnoreCase))
                    || (p.Code != null && p.Code.Contains(q.keyword, StringComparison.OrdinalIgnoreCase))).ToList();
            }
            var records = list.Count;
            var rows = list;
            if (q.page.HasValue && q.rows.HasValue && q.page.Value > 0 && q.rows.Value > 0)
            {
                rows = list.Skip((q.page.Value - 1) * q.rows.Value).Take(q.rows.Value).ToList();
            }
            return Ok(new RoleGridResult
            {
                rows = rows,
                records = records,
                page = q.page,
                total = q.rows.HasValue && q.rows.Value > 0 ? (int)Math.Ceiling(records / (double)q.rows.Value) : 1,
            });
        }

        /// <summary>SysRole/GetFormJson — chi tiết vai trò.</summary>
        [HttpPost, Route("GetRoleFormJson")]
        public async Task<BusResult<SysRoleEntity>> GetRoleFormJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            if (string.IsNullOrWhiteSpace(q.keyValue))
            {
                return Fail<SysRoleEntity>("Thiếu Id vai trò");
            }
            var data = await _sysRole.GetForm(q.keyValue);
            return data == null ? Fail<SysRoleEntity>("Không tìm thấy vai trò") : Ok(data);
        }

        /// <summary>SysRole/SubmitForm — thêm/sửa vai trò + quyền (permissionIds).</summary>
        [HttpPost, Route("SubmitRoleForm")]
        public async Task<BusResult<string>> SubmitRoleForm(Request<RoleSubmitQuery> request)
        {
            var q = request.Data ?? new RoleSubmitQuery();
            // DTO riêng vì SysRoleEntity có [Required]/độ dài zt mà controller
            // gốc tự điền (Id/OrganizeId/CreatorCode/zt) sau model binding.
            var input = q.role ?? new RoleInput();
            var roleEntity = new SysRoleEntity
            {
                Name = input.Name,
                Code = input.Code,
                Description = input.Description,
                px = input.px,
                zt = input.zt,
                OrganizeId = input.OrganizeId,
            };
            roleEntity.zt = roleEntity.zt == "true" ? "1" : "0";
            if (!string.IsNullOrEmpty(q.keyValue))
            {
                roleEntity.ModifiedEntity(request.OrganizeId, q.userCode, true);
                roleEntity.Id = q.keyValue;
            }
            else
            {
                roleEntity.NewEntity(request.OrganizeId, q.userCode);
                roleEntity.Id = Guid.NewGuid().ToString();
            }
            var roleAuthorizeEntityList = new List<SysRoleAuthorizeEntity>();
            if (!string.IsNullOrEmpty(q.permissionIds))
            {
                foreach (var itemId in q.permissionIds.Split(','))
                {
                    var roleAuthorizeEntity = new SysRoleAuthorizeEntity();
                    roleAuthorizeEntity.NewEntity(q.userCode);
                    roleAuthorizeEntity.Id = Guid.NewGuid().ToString();
                    roleAuthorizeEntity.RoleId = roleEntity.Id;
                    roleAuthorizeEntity.ItemId = itemId.ToString();
                    roleAuthorizeEntity.zt = "1";
                    roleAuthorizeEntityList.Add(roleAuthorizeEntity);
                }
            }
            await _sysRole.SubmitForm(roleEntity, roleAuthorizeEntityList, q.keyValue, q.userCode, request.OrganizeId);
            return Ok(roleEntity.Id);
        }

        /// <summary>SysRole/submitRoleUser — lưu quan hệ vai trò - người dùng.</summary>
        [HttpPost, Route("SubmitRoleUser")]
        public async Task<BusResult<string>> SubmitRoleUser(Request<RoleUserQuery> request)
        {
            var q = request.Data ?? new RoleUserQuery();
            // dot-479: submitRoleUser guard `roleEntity == null` là guard
            // chết (GetByWhere trả [] chứ không null) — roleId ma + userList
            // rỗng thì không ghi dòng nào vẫn Ok, userList có phần tử thì
            // roleEntity[0] ném IndexOutOfRange. Kiểm tra role tồn tại tại
            // controller (GetForm cùng UnionDb, không lọc zt như domain).
            // userList rỗng + role thật = gỡ hết người dùng, vẫn Ok như cũ.
            if (string.IsNullOrWhiteSpace(q.roleId) || await _sysRole.GetForm(q.roleId) == null)
            {
                return Fail<string>("Không tìm thấy vai trò");
            }
            await _userRoleAuth.submitRoleUser(q.roleId, q.userList ?? new List<FirstSecond>(), q.userCode);
            return Ok("Thao tác thành công");
        }

        /// <summary>SysRole/DeleteForm — xóa vai trò.</summary>
        [HttpPost, Route("DeleteRoleForm")]
        public async Task<BusResult<string>> DeleteRoleForm(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            // dot-479: keyValue trống fail rõ như DeleteMenuForm cùng file,
            // thay vì dựa vào exception của domain (code ERROR). Role không
            // tồn tại / mã Administrator domain vẫn throw như cũ.
            if (string.IsNullOrWhiteSpace(q.keyValue))
            {
                return Fail<string>("Thông tin vai trò bất thường, vui lòng tải lại và thử lại");
            }
            await _sysRole.DeleteForm(q.keyValue);
            return Ok("Xóa thành công.");
        }

        #endregion

        #region User (SysManage/UserController)

        /// <summary>User/GetPagintionGridJson — danh sách nhân viên/người dùng theo tổ chức (gốc).</summary>
        [HttpPost, Route("GetUserGridJson")]
        public async Task<BusResult<List<SysUserOrgandDmtVO>>> GetUserGridJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var data = await _sysUser.GetSatffVOListByOrgorKeyvalue(request.OrganizeId, q.keyValue);
            return Ok(data);
        }

        /// <summary>User/GetSysUserSelectorTree — cây tổ chức+khoa+người dùng, checkstate theo vai trò (logic gốc nguyên vẹn, trả mảng phẳng parentId).</summary>
        [HttpPost, Route("GetSysUserSelectorTree")]
        public async Task<BusResult<List<TreeViewModel>>> GetSysUserSelectorTree(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var organizeId = string.IsNullOrWhiteSpace(q.orgId) ? request.OrganizeId : q.orgId;
            var isShowEmpty = q.isShowEmpty ?? false;
            var isExpand = q.isExpand ?? true;
            var isContansChildOrg = q.isContansChildOrg ?? true;
            var organizedata = await _sysOrg.GetOrganizeTree(organizeId);
            if (!isContansChildOrg)
            {
                organizedata = organizedata.Where(p => p.OrganizeId == organizeId).ToList();
            }
            var treeList = new List<TreeViewModel>();
            foreach (SysOrgVo orgItem in organizedata)
            {
                var orgDetpData = await _sysDepartment.GetListByOrg(orgItem.OrganizeId);
                var orgUserStaffData = await _sysUser.GetSatffVOListByOrg(orgItem.OrganizeId, q.topOrganizeId);
                foreach (SysDepartmentEntity deptItem in orgDetpData)
                {
                    var deptUserStaffData = orgUserStaffData.Where(p => p.DepartmentCode == deptItem.Code).ToList();
                    foreach (SysUserStaffVO userStaffVO in deptUserStaffData)
                    {
                        treeList.Add(new TreeViewModel
                        {
                            id = userStaffVO.StaffId,
                            text = userStaffVO.Name,
                            value = userStaffVO.UserId,
                            parentId = deptItem.Id,
                            Code = userStaffVO.UserCode,
                            hasChildren = false,
                            showcheck = true,
                            checkstate = 0,
                            Ex3 = orgItem.OrganizeId,
                        });
                    }
                    treeList.Add(new TreeViewModel
                    {
                        id = deptItem.Id,
                        text = deptItem.Name,
                        value = deptItem.Code,
                        parentId = deptItem.ParentId == null ? orgItem.OrganizeId : deptItem.ParentId,
                        isexpand = isExpand,
                        complete = true,
                        showcheck = false,
                        hasChildren = true,
                    });
                }
                treeList.Add(new TreeViewModel
                {
                    id = orgItem.OrganizeId,
                    text = orgItem.Name,
                    value = orgItem.Code,
                    parentId = orgItem.OrganizeId == organizeId ? null : orgItem.ParentId,
                    isexpand = true,
                    complete = true,
                    showcheck = false,
                    hasChildren = orgDetpData.Count > 0 || orgUserStaffData.Count > 0 || organizedata.Any(p => p.ParentId == orgItem.OrganizeId),
                });
            }
            IList<FirstSecond> checkedUserList = null;
            if (q.from == "rolerelatioinuser" && !string.IsNullOrWhiteSpace(q.keyValue))
            {
                checkedUserList = await _userRoleAuth.GetCurUserIdListByRoleId(q.keyValue);
            }
            if (checkedUserList != null && checkedUserList.Count > 0)
            {
                foreach (var treeItem in treeList)
                {
                    if (treeItem.showcheck && checkedUserList.Any(p => p.First == treeItem.value && p.Second == treeItem.Ex3))
                    {
                        treeItem.checkstate = 1;
                        var thisParentNode = treeList.Where(p => p.id == treeItem.parentId).FirstOrDefault();
                        if (thisParentNode != null)
                        {
                            thisParentNode.isexpand = true;
                        }
                    }
                }
            }
            if (!isShowEmpty)
            {
                var count = 1;
                while (count > 0)
                {
                    count = treeList.RemoveAll(p => !p.showcheck && !p.hasChildren);
                    treeList.RemoveAll(p => !p.showcheck && !treeList.Any(sub => sub.parentId == p.id));
                }
            }
            return Ok(treeList);
        }

        /// <summary>User/UpdateUserRole — cập nhật vai trò của người dùng.</summary>
        [HttpPost, Route("UpdateUserRole")]
        public async Task<BusResult<string>> UpdateUserRole(Request<UserRoleQuery> request)
        {
            var q = request.Data ?? new UserRoleQuery();
            var result = await _userRoleAuth.UpdateUserRole(q.keyValue, q.organizeId ?? request.OrganizeId, q.roleList ?? new List<string>(), q.userCode);
            return result
                ? Ok("Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)")
                : Fail<string>("Thao tác thất bại");
        }

        #endregion

        #region SysLog (SystemManage/SysLog grid gốc)

        /// <summary>
        /// dot-162: lưới nhật ký hệ thống Sys_Log (BaseDb) — cột lưới gốc
        /// Id/Date/Account/NickName/ModuleName/Type/IPAddress/Description,
        /// sort Date desc, keyword lọc Account, phân trang {rows,total,
        /// page,records} như GetRoleGridJson. Auth JWT toàn cục như mọi
        /// endpoint ssoadmin.
        ///
        /// SCHEMA THẬT (verify qua code entity): Sys_Log KHÔNG có cột
        /// OrganizeId — entity SysUserLoginLog (Center Base.Domain) khai
        /// OrganizeId nhưng SysUserVDmnService ghi rõ insert cả entity sẽ
        /// lỗi "Invalid column name 'OrganizeId'"; cột tổ chức thật là
        /// TopOrganizeId (SysLogEntity Base.Infrastructure cũng chỉ có
        /// TopOrganizeId). Vì vậy select cột tường minh (không OrganizeId)
        /// và lọc TopOrganizeId = tổ chức session (Data.topOrganizeId do
        /// BFF điền, fallback envelope OrganizeId — BFF đặt cả hai bằng
        /// topOrganizeId của session). Thiếu org -> FAIL rõ, không trả
        /// log toàn hệ thống.
        /// </summary>
        [HttpPost, Route("GetSysLogGridJson")]
        public async Task<BusResult<SysLogGridResult>> GetSysLogGridJson(Request<SsoAdminQuery> request)
        {
            var q = request.Data ?? new SsoAdminQuery();
            var topOrgId = !string.IsNullOrWhiteSpace(q.topOrganizeId) ? q.topOrganizeId.Trim()
                : request.OrganizeId?.Trim();
            if (string.IsNullOrWhiteSpace(topOrgId))
            {
                return Fail<SysLogGridResult>("Thiếu Id tổ chức cấp cao nhất (TopOrganizeId) của phiên đăng nhập");
            }
            var page = q.page.HasValue && q.page.Value > 0 ? q.page.Value : 1;
            var rows = q.rows.HasValue && q.rows.Value > 0 ? Math.Min(q.rows.Value, 100) : 20;
            var kw = (q.keyword ?? "").Trim();
            // Escape ký tự đặc biệt LIKE để keyword là chuỗi thường.
            var like = "%" + kw.Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]") + "%";
            var db = SqlSugarDbContext.Db.GetConnection("BaseDb");
            const string where = "where TopOrganizeId=@topOrg and (@kw='' or Account like @like)";
            var records = await db.Ado.GetIntAsync(
                $"select count(1) from Sys_Log with(nolock) {where}",
                new SugarParameter("@topOrg", topOrgId),
                new SugarParameter("@kw", kw),
                new SugarParameter("@like", like));
            var list = await db.Ado.SqlQueryAsync<SysLogRow>(
                $@"select Id,TopOrganizeId,Date,Account,NickName,Type,IPAddress,ModuleName,Result,Description,CreateTime
from Sys_Log with(nolock) {where}
order by Date desc, CreateTime desc
offset @offset rows fetch next @rows rows only",
                new SugarParameter("@topOrg", topOrgId),
                new SugarParameter("@kw", kw),
                new SugarParameter("@like", like),
                new SugarParameter("@offset", (page - 1) * rows),
                new SugarParameter("@rows", rows));
            return Ok(new SysLogGridResult
            {
                rows = list ?? new List<SysLogRow>(),
                records = records,
                page = page,
                total = (int)Math.Ceiling(records / (double)rows),
            });
        }

        #endregion
    }

    /// <summary>Tham số chung endpoint ssoadmin — danh tính do BFF điền từ session.</summary>
    public class SsoAdminQuery
    {
        public string? userCode { get; set; }
        public string? userId { get; set; }
        public string? staffId { get; set; }
        public string? topOrganizeId { get; set; }
        public string? orgId { get; set; }
        public string? keyword { get; set; }
        public string? keyValue { get; set; }
        public string? roleId { get; set; }
        public string? dutycode { get; set; }
        public DateTime? tjrq { get; set; }
        public bool isRoot { get; set; }
        public bool isAdministrator { get; set; }
        public bool isHospAdministrator { get; set; }
        public List<string>? roleIdList { get; set; }
        public string? menuAppId { get; set; }
        public bool? validLimit { get; set; }
        public bool? showSync { get; set; }
        public bool? justTop { get; set; }
        public bool? withSystemMenu { get; set; }
        public int? page { get; set; }
        public int? rows { get; set; }
        public string? from { get; set; }
        public bool? isShowEmpty { get; set; }
        public bool? isExpand { get; set; }
        public bool? isContansChildOrg { get; set; }
    }

    public class DutyOption
    {
        public string? id { get; set; }
        public string? text { get; set; }
    }

    public class NoticeListQuery
    {
        public string? userCode { get; set; }
        public OLPagination<MsgNoticeQueueQueryVO>? page { get; set; }
    }

    public class MenuSubmitQuery
    {
        public string? userCode { get; set; }
        public string? keyValue { get; set; }
        public bool isRoot { get; set; }
        public bool isAdministrator { get; set; }
        public SysModuleVO? module { get; set; }
    }

    public class MenuSyncQuery
    {
        public string? userCode { get; set; }
        public List<SysModuleExtendVO>? list { get; set; }
        public string? parentMenu { get; set; }
        public string? parentMenuId { get; set; }
        public string? fromAppId { get; set; }
    }

    public class RoleTreeNode
    {
        public string? id { get; set; }
        public string? href { get; set; }
        public string? text { get; set; }
        public string? code { get; set; }
        public bool selected { get; set; }
        public bool showcheck { get; set; }
        public int checkstate { get; set; }
    }

    public class RoleGridResult
    {
        public List<SysRoleEntity>? rows { get; set; }
        public int total { get; set; }
        public int? page { get; set; }
        public int records { get; set; }
    }

    /// <summary>dot-162: 1 dòng Sys_Log (cột thật, không OrganizeId).</summary>
    public class SysLogRow
    {
        public string? Id { get; set; }
        public string? TopOrganizeId { get; set; }
        public DateTime? Date { get; set; }
        public string? Account { get; set; }
        public string? NickName { get; set; }
        public string? Type { get; set; }
        public string? IPAddress { get; set; }
        public string? ModuleName { get; set; }
        public bool? Result { get; set; }
        public string? Description { get; set; }
        public DateTime CreateTime { get; set; }
    }

    public class SysLogGridResult
    {
        public List<SysLogRow>? rows { get; set; }
        public int total { get; set; }
        public int? page { get; set; }
        public int records { get; set; }
    }

    public class RoleSubmitQuery
    {
        public string? userCode { get; set; }
        public string? keyValue { get; set; }
        public string? permissionIds { get; set; }
        public RoleInput? role { get; set; }
    }

    public class RoleUserQuery
    {
        public string? userCode { get; set; }
        public string? roleId { get; set; }
        public List<FirstSecond>? userList { get; set; }
    }

    public class UserRoleQuery
    {
        public string? userCode { get; set; }
        public string? keyValue { get; set; }
        public string? organizeId { get; set; }
        public List<string>? roleList { get; set; }
    }
}

    public class ShortcutSaveQuery
    {
        public string? userCode { get; set; }
        public string? MenuName { get; set; }
        public string? returnUrl { get; set; }
        public string? AppId { get; set; }
        public string? host { get; set; }
        public string? access_token { get; set; }
    }

    public class RoleInput
    {
        public string? Name { get; set; }
        public string? Code { get; set; }
        public string? Description { get; set; }
        public int? px { get; set; }
        public string? zt { get; set; }
        public string? OrganizeId { get; set; }
    }
