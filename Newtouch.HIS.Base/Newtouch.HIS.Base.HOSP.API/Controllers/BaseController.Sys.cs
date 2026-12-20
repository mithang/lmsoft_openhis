using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.Entity.SystemManage;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IDomainServices.SystemManage;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.IRepository.SystemManage;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: tổ chức/khoa/chức vụ/vai trò/menu/ứng dụng/từ điển/
    /// dự án/đăng ký truy cập/báo cáo/hội chẩn/thư viện chung/đối chiếu
    /// (đọc). Organize_SubmitForm theo bản non-Areas HOSP (bắt buộc cơ sở
    /// cấp trên, TopOrganizeId = cấu hình) — không tạo tổ chức cấp cao nhất
    /// + admin mặc định như bản Areas/Base Web qua API này.</summary>
    public partial class BaseController
    {
        #region Organize (Tổ chức/cơ sở)

        [HttpPost("Organize_GetGridJson")]
        public ContentResult Organize_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysOrganizeRepository>().GetPagintionListByTopOrg(pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Organize_GetTreeSelectJson")]
        public ContentResult Organize_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysOrganizeRepository>().GetValidListByTopOrg(Constants.TopOrganizeId);
                return data.Select(item => Node(item.Id, item.Name, item.Id, item.ParentId)).ToList();
            });
        }

        [HttpPost("Organize_GetChildTreeSelectJson")]
        public ContentResult Organize_GetChildTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var orgId = FirstNonEmpty(P(r, "orgId"), Org(r));
                var data = Svc<ISysOrganizeRepository>().GetValidListByParentOrg(orgId);
                return data.Select(item => Node(item.Id, item.Name, item.Id,
                    item.Id == orgId ? null : item.ParentId)).ToList();
            });
        }

        [HttpPost("Organize_GetTreeGridJson")]
        public ContentResult Organize_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var topOrgId = Org(r);
                var data = Svc<ISysOrganizeRepository>().GetListByParentOrg(topOrgId);
                var keyword = Keyword(r);
                if (!string.IsNullOrEmpty(keyword))
                {
                    data = TreeFilter(data,
                        t => (t.Name != null && t.Name.IndexOf(keyword, StringComparison.OrdinalIgnoreCase) >= 0)
                            || (t.Code != null && t.Code.IndexOf(keyword, StringComparison.OrdinalIgnoreCase) >= 0),
                        t => t.Id, t => t.ParentId);
                }
                return data.Select(item =>
                {
                    item.AllowEdit = item.Id != topOrgId;
                    return TreeRow(item, item.Id, item.Id == topOrgId ? null : item.ParentId,
                        data.Any(t => t.ParentId == item.Id));
                }).ToList();
            });
        }

        [HttpPost("Organize_GetFormJson")]
        public ContentResult Organize_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysOrganizeRepository>().FindEntity(Key(r)));
        }

        [HttpPost("Organize_SubmitForm")]
        public ContentResult Organize_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysOrganizeRepository>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysOrganizeEntity>(r, old);
                if (!string.IsNullOrWhiteSpace(keyValue) && entity.ParentId == keyValue)
                    throw Fail("Chọn cơ sở cấp trên sai");
                if (string.IsNullOrWhiteSpace(entity.ParentId))
                    throw Fail("Vui lòng chọn cơ sở cấp trên");
                if (string.IsNullOrWhiteSpace(entity.Code))
                    throw Fail("Mã không được để trống");
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                entity.TopOrganizeId = Constants.TopOrganizeId;
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Organize_DeleteForm")]
        public ContentResult Organize_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn tổ chức cần xóa");
                // Gốc xóa cứng không kiểm tra; API chặn xóa tổ chức của
                // session/tổ chức cấp cao nhất và tổ chức còn cấp dưới.
                if (keyValue == Org(r) || keyValue == Constants.TopOrganizeId)
                    throw Fail("Không thể xóa tổ chức đang đăng nhập hoặc tổ chức cấp cao nhất.");
                var repo = Svc<ISysOrganizeRepository>();
                if (repo.IQueryable().Any(p => p.ParentId == keyValue))
                    throw Fail("Tổ chức vẫn còn cơ sở cấp dưới, không thể xóa.");
                // dot-478: Delete trả rows-affected; id không tồn tại
                // (0 dòng) không được báo xóa thành công.
                if (repo.Delete(p => p.Id == keyValue) <= 0)
                    throw Fail("Không tìm thấy tổ chức cần xóa.");
                return Ok("Xóa thành công.");
            });
        }

        [HttpPost("Organize_GetAuthOrganizeList")]
        public ContentResult Organize_GetAuthOrganizeList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // Hai bản gốc: non-Areas (keyValue + authType module/
                // modulebutton, danh sách top org) và Areas (appid, mọi tổ
                // chức hiệu lực). Có appid thì theo Areas, còn lại non-Areas.
                var appid = P(r, "appid", "appId");
                IList<SysOrganizeEntity> orgList;
                IList<SysOrganizeEntity> current = new List<SysOrganizeEntity>();
                if (!string.IsNullOrWhiteSpace(appid))
                {
                    orgList = Svc<ISysOrganizeRepository>().IQueryable().Where(p => p.zt == "1").ToList();
                    current = Svc<ISysApplicationDmnService>().GetAuthedOrgListByAppId(appid);
                }
                else
                {
                    orgList = Svc<ISysOrganizeRepository>().GetValidTopOrgList();
                    var keyValue = Key(r);
                    var authType = P(r, "authType") ?? "module";
                    if (!string.IsNullOrWhiteSpace(keyValue))
                    {
                        current = Svc<ISysModuleDmnService>().GetAuthedOrgListByModuleId(
                            keyValue, authType == "modulebutton" ? 2 : 1);
                    }
                }
                return orgList.Select(item => Node(item.Id, item.Name, item.Code, null,
                    checkstate: current.Count(t => t.Id == item.Id))).ToList();
            });
        }

        #endregion

        #region Department (Khoa/phòng)

        [HttpPost("Department_GetTreeSelectJson")]
        public ContentResult Department_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysDepartmentRepository>().GetValidListByOrg(Org(r));
                var treeidFieldName = P(r, "treeidFieldName") ?? "Code";
                return data.Select(item => treeidFieldName == "Code"
                    ? Node(item.Code, item.Name, item.Code,
                        item.ParentId == null ? null
                            : data.Where(p => p.Id == item.ParentId).Select(p => p.Code).FirstOrDefault())
                    : Node(item.Id, item.Name, item.Id, item.ParentId)).ToList();
            });
        }

        [HttpPost("Department_GetTreeGridJson")]
        public ContentResult Department_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysOrganizeDmnService>().GetListByOrg(Org(r)).ToList();
                var keyword = Keyword(r);
                if (!string.IsNullOrEmpty(keyword))
                {
                    data = TreeFilter(data,
                        t => (t.Name != null && t.Name.Contains(keyword))
                            || (t.Code != null && t.Code.Contains(keyword)),
                        t => t.Id, t => t.ParentId);
                }
                return data.Select(item => TreeRow(item, item.Id, item.ParentId,
                    data.Count(t => t.ParentId == item.Id) != 0)).ToList();
            });
        }

        [HttpPost("Department_GetFormJson")]
        public ContentResult Department_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysDepartmentRepository>().FindEntity(Key(r)));
        }

        [HttpPost("Department_SubmitForm")]
        public ContentResult Department_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysDepartmentRepository>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                // dot-1617: yjbz entity bool, checkbox Next gui "1"/"0"
                // (preload bool gui "true"/"false") — chuan hoa token
                // thanh boolean JSON truoc Ent, roi ApplyFlag ghi bool.
                NormalizeBoolFlag(r, "yjbz");
                var entity = Ent<SysDepartmentEntity>(r, old);
                var isEdit = !string.IsNullOrWhiteSpace(keyValue);
                ApplyFlag(entity, r, "yjbz", isEdit, "0");
                ApplyFlag(entity, r, "zt", isEdit);
                ApplyFlag(entity, r, "zxks", isEdit, "0");
                ApplyFlag(entity, r, "zlks", isEdit, "0");
                if (isEdit && keyValue == entity.ParentId)
                    throw Fail("Chọn khoa cấp trên sai");
                entity.TopOrganizeId = Constants.TopOrganizeId;
                ForceIdentity(entity, r, Org(r), isEdit);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Department_UpdateYbUpload")]
        public ContentResult Department_UpdateYbUpload([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var uploadYB = PInt(r, "uploadYB");
                var id = Key(r, "id", "keyValue");
                Require(id, "Vui lòng chọn khoa");
                Svc<ISysDepartmentRepository>().UpdateYbUpload(uploadYB ?? 0, id);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Department_GetWardInfo")]
        public ContentResult Department_GetWardInfo([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var departmentId = Key(r, "departmentId", "keyValue");
                var deptInfo = !string.IsNullOrWhiteSpace(departmentId)
                    ? Svc<ISysDepartmentRepository>().FindEntity(departmentId) : null;
                if (deptInfo == null || string.IsNullOrEmpty(deptInfo.OrganizeId))
                    return new List<object>();
                var wardList = Svc<ISysWardRepo>().SelectWardList(deptInfo.OrganizeId);
                var wards = Svc<ISysDepartmentWardRelationRepo>().GetDeptWardList(departmentId);
                return wardList.Select(item => Node(item.bqCode, item.bqmc, item.bqCode, null,
                    checkstate: wards.Count(t => t.bqCode == item.bqCode))).ToList();
            });
        }

        [HttpPost("Department_UpdateDeptWard")]
        public ContentResult Department_UpdateDeptWard([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var deptInfo = !string.IsNullOrWhiteSpace(keyValue)
                    ? Svc<ISysDepartmentRepository>().FindEntity(keyValue) : null;
                if (deptInfo == null || string.IsNullOrEmpty(deptInfo.OrganizeId))
                    throw Fail("Thao tác thất bại,Thông tin khoa không đúng");
                Svc<ISysOrganizeDmnService>().UpdateDepartmentWard(keyValue,
                    PList(r, "wardList").ToArray(), deptInfo.OrganizeId);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region Duty (Chức vụ)

        [HttpPost("Duty_GetGridJson")]
        public ContentResult Duty_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysDutyRepo>().GetList(Keyword(r)));
        }

        [HttpPost("Duty_GetFormJson")]
        public ContentResult Duty_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysDutyRepo>().GetForm(Key(r)));
        }

        [HttpPost("Duty_SubmitForm")]
        public ContentResult Duty_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysDutyRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.GetForm(keyValue) : null;
                var entity = Ent<SysDutyEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Duty_GetDutyList")]
        public ContentResult Duty_GetDutyList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var dutyList = Svc<ISysDutyRepo>().GetValidList();
                var staffId = P(r, "staffId");
                IList<SysStaffDutyEntity> current = new List<SysStaffDutyEntity>();
                if (!string.IsNullOrWhiteSpace(staffId))
                    current = Svc<ISysStaffDutyRepo>().GetListByStaffId(staffId);
                return dutyList.Select(item => Node(item.Id, item.Name, item.Code, null,
                    checkstate: current.Count(t => t.DutyId == item.Id))).ToList();
            });
        }

        #endregion

        #region Role / RoleAuthorize (Vai trò / phân quyền)

        [HttpPost("Role_GetGridJson")]
        public ContentResult Role_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<IRoleApp>().GetPagintionList(Org(r), pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Role_GetFormJson")]
        public ContentResult Role_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IRoleApp>().GetForm(Key(r)));
        }

        [HttpPost("Role_SubmitForm")]
        public ContentResult Role_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? Svc<IRoleApp>().GetForm(keyValue) : null;
                var entity = Ent<SysRoleEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                Svc<IRoleApp>().SubmitForm(entity,
                    PList(r, "permissionIds").ToArray(), keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Role_DeleteForm")]
        public ContentResult Role_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn vai trò cần xóa");
                Svc<IRoleApp>().DeleteForm(keyValue);
                return Ok("Xóa thành công.");
            });
        }

        [HttpPost("Role_SubmitRoleUser")]
        public ContentResult Role_SubmitRoleUser([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var roleId = P(r, "roleId");
                Require(roleId, "Vui lòng chọn vai trò");
                var userList = new List<FirstSecond>();
                var token = ExtraToken(r, "userList");
                if (token is Newtonsoft.Json.Linq.JArray ja)
                {
                    userList = ja.ToObject<List<FirstSecond>>() ?? new List<FirstSecond>();
                }
                else
                {
                    // Nhận thêm dạng csv userId (Second = tổ chức session).
                    userList = PList(r, "userList", "userIds")
                        .Select(id => new FirstSecond { First = id, Second = Org(r) }).ToList();
                }
                Svc<IUserRoleAuthDmnService>().submitRoleUser(roleId, userList);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("Role_GetRoleList")]
        public ContentResult Role_GetRoleList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = Org(r);
                var roleList = Svc<ISysRoleRepo>().IQueryable(p => p.zt == "1" && p.OrganizeId == org).ToList();
                var userId = P(r, "userId");
                var current = new List<string>();
                if (!string.IsNullOrWhiteSpace(userId))
                    current = Svc<ISysUserRoleRepo>().GetRoleIdListByUserId(userId).ToList();
                return roleList.Select(role => Node(role.Id, role.Name, role.Code, null,
                    checkstate: current.Count(t => t == role.Id))).ToList();
            });
        }

        [HttpPost("RoleAuthorize_GetPermissionTree")]
        public ContentResult RoleAuthorize_GetPermissionTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var moduledata = Svc<ISysModuleDmnService>().GetMenuListByOrg(Org(r))
                    .Where(p => p.zt == "1").ToList();
                var roleId = P(r, "roleId");
                var authorizedata = new List<SysRoleAuthorizeEntity>();
                if (!string.IsNullOrEmpty(roleId))
                    authorizedata = Svc<IRoleAuthorizeApp>().GetValidList(roleId);
                return moduledata.Select(item => Node(item.Id, item.Name, item.Code, item.ParentId,
                    checkstate: authorizedata.Count(t => t.ItemId == item.Id),
                    hasChildren: true, img: item.Icon == "" ? "" : item.Icon)).ToList();
            });
        }

        #endregion

        #region Module / ModuleButton (Menu / nút chức năng)

        [HttpPost("Module_GetTreeSelectJson")]
        public ContentResult Module_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var justTop = PBool(r, true, "justTop");
                var data = Svc<ISysModuleDmnService>().GetMenuListByOrg(Org(r))
                    .Where(p => p.zt == "1").ToList();
                if (justTop)
                    data = data.Where(p => string.IsNullOrWhiteSpace(p.ParentId)).ToList();
                return data.Select(item => Node(item.Id, item.Name, item.Id, item.ParentId)).ToList();
            });
        }

        [HttpPost("Module_GetTreeGridJson")]
        public ContentResult Module_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysModuleDmnService>().GetMenuListByOrg(Org(r)).ToList();
                var keyword = Keyword(r);
                var newList = data;
                if (!string.IsNullOrEmpty(keyword))
                {
                    newList = TreeFilter(data, t => t.Name != null && t.Name.Contains(keyword),
                        t => t.Id, t => t.ParentId);
                    if (newList.Count == 1)
                        newList.AddRange(data.Where(p => p.ParentId == newList[0].Id));
                }
                return newList.Select(item => TreeRow(item, item.Id, item.ParentId,
                    newList.Count(t => t.ParentId == item.Id) != 0)).ToList();
            });
        }

        [HttpPost("Module_GetFormJson")]
        public ContentResult Module_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IModuleApp>().GetForm(Key(r)));
        }

        [HttpPost("Module_SubmitForm")]
        public ContentResult Module_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? Svc<IModuleApp>().GetForm(keyValue) : null;
                var entity = Ent<SysModuleEntity>(r, old);
                // Gốc: tạo mới ép OrganizeId của user (trừ root/admin được
                // chọn); sửa chỉ trong tổ chức của mình hoặc top org. API
                // không biết cờ root/admin của caller nên luôn ép tổ chức
                // session khi tạo và kiểm tra như gốc khi sửa.
                if (string.IsNullOrEmpty(keyValue))
                {
                    entity.OrganizeId = Org(r);
                }
                else if (Org(r) != Constants.TopOrganizeId && Org(r) != entity.OrganizeId)
                {
                    throw Fail("Thao tác thất bại.Lỗi dữ liệu");
                }
                ApplyFlag(entity, r, "zt", !string.IsNullOrEmpty(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrEmpty(keyValue));
                Svc<ISysModuleDmnService>().SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Module_DeleteForm")]
        public ContentResult Module_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn menu cần xóa");
                Svc<IModuleApp>().DeleteForm(keyValue);
                return Ok("Xóa thành công.");
            });
        }

        [HttpPost("ModuleButton_GetGridJson")]
        public ContentResult ModuleButton_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysModuleDmnService>()
                .GetMenuButtonListByTopOrg(Constants.TopOrganizeId, P(r, "moduleId")));
        }

        [HttpPost("ModuleButton_GetFormJson")]
        public ContentResult ModuleButton_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<IModuleButtonApp>().GetForm(Key(r)));
        }

        [HttpPost("ModuleButton_SubmitForm")]
        public ContentResult ModuleButton_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? Svc<IModuleButtonApp>().GetForm(keyValue) : null;
                var entity = Ent<SysModuleButtonEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                Svc<ISysModuleDmnService>().ModuleButtonSubmitForm(entity, keyValue, Constants.TopOrganizeId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("ModuleButton_DeleteForm")]
        public ContentResult ModuleButton_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn nút chức năng cần xóa");
                Svc<IModuleButtonApp>().DeleteForm(keyValue);
                return Ok("Xóa thành công.");
            });
        }

        [HttpPost("ModuleButton_UpdateAuthOrganizeList")]
        public ContentResult ModuleButton_UpdateAuthOrganizeList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                // dot-478: thiếu keyValue là không ghi gì; fail rõ thay
                // vì success giả (orgList rỗng vẫn = xóa ủy quyền như
                // domain gốc, giữ nguyên).
                Require(keyValue, "Vui lòng chọn nút chức năng");
                Svc<ISysModuleDmnService>().UpdateAuthOrganizeList(keyValue,
                    string.Join(",", PList(r, "orgList")), 2);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("ModuleButton_AuthAllOrganize")]
        public ContentResult ModuleButton_AuthAllOrganize([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn nút chức năng");
                Svc<ISysModuleDmnService>().AuthAllOrganize(keyValue, 2);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("ModuleButton_AuthCancelAllOrganize")]
        public ContentResult ModuleButton_AuthCancelAllOrganize([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn nút chức năng");
                Svc<ISysModuleDmnService>().AuthCancelAllOrganize(keyValue, 2);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region Application (Ứng dụng hệ thống)

        [HttpPost("Application_GetGridJson")]
        public ContentResult Application_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysApplicationRepo>().GetList());
        }

        [HttpPost("Application_GetFormJson")]
        public ContentResult Application_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysApplicationRepo>().FindEntity(Key(r)));
        }

        [HttpPost("Application_SubmitForm")]
        public ContentResult Application_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysApplicationRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysApplicationEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Application_UpdateAuthOrganizeList")]
        public ContentResult Application_UpdateAuthOrganizeList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var orgList = PList(r, "orgList");
                // dot-478: domain ném lỗi khi orgList rỗng; guard cũ nuốt
                // cả hai trường hợp thiếu tham số thành success giả.
                Require(keyValue, "Vui lòng chọn ứng dụng");
                if (orgList.Count == 0)
                    throw Fail("Vui lòng chọn tổ chức được ủy quyền.");
                Svc<ISysApplicationDmnService>().UpdateAuthOrganizeList(keyValue,
                    string.Join(",", orgList), UserCode(r));
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Application_AuthAllOrganize")]
        public ContentResult Application_AuthAllOrganize([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn ứng dụng");
                Svc<ISysApplicationDmnService>().AuthAllOrganize(keyValue, UserCode(r));
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Application_AuthCancelAllOrganize")]
        public ContentResult Application_AuthCancelAllOrganize([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn ứng dụng");
                Svc<ISysApplicationDmnService>().AuthCancelAllOrganize(keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion
    }
}
