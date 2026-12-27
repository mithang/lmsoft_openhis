using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;
using NPOI.HSSF.UserModel;
using NPOI.SS.UserModel;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.Entity.SystemManage;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.IRepository.SystemManage;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
// dot-2794: alias như BaseController.cs — ConsultTableMissing
// dùng LibFailedException nhưng alias file-scoped bên kia không
// sang file này nên build HOSP.API đỏ sẵn ở base.
using LibFailedException = NewtouchHIS.Lib.Base.Exceptions.FailedException;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: người dùng + nhân viên. An toàn mật khẩu:
    /// User_SubmitRevisePassword (đặt lại mật khẩu người khác) mở từ
    /// dot-2764 (review139 A346, decisions-vn-group34 mục 2) — gate
    /// admin bộ ba + không reset IsRoot + audit ở BFF là biên duy
    /// nhất vì backend chỉ có token dịch vụ, không kiểm được quyền
    /// admin của caller (residual production: kiểm phía API khi
    /// identity người gọi ký kèm được; buộc đổi mật khẩu lần đăng
    /// nhập kế qua cột MustChangePassword dot-2865, ack
    /// mustChangeEnforced=false tới khi parent chạy DDL). API vẫn ép độ phức tạp
    /// + đích tồn tại fail-closed. User_SubmitPersonalPassword chỉ
    /// đổi mật khẩu của chính
    /// userCode trong envelope (BFF phải gọi cho session của chính người
    /// dùng); User_SubmitForm chỉ nhận mật khẩu ban đầu khi tạo mới như
    /// form gốc, sửa thì bỏ qua mọi field mật khẩu. Staff_FileUpLoad
    /// (upload ảnh/chữ ký) mở dot-2794 base64 có trần + validate
    /// cấu trúc ảnh + SubmitFor (không multipart/file vật lý);
    /// Staff_OutpatientExport xuất .xls thật
    /// bằng NPOI, trả base64 trong data.</summary>
    public partial class BaseController
    {
        #region User (Người dùng)

        [HttpPost("User_GetGridJson")]
        public ContentResult User_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "case when px is null then 1 else 0 end asc,px asc");
                var rows = Svc<ISysUserDmnService>().GetPagintionList(pagination, Org(r), Keyword(r));
                return Paged(Safe(rows), pagination);
            });
        }

        [HttpPost("User_GetFormJson")]
        public ContentResult User_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Safe(Svc<ISysUserDmnService>().GetSysUserByUserId(Key(r))));
        }

        [HttpPost("User_SubmitForm")]
        public ContentResult User_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var isEdit = !string.IsNullOrWhiteSpace(keyValue);
                var old = isEdit ? Svc<ISysUserDmnService>().GetSysUserByUserId(keyValue) : null;
                var userEntity = Ent<SysUserEntity>(r, old);
                userEntity.TopOrganizeId = Constants.TopOrganizeId;
                var langToken = EntityToken(r, "LanguageType");
                if (langToken != null)
                {
                    var lang = langToken.ToString();
                    userEntity.LanguageType =
                        (lang == "true" || lang == "en") ? "en" : null;
                }
                ApplyFlag(userEntity, r, "zt", isEdit);
                ForceIdentity(userEntity, r, null, isEdit);

                var logOnToken = ExtraToken(r, "logOnEntity") ?? ExtraToken(r, "userLogOnEntity");
                var logOnEntity = logOnToken is JObject jo
                    ? jo.ToObject<SysUserLogOnEntity>() : new SysUserLogOnEntity();
                logOnEntity.UserPwdPlaintext = null;
                // dot-2865 (X-26): cờ must-change chỉ do admin reset
                // đặt / tự đổi xóa ở domain, client SubmitForm không
                // tự đặt/xóa cờ qua logOnEntity gửi kèm được.
                logOnEntity.MustChangePassword = null;
                if (isEdit)
                {
                    // Sửa người dùng không đổi mật khẩu qua SubmitForm.
                    logOnEntity.UserPassword = null;
                    logOnEntity.UserSecretkey = null;
                }
                else if (string.IsNullOrWhiteSpace(logOnEntity.UserPassword))
                {
                    throw Fail("Vui lòng nhập mật khẩu ban đầu");
                }
                Svc<ISysUserDmnService>().SubmitForm(userEntity, logOnEntity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("User_SubmitRevisePassword")]
        public ContentResult User_SubmitRevisePassword([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // dot-2764 A346: BFF đã gate admin bộ ba + chặn admin
                // thường reset IsRoot + audit; API ép lại fail-closed
                // đích tồn tại (dòng logon zt=1 như DisabledAccount,
                // RevisePassword UPDATE 0 dòng là Success giả) và độ
                // phức tạp 6-16 chữ+số như BFF/tự đổi mật khẩu.
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn tài khoản cần đặt lại mật khẩu");
                var userPassword = P(r, "userPassword");
                Require(userPassword, "Vui lòng nhập mật khẩu mới");
                if (!Regex.IsMatch(userPassword.Trim(),
                        @"^(?![0-9]+$)(?![a-zA-Z]+$)\S{6,16}$"))
                    throw Fail("Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số");
                if (Svc<ISysUserDmnService>().GetSysUserByUserId(keyValue) == null
                    || !Svc<ISysUserLogOnRepository>().IQueryable()
                        .Any(p => p.UserId == keyValue && p.zt == "1"))
                    throw Fail("Không tìm thấy tài khoản.");
                // dot-2865 (X-26): domain đặt cờ MustChangePassword=1
                // cùng UPDATE mật khẩu tạm; ack báo trung thực cờ đã
                // ép thật (cột DB đã có) hay chưa chạy DDL.
                var enforced = Svc<ISysUserDmnService>().RevisePassword(userPassword.Trim(), keyValue);
                return Ok("Đặt lại mật khẩu thành công.", new
                {
                    mustChangePassword = true,
                    mustChangeEnforced = enforced,
                });
            });
        }

        [HttpPost("User_SubmitPersonalPassword")]
        public ContentResult User_SubmitPersonalPassword([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var newpwd = P(r, "newpwd", "newPassword");
                Require(newpwd, "Vui lòng nhập mật khẩu mới");
                // dot-2865 (X-26): tự đổi là đường thoát phiên hạn
                // chế must-change nên API ép độ phức tạp như A346/BFF
                // (trước đây chỉ BFF ép, gọi thẳng API đặt mật khẩu
                // yếu rồi xóa cờ được).
                if (!Regex.IsMatch(newpwd.Trim(),
                        @"^(?![0-9]+$)(?![a-zA-Z]+$)\S{6,16}$"))
                    throw Fail("Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số");
                var account = UserCode(r);
                Require(account, "Không xác định được tài khoản hiện tại");
                var user = Svc<ISysUserRepo>().GetEntity(Constants.TopOrganizeId, account);
                if (user == null) throw Fail("Không tìm thấy tài khoản hiện tại");
                // dot-2865: tự đổi xóa cờ MustChangePassword=0 cùng
                // UPDATE mật khẩu; ack cho BFF xóa cờ phiên.
                var enforced = Svc<ISysUserDmnService>().ChangePersonalPassword(newpwd.Trim(), user.Id);
                return Ok("Đặt lại mật khẩu thành công.", new
                {
                    mustChangePassword = false,
                    mustChangeEnforced = enforced,
                });
            });
        }

        [HttpPost("User_DisabledAccount")]
        public ContentResult User_DisabledAccount([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn tài khoản");
                var target = Svc<ISysUserDmnService>().GetSysUserByUserId(keyValue);
                if (target != null && string.Equals(target.Account, UserCode(r),
                        StringComparison.OrdinalIgnoreCase))
                    throw Fail("Không thể vô hiệu tài khoản của chính mình.");
                // dot-478: UpdateLockedStatus im lặng khi không có dòng
                // logon (0 dòng ghi) — kiểm đúng predicate của repo.
                if (!Svc<ISysUserLogOnRepository>().IQueryable()
                        .Any(p => p.UserId == keyValue))
                    throw Fail("Không tìm thấy tài khoản.");
                Svc<ISysUserLogOnRepository>().UpdateLockedStatus(keyValue, true);
                return Ok("Vô hiệu tài khoản thành công.");
            });
        }

        [HttpPost("User_EnabledAccount")]
        public ContentResult User_EnabledAccount([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn tài khoản");
                if (!Svc<ISysUserLogOnRepository>().IQueryable()
                        .Any(p => p.UserId == keyValue))
                    throw Fail("Không tìm thấy tài khoản.");
                Svc<ISysUserLogOnRepository>().UpdateLockedStatus(keyValue, false);
                return Ok("Bật tài khoản thành công.");
            });
        }

        [HttpPost("User_GetSysUserSelectorTree")]
        public ContentResult User_GetSysUserSelectorTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var organizeId = Org(r);
                var keyValue = Key(r);
                var from = P(r, "from");
                var isShowEmpty = PBool(r, false, "isShowEmpty");
                var isExpand = PBool(r, true, "isExpand");
                var isContansChildOrg = PBool(r, true, "isContansChildOrg");
                var organizedata = Svc<ISysOrganizeRepository>().GetValidListByParentOrg(organizeId);
                if (!isContansChildOrg)
                    organizedata = organizedata.Where(p => p.Id == organizeId).ToList();
                var treeList = new List<TreeNode>();
                foreach (var orgItem in organizedata)
                {
                    var orgDetpData = Svc<ISysDepartmentRepository>().GetListByOrg(orgItem.Id);
                    var orgUserStaffData = Svc<ISysUserDmnService>().GetSatffVOListByOrg(orgItem.Id);
                    foreach (var deptItem in orgDetpData)
                    {
                        var deptUserStaffData = orgUserStaffData
                            .Where(p => p.DepartmentCode == deptItem.Code).ToList();
                        foreach (var userStaffVO in deptUserStaffData)
                        {
                            treeList.Add(new TreeNode
                            {
                                Id = userStaffVO.StaffId, Text = userStaffVO.Name,
                                Value = userStaffVO.UserId, ParentId = deptItem.Id,
                                Code = userStaffVO.UserCode, Showcheck = true,
                                Checkstate = 0, Ex3 = orgItem.Id, HasChildren = false,
                            });
                        }
                        treeList.Add(new TreeNode
                        {
                            Id = deptItem.Id, Text = deptItem.Name, Value = deptItem.Code,
                            ParentId = deptItem.ParentId == null ? orgItem.Id : deptItem.ParentId,
                            Isexpand = isExpand, Showcheck = false, HasChildren = true,
                        });
                    }
                    treeList.Add(new TreeNode
                    {
                        Id = orgItem.Id, Text = orgItem.Name, Value = orgItem.Code,
                        ParentId = orgItem.Id == organizeId ? null : orgItem.ParentId,
                        Isexpand = true, Showcheck = false,
                        HasChildren = orgDetpData.Count > 0 || orgUserStaffData.Count > 0
                            || organizedata.Any(p => p.ParentId == orgItem.Id),
                    });
                }
                IList<FirstSecond> checkedUserList = null;
                if (from == "rolerelatioinuser" && !string.IsNullOrWhiteSpace(keyValue))
                    checkedUserList = Svc<IUserRoleAuthDmnService>().GetCurUserIdListByRoleId(keyValue);
                if (checkedUserList != null && checkedUserList.Count > 0)
                {
                    foreach (var treeItem in treeList)
                    {
                        if (treeItem.Showcheck && checkedUserList.Any(
                                p => p.First == treeItem.Value && p.Second == treeItem.Ex3))
                        {
                            treeItem.Checkstate = 1;
                            var parent = treeList.FirstOrDefault(p => p.Id == treeItem.ParentId);
                            if (parent != null) parent.Isexpand = true;
                        }
                    }
                }
                if (!isShowEmpty)
                    PruneEmptyTree(treeList);
                return treeList.Select(t => t.ToNode()).ToList();
            });
        }

        [HttpPost("User_SubmitUserStaff")]
        public ContentResult User_SubmitUserStaff([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var userId = P(r, "userId");
                Require(userId, "Vui lòng chọn người dùng");
                Svc<ISysUserStaffRepo>().submitUserStaff(userId,
                    string.Join(",", PList(r, "staffIds")));
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("User_GetPharmacyTree")]
        public ContentResult User_GetPharmacyTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var organizeId = Org(r);
                var organizedata = Svc<ISysOrganizeRepository>().GetValidListByParentOrg(organizeId);
                var treeList = new List<object>();
                foreach (var item in organizedata)
                {
                    var curPharmacyList = Svc<ISysPharmacyDepartmentRepo>()
                        .GetCurPharmacyList(keyValue, item.Id);
                    var pharmacydata = Svc<ISysPharmacyDepartmentRepo>().GetPharmacyListByOrg(item.Id);
                    foreach (var pharmacyItem in pharmacydata)
                    {
                        treeList.Add(Node(
                            pharmacyItem.OrganizeId + "a88123jkjfwe13120j" + pharmacyItem.yfbmCode,
                            pharmacyItem.yfbmmc, null, item.Id,
                            checkstate: curPharmacyList.Contains(pharmacyItem.yfbmCode.ToString()) ? 1 : 0,
                            isexpand: false));
                    }
                    treeList.Add(Node(item.Id, item.Name, item.Code,
                        item.Id == organizeId ? null : item.ParentId,
                        hasChildren: pharmacydata.Count > 0 || organizedata.Any(p => p.ParentId == item.Id),
                        showcheck: false));
                }
                return treeList;
            });
        }

        [HttpPost("User_SubmitUserYfbm")]
        public ContentResult User_SubmitUserYfbm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var userId = P(r, "userId");
                Require(userId, "Vui lòng chọn người dùng");
                Svc<ISysUserYfbmRepo>().submitUserYfbm(userId,
                    string.Join(",", PList(r, "yfbmCode", "yfbmCodes")));
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("User_UpdateUserRole")]
        public ContentResult User_UpdateUserRole([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn người dùng");
                Svc<IUserRoleAuthDmnService>().UpdateUserRole(keyValue, Org(r),
                    PList(r, "roleList").ToArray());
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region Staff (Nhân viên)

        [HttpPost("Staff_GetGridJson")]
        public ContentResult Staff_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "DepartmentCode asc,CreateTime desc");
                var rows = Svc<ISysStaffDmnService>().GetPaginationList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Staff_GetFormJson")]
        public ContentResult Staff_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysStaffRepo>().FindEntity(Key(r)));
        }

        [HttpPost("Staff_GetFormPicture")]
        public ContentResult Staff_GetFormPicture([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var data = Svc<ISysStaffSignatureRepo>().IQueryable()
                    .Where(p => p.StaffId == keyValue && p.OrganizeId == Org(r) && p.zt == "1")
                    .FirstOrDefault();
                return new { image = data != null ? data.ImagePrefix + data.ImageData : null };
            });
        }

        [HttpPost("Staff_SubmitForm")]
        public ContentResult Staff_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var isEdit = !string.IsNullOrWhiteSpace(keyValue);
                var old = isEdit ? Svc<ISysStaffRepo>().FindEntity(keyValue) : null;
                var entity = Ent<SysStaffEntity>(r, old);
                ForceIdentity(entity, r, Org(r), isEdit);
                if (string.IsNullOrWhiteSpace(entity.Name) || string.IsNullOrWhiteSpace(entity.OrganizeId))
                    throw Fail("Dữ liệu chưa đầy đủ, Vui lòng nhập lại và gửi");
                ApplyFlag(entity, r, "zt", isEdit);
                entity.TopOrganizeId = Constants.TopOrganizeId;
                var asLoginUser = PBool(r, false, "asLoginUser");
                Svc<ISysStaffDmnService>().SubmitForm(entity, keyValue, asLoginUser, out var staffId);
                Svc<ISysStaffDmnService>().UpdateStaffDuty(entity.Id,
                    PListOrClear(r, "dutyList"));
                return Ok("Thao tác thành công.", new { staffId = staffId });
            });
        }

        /// <summary>dot-2794 (review143 A211/A208): upload ảnh chữ
        /// ký lưu thật. Gốc StaffController.FileUpLoad nhận
        /// multipart (staffId, orgId) + file, chỉ kiểm đuôi
        /// .jpg/.png + &lt;=10kb, tin ContentType khai, ghi file vật
        /// lý wwwroot/PictureUploadFile theo tên file gốc (path
        /// traversal) + SysStaffSignature ImagePrefix=
        /// "data:"+ContentType+";base64,". API này nhận base64 có
        /// trần qua envelope BaseRequest thay multipart (BFF đã
        /// validate strict dot-2779/2786, API validate lại toàn
        /// bộ không tin client): staffId/fileName/contentType/
        /// contentBase64 tường minh, đuôi+MIME khớp, 1..10240
        /// byte, cấu trúc PNG/JPEG thật, nhân viên phải thuộc
        /// đúng cơ sở envelope Org(r) (BFF scope cơ sở con đã
        /// kiểm cây con). Không ghi file vật lý: ImageUrl rỗng,
        /// dữ liệu DB là nguồn duy nhất (GetFormPicture chỉ đọc
        /// ImagePrefix+ImageData). Upsert qua domain
        /// SysStaffSignatureRepo.SubmitFor như gốc.</summary>
        [HttpPost("Staff_FileUpLoad")]
        public ContentResult Staff_FileUpLoad([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var staffId = P(r, "staffId");
                Require(staffId, "Vui lòng chọn nhân viên");
                if (staffId.Length > 200 || staffId.Any(c => char.IsWhiteSpace(c) || char.IsControl(c)))
                    throw Fail("Vui lòng chọn nhân viên");
                var fileName = P(r, "fileName");
                Require(fileName, "Vui lòng chọn một tệp ảnh chữ ký (jpg/png)");
                if (fileName.Length > 100
                    || fileName.IndexOfAny(new[] { '/', '\\' }) >= 0
                    || fileName.Any(char.IsControl))
                    throw Fail("Tên tệp ảnh chữ ký không hợp lệ");
                var extension = Path.GetExtension(fileName).ToLowerInvariant();
                if (extension != ".jpg" && extension != ".png")
                    throw Fail("Ảnh tải lên chỉ hỗ trợ định dạng .jpg/.png");
                var isPng = extension == ".png";
                var mime = isPng ? "image/png" : "image/jpeg";
                var contentType = (P(r, "contentType") ?? "").Trim().ToLowerInvariant();
                var contentTypeOk = isPng
                    ? contentType == "image/png"
                    : contentType == "image/jpeg" || contentType == "image/jpg";
                if (!contentTypeOk)
                    throw Fail("Loại tệp khai báo không khớp đuôi " + extension
                        + ", vui lòng chọn ảnh " + (isPng ? "PNG" : "JPG") + " thật");
                var contentBase64 = P(r, "contentBase64");
                Require(contentBase64, "Vui lòng chọn một tệp ảnh chữ ký (jpg/png)");
                // Trần base64 của 10240 byte: ceil(10240/3)*4.
                if (contentBase64.Length > 13656
                    || !Regex.IsMatch(contentBase64,
                        @"^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$"))
                    throw Fail("Ảnh tải lên không được vượt quá 10kb");
                byte[] image;
                try { image = Convert.FromBase64String(contentBase64); }
                catch (FormatException)
                {
                    throw Fail("Dữ liệu ảnh chữ ký không hợp lệ, vui lòng chọn lại");
                }
                if (image.Length == 0)
                    throw Fail("Vui lòng chọn một tệp ảnh chữ ký (jpg/png)");
                if (image.Length > 10 * 1024)
                    throw Fail("Ảnh tải lên không được vượt quá 10kb");
                if (Convert.ToBase64String(image) != contentBase64
                    || !IsValidStaffPictureStructure(isPng, image))
                    throw Fail("Tệp đã chọn không phải ảnh " + (isPng ? "PNG" : "JPG")
                        + " thật hoặc đã hỏng/cắt cụt, vui lòng chọn lại");
                var organizeId = Org(r);
                var staff = Svc<ISysStaffRepo>().FindEntity(staffId);
                if (staff == null || staff.OrganizeId != organizeId)
                    throw Fail("Không tìm thấy nhân viên trong cơ sở hiện tại.");
                var entity = new SysStaffSignatureEntity
                {
                    StaffId = staffId,
                    OrganizeId = organizeId,
                    ImageName = fileName.ToLowerInvariant(),
                    ImageTpye = extension,
                    ImageUrl = string.Empty,
                    ImagePrefix = "data:" + mime + ";base64,",
                    ImageData = contentBase64,
                };
                Svc<ISysStaffSignatureRepo>().SubmitFor(entity);
                return Ok("Thao tác thành công.");
            });
        }

        /// <summary>dot-2794: cấu trúc ảnh thật gương client
        /// dot-2786 — PNG signature + chunk IHDR 13 byte đầu
        /// (rộng/cao &gt; 0) + IDAT + IEND rỗng (sau IEND chỉ đệm
        /// 0); JPEG marker tới SOS bắt buộc SOF0/1/2 rộng/cao
        /// &gt; 0 trước SOS + EOI ở cuối file. Magic đầu file
        /// không đủ: ảnh cắt cụt từng qua thành ảnh vỡ.</summary>
        private static bool IsValidStaffPictureStructure(bool isPng, byte[] bytes)
        {
            if (isPng)
            {
                var signature = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
                if (bytes.Length < signature.Length) return false;
                for (var i = 0; i < signature.Length; i++)
                    if (bytes[i] != signature[i]) return false;
                var offset = signature.Length;
                var seenIdat = false;
                var first = true;
                while (offset + 12 <= bytes.Length)
                {
                    var length = ((long)bytes[offset] << 24) + ((long)bytes[offset + 1] << 16)
                        + ((long)bytes[offset + 2] << 8) + bytes[offset + 3];
                    var dataStart = offset + 8;
                    var dataEnd = dataStart + length;
                    if (length > bytes.Length || dataEnd + 4 > bytes.Length) return false;
                    for (var i = offset + 4; i < dataStart; i++)
                    {
                        var c = bytes[i];
                        if (!((c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A))) return false;
                    }
                    var type = System.Text.Encoding.ASCII.GetString(bytes, offset + 4, 4);
                    if (first)
                    {
                        if (type != "IHDR" || length != 13) return false;
                        var width = ((long)bytes[dataStart] << 24) + ((long)bytes[dataStart + 1] << 16)
                            + ((long)bytes[dataStart + 2] << 8) + bytes[dataStart + 3];
                        var height = ((long)bytes[dataStart + 4] << 24) + ((long)bytes[dataStart + 5] << 16)
                            + ((long)bytes[dataStart + 6] << 8) + bytes[dataStart + 7];
                        if (width == 0 || height == 0) return false;
                        first = false;
                    }
                    else if (type == "IDAT")
                    {
                        if (length == 0) return false;
                        seenIdat = true;
                    }
                    else if (type == "IEND")
                    {
                        if (length != 0 || !seenIdat) return false;
                        for (var i = dataEnd + 4; i < bytes.Length; i++)
                            if (bytes[i] != 0) return false;
                        return true;
                    }
                    offset = (int)(dataEnd + 4);
                }
                return false;
            }
            if (bytes.Length < 4 || bytes[0] != 0xFF || bytes[1] != 0xD8) return false;
            var pos = 2;
            var seenSof = false;
            while (pos + 1 < bytes.Length)
            {
                if (bytes[pos] != 0xFF) return false;
                var marker = bytes[pos + 1];
                while (marker == 0xFF && pos + 2 < bytes.Length)
                {
                    pos += 1;
                    marker = bytes[pos + 1];
                }
                if (marker == 0x00 || marker == 0xD8 || marker == 0xD9) return false;
                if (marker == 0x01 || (marker >= 0xD0 && marker <= 0xD7))
                {
                    pos += 2;
                    continue;
                }
                if (pos + 4 > bytes.Length) return false;
                var segmentLength = (bytes[pos + 2] << 8) + bytes[pos + 3];
                if (segmentLength < 2 || pos + 2 + segmentLength > bytes.Length) return false;
                var dataStart = pos + 4;
                if (marker == 0xC0 || marker == 0xC1 || marker == 0xC2)
                {
                    if (segmentLength < 8) return false;
                    var height = (bytes[dataStart + 1] << 8) + bytes[dataStart + 2];
                    var width = (bytes[dataStart + 3] << 8) + bytes[dataStart + 4];
                    if (height == 0 || width == 0 || bytes[dataStart + 5] == 0) return false;
                    seenSof = true;
                }
                pos += 2 + segmentLength;
                if (marker == 0xDA)
                {
                    if (!seenSof) return false;
                    return bytes.Length - pos >= 2
                        && bytes[bytes.Length - 2] == 0xFF
                        && bytes[bytes.Length - 1] == 0xD9;
                }
            }
            return false;
        }

        [HttpPost("Staff_UpdateStaffDuty")]
        public ContentResult Staff_UpdateStaffDuty([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                Require(keyValue, "Vui lòng chọn nhân viên");
                Svc<ISysStaffDmnService>().UpdateStaffDuty(keyValue,
                    PListOrClear(r, "dutyList"));
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Staff_GetStaffSelecotrTree")]
        public ContentResult Staff_GetStaffSelecotrTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var organizeId = Org(r);
                var keyValue = Key(r);
                var from = P(r, "from");
                var isShowEmpty = PBool(r, false, "isShowEmpty");
                var isExpand = PBool(r, true, "isExpand");
                var organizedata = Svc<ISysOrganizeRepository>().GetValidListByParentOrg(organizeId);
                var treeList = new List<TreeNode>();
                foreach (var orgItem in organizedata)
                {
                    var orgDetpData = Svc<ISysDepartmentRepository>().GetListByOrg(orgItem.Id);
                    var orgStaffData = Svc<ISysStaffRepo>().GetsatffListByOrg(orgItem.Id);
                    foreach (var deptItem in orgDetpData)
                    {
                        var deptStaffData = orgStaffData
                            .Where(p => p.DepartmentCode == deptItem.Code).ToList();
                        foreach (var staffItem in deptStaffData)
                        {
                            treeList.Add(new TreeNode
                            {
                                Id = staffItem.Id, Text = staffItem.Name, Value = staffItem.gh,
                                ParentId = deptItem.Id, Showcheck = true, Checkstate = 0,
                                HasChildren = false,
                            });
                        }
                        treeList.Add(new TreeNode
                        {
                            Id = deptItem.Id, Text = deptItem.Name, Value = deptItem.Code,
                            ParentId = deptItem.ParentId == null ? orgItem.Id : deptItem.ParentId,
                            Isexpand = isExpand, Showcheck = false, HasChildren = true,
                        });
                    }
                    treeList.Add(new TreeNode
                    {
                        Id = orgItem.Id, Text = orgItem.Name, Value = orgItem.Code,
                        ParentId = orgItem.Id == organizeId ? null : orgItem.ParentId,
                        Isexpand = true, Showcheck = false, HasChildren = true,
                    });
                }
                IList<string> checkedStaffIdList = new List<string>();
                if (from == "userrelatioinstaff" && !string.IsNullOrWhiteSpace(keyValue))
                    checkedStaffIdList = Svc<ISysStaffRepo>().GetCurStaffIdListByUserId(keyValue);
                var initArr = PList(r, "initIdSelected");
                checkedStaffIdList = checkedStaffIdList.Union(initArr).Distinct().ToList();
                if (checkedStaffIdList.Count > 0)
                {
                    foreach (var treeItem in treeList)
                    {
                        if (treeItem.Showcheck && checkedStaffIdList.Contains(treeItem.Id))
                        {
                            treeItem.Checkstate = 1;
                            var parent = treeList.FirstOrDefault(p => p.Id == treeItem.ParentId);
                            if (parent != null) parent.Isexpand = true;
                        }
                    }
                }
                if (!isShowEmpty)
                    PruneEmptyTree(treeList);
                return treeList.Select(t => t.ToNode()).ToList();
            });
        }

        [HttpPost("Staff_GetWardInfo")]
        public ContentResult Staff_GetWardInfo([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var staffId = P(r, "staffId", "keyValue");
                var staffInfo = !string.IsNullOrWhiteSpace(staffId)
                    ? Svc<ISysStaffRepo>().FindEntity(staffId) : null;
                if (staffInfo == null || string.IsNullOrEmpty(staffInfo.OrganizeId))
                    return new List<object>();
                var wardList = Svc<ISysWardRepo>().SelectWardList(staffInfo.OrganizeId);
                var staffwards = Svc<ISysStaffWardRepo>().GetStaffWardList(staffId);
                return wardList.Select(item => Node(item.bqCode, item.bqmc, item.bqCode, null,
                    checkstate: staffwards.Count(t => t.bqCode == item.bqCode))).ToList();
            });
        }

        [HttpPost("Staff_UpdateStaffWard")]
        public ContentResult Staff_UpdateStaffWard([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var staffInfo = !string.IsNullOrWhiteSpace(keyValue)
                    ? Svc<ISysStaffRepo>().FindEntity(keyValue) : null;
                if (staffInfo == null || string.IsNullOrEmpty(staffInfo.OrganizeId))
                    throw Fail("Thao tác thất bại,Thông tin nhân viên không đúng");
                Svc<ISysStaffDmnService>().UpdateStaffWard(keyValue,
                    PList(r, "wardList").ToArray(), staffInfo.OrganizeId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Staff_CheckEamil")]
        public ContentResult Staff_CheckEamil([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var msEmail = P(r, "MsEmail", "email");
                var valid = 0;
                if (!string.IsNullOrEmpty(msEmail))
                {
                    var regex = new Regex(@"^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$");
                    valid = regex.IsMatch(msEmail) ? 1 : 0;
                }
                return new { valid = valid };
            });
        }

        // dot-2413 (verify389 webcheck): bảng phòng khám xt_zs
        // (SysConsultEntity) / liên kết Sys_StaffConsult vắng trong
        // demo DB -> SqlException 208 (Invalid object name) không
        // được bắt, ApiControllerBase sanitize thành "Không kết nối
        // được cơ sở dữ liệu" + BFF 502, panel Phòng khám hiện lỗi
        // kết nối giả. Chỉ đúng 208 (duyệt cả InnerException vì
        // SqlSugar có thể bọc) mới Fail tường minh nêu tên bảng;
        // lỗi DB khác ném tiếp như cũ. KHÔNG trả [] rỗng giả: lưu
        // từ trạng thái rỗng sẽ xóa liên kết phòng khám thật.
        // Nhận diện qua tên type + property Number để không phụ
        // thuộc assembly SqlClient cụ thể (Microsoft/System.Data).
        private static bool IsMissingTableError(Exception ex)
        {
            for (var e = ex; e != null; e = e.InnerException)
            {
                if (e.GetType().Name != "SqlException") continue;
                var number = e.GetType().GetProperty("Number")?.GetValue(e);
                if (number is int n && n == 208) return true;
            }
            return false;
        }

        private static LibFailedException ConsultTableMissing()
        {
            return Fail("Bảng phòng khám (xt_zs) hoặc bảng liên kết " +
                "nhân viên–phòng khám (Sys_StaffConsult) " +
                "chưa có trong cơ sở dữ liệu của cơ sở này nên chưa thể hiển thị/gán " +
                "phòng khám cho nhân viên. Cần cài đặt/nạp các bảng này " +
                "rồi thử lại — đây không phải danh sách phòng khám rỗng.");
        }

        [HttpPost("Staff_GetConsultInfo")]
        public ContentResult Staff_GetConsultInfo([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var staffId = P(r, "staffId", "keyValue");
                var staffInfo = !string.IsNullOrWhiteSpace(staffId)
                    ? Svc<ISysStaffRepo>().FindEntity(staffId) : null;
                if (staffInfo == null || string.IsNullOrEmpty(staffInfo.OrganizeId))
                    return new List<object>();
                try
                {
                    var consultList = Svc<ISysConsultRepo>()
                        .GetValidConsultListByDept(staffInfo.OrganizeId, P(r, "ksCode"));
                    var staffconsult = Svc<ISysStaffConsultRepo>().GetStaffConsultList(staffId);
                    return consultList.Select(item => Node(item.zsCode, item.zsmc, item.zsCode, null,
                        checkstate: staffconsult.Count(t => t.zsCode == item.zsCode))).ToList();
                }
                catch (Exception ex)
                {
                    if (!IsMissingTableError(ex)) throw;
                    throw ConsultTableMissing();
                }
            });
        }

        [HttpPost("Staff_UpdateStaffConsult")]
        public ContentResult Staff_UpdateStaffConsult([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = Key(r);
                var staffInfo = !string.IsNullOrWhiteSpace(keyValue)
                    ? Svc<ISysStaffRepo>().FindEntity(keyValue) : null;
                if (staffInfo == null || string.IsNullOrEmpty(staffInfo.OrganizeId))
                    throw Fail("Thao tác thất bại,Thông tin nhân viên không đúng");
                try
                {
                    Svc<ISysStaffDmnService>().UpdateStaffConsult(keyValue,
                        string.Join(",", PList(r, "zsCode")), staffInfo.OrganizeId);
                }
                catch (Exception ex)
                {
                    if (!IsMissingTableError(ex)) throw;
                    throw ConsultTableMissing();
                }
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Staff_OutpatientExport")]
        public ContentResult Staff_OutpatientExport([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var colsToken = ExtraToken(r, "cols");
                JArray colArray = null;
                if (colsToken is JArray ja) colArray = ja;
                else if (colsToken != null && colsToken.Type == JTokenType.String
                    && !string.IsNullOrWhiteSpace(colsToken.ToString()))
                {
                    try { colArray = JArray.Parse(colsToken.ToString()); } catch { colArray = null; }
                }
                if (colArray == null || colArray.Count == 0)
                    throw Fail("Chưa chỉ định cột xuất");
                var colStanWidth = PInt(r, "colStanWidth") ?? 70;
                if (colStanWidth <= 0) colStanWidth = 70;
                var isContainFilter = PBool(r, false, "isContainFilter");
                var keyword = Keyword(r);

                var pagination = new NewtouchHIS.Lib.Base.Model.Pagination
                {
                    sidx = "CreateTime desc",
                    sord = "asc",
                    rows = 65536 - 1,
                    page = 1,
                };
                var list = Svc<ISysStaffDmnService>().GetPaginationList(pagination, Org(r), keyword);
                var data = list.Select(x => new StaffExport
                {
                    gh = x.gh,
                    Name = x.Name,
                    Gender = x.Gender == true ? "Nam" : "Nữ",
                    zc = x.zc,
                    kflb = x.kflb == "RTM_OT" ? "Trị liệu nghề nghiệp"
                        : x.kflb == "RTM_PT" ? "Vật lý trị liệu"
                        : x.kflb == "RTM_ST" ? "Trị liệu ngôn ngữ" : "",
                    MobilePhone = x.MobilePhone,
                    gjybdm = x.gjybdm,
                    staffNames = x.staffNames,
                    OrganizeName = x.OrganizeName,
                    DepartmentName = x.DepartmentName,
                    Description = x.Description,
                    zt = x.zt == "1" ? "Hiệu lực" : "Vô hiệu",
                    CreatorCode = x.CreatorCode,
                    sj1 = x.CreateTime,
                    LastModifierCode = x.LastModifierCode,
                    sj2 = x.LastModifyTime,
                }).ToList();

                var columns = colArray.Select(c => new
                {
                    Heading = c.Value<string>("Heading") ?? c.Value<string>("heading"),
                    Name = c.Value<string>("Name") ?? c.Value<string>("name"),
                    Width = c.Value<double?>("Width") ?? c.Value<double?>("width") ?? 0,
                }).ToList();

                IWorkbook wb = new HSSFWorkbook();
                var ws = wb.CreateSheet("Nhân viên");
                var row = 0;
                if (isContainFilter && !string.IsNullOrWhiteSpace(keyword))
                {
                    var fr = ws.CreateRow(row++);
                    fr.CreateCell(0).SetCellValue("Từ khóa: " + keyword);
                }
                var header = ws.CreateRow(row++);
                for (var c = 0; c < columns.Count; c++)
                {
                    header.CreateCell(c).SetCellValue(columns[c].Heading ?? columns[c].Name ?? "");
                    var widthTimes = columns[c].Width / colStanWidth;
                    ws.SetColumnWidth(c, (int)(widthTimes * 2560));
                }
                var props = typeof(StaffExport).GetProperties();
                foreach (var item in data)
                {
                    var dr = ws.CreateRow(row++);
                    for (var c = 0; c < columns.Count; c++)
                    {
                        var prop = props.FirstOrDefault(p => string.Equals(p.Name,
                            columns[c].Name, StringComparison.OrdinalIgnoreCase));
                        var val = prop?.GetValue(item);
                        if (val == null) continue;
                        var cell = dr.CreateCell(c);
                        if (val is DateTime dt) cell.SetCellValue(dt.ToString("yyyy-MM-dd HH:mm:ss"));
                        else if (val is bool b) cell.SetCellValue(b);
                        else if (val is int || val is long || val is double || val is decimal)
                            cell.SetCellValue(Convert.ToDouble(val));
                        else cell.SetCellValue(val.ToString());
                    }
                }
                byte[] bytes;
                using (var ms = new MemoryStream())
                {
                    wb.Write(ms);
                    bytes = ms.ToArray();
                }
                var fileName = DateTime.Now.ToString("yyyyMMddHHmmssfff") + "Nhân viên.xls";
                return new
                {
                    fileName = fileName,
                    contentType = "application/x-xls",
                    contentBase64 = Convert.ToBase64String(bytes),
                };
            });
        }

        #endregion

        #region Tree node mutable (selector trees)

        private class TreeNode
        {
            public string Id;
            public string Text;
            public string Value;
            public string ParentId;
            public string Code;
            public string Ex3;
            public bool Isexpand = true;
            public bool Showcheck = true;
            public int Checkstate;
            public bool HasChildren;

            public object ToNode()
            {
                return Node(Id, Text, Value, ParentId, checkstate: Checkstate,
                    hasChildren: HasChildren, showcheck: Showcheck, isexpand: Isexpand,
                    code: Code, ex3: Ex3);
            }
        }

        private static void PruneEmptyTree(List<TreeNode> treeList)
        {
            var count = 1;
            while (count > 0)
            {
                count = treeList.RemoveAll(p => !p.Showcheck && !p.HasChildren);
                treeList.RemoveAll(p => !p.Showcheck && !treeList.Any(sub => sub.ParentId == p.Id));
            }
        }

        #endregion
    }
}
