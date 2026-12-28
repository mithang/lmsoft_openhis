using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;
using Newtouch.HIS.Base.HOSP.Request;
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
    /// <summary>dot-147: từ điển/dự án/đăng ký truy cập/báo cáo/hội chẩn/
    /// thư viện chung/đối chiếu BHYT (đọc). ItemsData theo bản non-Areas
    /// HOSP (mục theo tổ chức, AllowEdit khi OrganizeId != "*"); bản Areas/
    /// Base Web ép "*" không dùng — orgScope="*" ghi mục dùng chung.</summary>
    public partial class BaseController
    {
        #region ItemsData (Từ điển - mục)

        [HttpPost("ItemsData_GetSelectJson")]
        public ContentResult ItemsData_GetSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var code = P(r, "code");
                var list = new List<object>();
                if (code == "tsypbz")
                {
                    foreach (var item in Enum.GetValues(typeof(EnumYpsx)))
                    {
                        var name = item.GetType().GetField(item.ToString())
                            .GetCustomAttributes(typeof(DescriptionAttribute), true)[0];
                        list.Add(new { id = (int)item, text = (name as DescriptionAttribute).Description });
                    }
                    return list;
                }
                var data = Svc<IItemDmnService>().GetValidListByItemCode(code, Keyword(r), Org(r));
                foreach (var item in data)
                    list.Add(new { id = item.Code, text = item.Name });
                return list;
            });
        }

        [HttpPost("ItemsData_GetGridJson")]
        public ContentResult ItemsData_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                if (ScopeOrg(r) == "*")
                    return Svc<ISysItemsDetailRepository>().GetCommonList(P(r, "itemId"), Keyword(r));
                var data = Svc<ISysItemsDetailRepository>()
                    .GetListByOrgId(Org(r), P(r, "itemId"), Keyword(r));
                foreach (var item in data)
                    item.AllowEdit = item.OrganizeId != "*";
                return data;
            });
        }

        [HttpPost("ItemsData_GetFormJson")]
        public ContentResult ItemsData_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysItemsDetailRepository>().FindEntity(Key(r)));
        }

        [HttpPost("ItemsData_SubmitForm")]
        public ContentResult ItemsData_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysItemsDetailRepository>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysItemsDetailEntity>(r, old);
                entity.TopOrganizeId = "*";
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, ScopeOrg(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region ItemsType (Loại từ điển)

        [HttpPost("ItemsType_GetTreeSelectJson")]
        public ContentResult ItemsType_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysItemsRepository>().GetValidList();
                return data.Select(item => Node(item.Id, item.Name, item.Id, item.ParentId)).ToList();
            });
        }

        [HttpPost("ItemsType_GetTreeJson")]
        public ContentResult ItemsType_GetTreeJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysItemsRepository>().GetValidList();
                return data.Select(item => Node(item.Id, item.Name, item.Code, item.ParentId,
                    hasChildren: data.Any(t => t.ParentId == item.Id), showcheck: false)).ToList();
            });
        }

        [HttpPost("ItemsType_GetTreeGridJson")]
        public ContentResult ItemsType_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysItemsRepository>().GetList().ToList();
                var keyword = Keyword(r);
                if (!string.IsNullOrEmpty(keyword))
                {
                    data = TreeFilter(data,
                        t => (t.Name != null && t.Name.Contains(keyword))
                            || (t.Code != null && t.Code.Contains(keyword)),
                        t => t.Id, t => t.ParentId);
                }
                return data.Select(item => TreeRow(item, item.Id, item.ParentId,
                    data.Any(t => t.ParentId == item.Id))).ToList();
            });
        }

        [HttpPost("ItemsType_GetFormJson")]
        public ContentResult ItemsType_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysItemsRepository>().FindEntity(Key(r)));
        }

        [HttpPost("ItemsType_SubmitForm")]
        public ContentResult ItemsType_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysItemsRepository>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysItemsEntity>(r, old);
                entity.ParentId = (string.IsNullOrWhiteSpace(entity.ParentId) || entity.ParentId == "0")
                    ? null : entity.ParentId;
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, null, !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region Project (Dự án/gói mẫu - khoa mục)

        [HttpPost("Project_TreeViewdata")]
        public ContentResult Project_TreeViewdata([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var wardTree = Svc<ISysItemsDetailRepository>().GetTreeViewdata(Org(r));
                var wardonly = wardTree.GroupBy(p => new { p.kmdm, p.kmmc, p.sjkmdm })
                    .Select(p => new { p.Key.kmdm, p.Key.kmmc, p.Key.sjkmdm });
                var treeList = new List<object>();
                foreach (var item in wardonly)
                {
                    var patInfo = wardTree.Where(p => p.sjkmdm == item.kmdm).ToList();
                    foreach (var itempat in patInfo)
                    {
                        treeList.Add(Node(itempat.kmdm, itempat.kmdm + "_" + itempat.kmmc,
                            itempat.kmdm, itempat.sjkmdm, isexpand: false, ex1: "c"));
                    }
                    if (string.IsNullOrEmpty(item.sjkmdm))
                    {
                        treeList.Add(Node(item.kmdm, item.kmdm + "_" + item.kmmc, item.kmdm, null,
                            hasChildren: patInfo.Count != 0, ex1: "p"));
                    }
                }
                return treeList;
            });
        }

        [HttpPost("Project_GetProjectMx")]
        public ContentResult Project_GetProjectMx([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // Gốc bọc {rows,total=0,records=0} (repo không phân trang
                // thật); API trả list phẳng theo contract data=[...].
                return Svc<ISysItemsDetailRepository>().GetProjectMxVO(Org(r), P(r, "kmdm"));
            });
        }

        [HttpPost("Project_GetXmandYp")]
        public ContentResult Project_GetXmandYp([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                return Svc<ISysItemsDetailRepository>()
                    .GetXmandYp(Org(r), P(r, "kmdm"), PInt(r, "xmlx"));
            });
        }

        [HttpPost("Project_UpdateProjectMx")]
        public ContentResult Project_UpdateProjectMx([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var i = Svc<ISysItemsDetailRepository>()
                    .UpdateMx(Org(r), P(r, "kmdm"), P(r, "xmdm"), Rygh(r));
                if (i == 0) throw Fail("Xóa thất bại, Vui lòng thử lại sau!");
                return Ok("Xóa thành công!");
            });
        }

        [HttpPost("Project_InsertProjectMx")]
        public ContentResult Project_InsertProjectMx([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var i = Svc<ISysItemsDetailRepository>()
                    .InsertMx(Org(r), P(r, "kmdm"), P(r, "xmdm"), Rygh(r));
                if (i == 0) throw Fail("Thêm thất bại, Vui lòng thử lại sau!");
                return Ok("Thêm thành công!");
            });
        }

        [HttpPost("Project_DeleteMl")]
        public ContentResult Project_DeleteMl([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var i = Svc<ISysItemsDetailRepository>().DeleteMl(Org(r), P(r, "kmdm"));
                if (i == 0) throw Fail("Danh mục vẫn còn mục con, không thể xóa danh mục này!");
                return Ok("Xóa thành công!");
            });
        }

        [HttpPost("Project_GetMlByKmdm")]
        public ContentResult Project_GetMlByKmdm([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysItemsDetailRepository>().GetMlbyKmdm(P(r, "kmdm"), Org(r)));
        }

        [HttpPost("Project_GetSjdm")]
        public ContentResult Project_GetSjdm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var list = Svc<ISysItemsDetailRepository>().Getsjdm(Org(r));
                return list.Select(item => new { Id = item.kmdm, Name = item.kmmc }).ToList();
            });
        }

        [HttpPost("Project_InsertMl")]
        public ContentResult Project_InsertMl([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var kmdm = P(r, "kmdm");
                var sl = PDecimal(r, "sl") ?? 0;
                var list = Svc<ISysItemsDetailRepository>().GetMlbyKmdm(kmdm, Org(r));
                if (list.Count > 0)
                    throw Fail("Danh mục này đã tồn tại, Vui lòng nhập lại!");
                var i = Svc<ISysItemsDetailRepository>().InsertMl(P(r, "kmmc"), kmdm,
                    P(r, "sjkmdm"), PInt(r, "xmlx") ?? 0, PInt(r, "gmlbz") ?? 0, sl,
                    Org(r), Rygh(r), PInt(r, "zt") ?? 1);
                if (i == 0) throw Fail("Thêm thất bại, Vui lòng thử lại sau!");
                return Ok("Thêm thành công!");
            });
        }

        [HttpPost("Project_UpdateMl")]
        public ContentResult Project_UpdateMl([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var i = Svc<ISysItemsDetailRepository>().UpdateMl(P(r, "kmmc"), P(r, "kmdm"),
                    P(r, "sjkmdm"), PInt(r, "xmlx") ?? 0, PInt(r, "gmlbz") ?? 0,
                    PDecimal(r, "sl") ?? 0, Org(r), Rygh(r), PInt(r, "zt") ?? 1);
                if (i == 0) throw Fail("Sửa thất bại, Vui lòng thử lại sau!");
                return Ok("Thêm thành công!");
            });
        }

        #endregion

        #region Registor (Đăng ký truy cập API)

        [HttpPost("Registor_GetRegistorList")]
        public ContentResult Registor_GetRegistorList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                // Gốc nhận org từ client; API ép tổ chức session. accesskey
                // bị cắt khỏi dữ liệu trả về (Safe).
                var rows = Svc<IAccessAuthRepo>().FindList(pagination, Keyword(r), Org(r));
                return Paged(Safe(rows), pagination);
            });
        }

        [HttpPost("Registor_GetRegistorForm")]
        public ContentResult Registor_GetRegistorForm([FromBody] BaseRequest req)
        {
            return Run(req, r => Safe(Svc<IAccessAuthRepo>().FindEntity(Key(r))));
        }

        [HttpPost("Registor_SubmitForm")]
        public ContentResult Registor_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<IAccessAuthRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<AccessAuthEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                if (string.IsNullOrWhiteSpace(entity.RegCode))
                    throw Fail("Vui lòng nhập mã");
                if (string.IsNullOrWhiteSpace(entity.RegName))
                    throw Fail("Vui lòng nhập tên");
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.RegistProcess(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("Registor_GetAccessKey")]
        public ContentResult Registor_GetAccessKey([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Không mở GetAccessKey qua API: action này tạo và lộ khóa truy cập. " +
                "Khóa phải được cấp qua quy trình quản trị riêng, không qua BFF Next.js."));
        }

        #endregion

        #region ReportManagement (Quản lý báo cáo)

        [HttpPost("ReportManagement_GetReportTree")]
        public ContentResult ReportManagement_GetReportTree([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysReportDmnService>().GetReportTree(Keyword(r), P(r, "ReportType"));
                return data.Select(item => TreeRow(item, item.Id.ToString(),
                    item.parentId == null ? null : item.parentId.ToString(),
                    data.Count(t => t.parentId == item.Id) != 0)).ToList();
            });
        }

        [HttpPost("ReportManagement_GetReportMXTree")]
        public ContentResult ReportManagement_GetReportMXTree([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysReportDmnService>().GetReportMXTree(P(r, "ReportId")));
        }

        [HttpPost("ReportManagement_GetReportMXData")]
        public ContentResult ReportManagement_GetReportMXData([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysReportDmnService>().GetReportMXData(P(r, "ReportId")));
        }

        [HttpPost("ReportManagement_SubmitForm")]
        public ContentResult ReportManagement_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var vo = Ent<ReortMXListVO>(r);
                var isSuccess = Svc<ISysReportDmnService>().SubmitForm(vo, P(r, "Type", "type"));
                return OkOrFail(isSuccess);
            });
        }

        [HttpPost("ReportManagement_SubmitFormMain")]
        public ContentResult ReportManagement_SubmitFormMain([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var vo = Ent<ReortMXListVO>(r);
                var isSuccess = Svc<ISysReportDmnService>().SubmitFormMain(vo);
                return OkOrFail(isSuccess);
            });
        }

        [HttpPost("ReportManagement_ReportStopOrON")]
        public ContentResult ReportManagement_ReportStopOrON([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var isSuccess = Svc<ISysReportDmnService>()
                    .ReportStop(P(r, "ReportId"), P(r, "ReportStatus"));
                return OkOrFail(isSuccess);
            });
        }

        [HttpPost("ReportManagement_ReportDel")]
        public ContentResult ReportManagement_ReportDel([FromBody] BaseRequest req)
        {
            return Run(req, r => OkOrFail(Svc<ISysReportDmnService>().ReportDel(P(r, "ReportId"))));
        }

        [HttpPost("ReportManagement_ReportDelMain")]
        public ContentResult ReportManagement_ReportDelMain([FromBody] BaseRequest req)
        {
            return Run(req, r => OkOrFail(Svc<ISysReportDmnService>().ReportDelMain(P(r, "ReportId"))));
        }

        #endregion

        #region Consult (Hội chẩn/tư vấn)

        [HttpPost("Consult_GetDeptList")]
        public ContentResult Consult_GetDeptList([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysDepartmentRepository>()
                .GetDeptListByKeyValue(Org(r), Key(r)));
        }

        [HttpPost("Consult_GetConsultListByDept")]
        public ContentResult Consult_GetConsultListByDept([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysConsultRepo>()
                .GetConsultListByDept(Org(r), P(r, "ksCode")));
        }

        [HttpPost("Consult_InitConsultInfo")]
        public ContentResult Consult_InitConsultInfo([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var ksCode = P(r, "ksCode");
                return new
                {
                    orgId = Org(r),
                    orgName = Svc<ISysOrganizeDmnService>().GetNameByOrgId(Org(r)),
                    ksCode = ksCode,
                    ksmc = Svc<ISysDepartmentRepository>().GetNameByCode(ksCode, Org(r)),
                };
            });
        }

        [HttpPost("Consult_GetExpertListByDept")]
        public ContentResult Consult_GetExpertListByDept([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var list = Svc<ISysConsultDmnService>().GetExpertListByDept(Org(r), P(r, "ksCode"));
                if (list == null) return new List<object>();
                return list.Select(item => Node(item.gh, item.name, item.gh, null,
                    checkstate: list.Count(t => t.gh == item.gh))).ToList();
            });
        }

        [HttpPost("Consult_CreateExpertConsult")]
        public ContentResult Consult_CreateExpertConsult([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var ksCode = P(r, "ksCode");
                var expertList = PList(r, "expert");
                // dot-478: gốc expert rỗng -> Split cho [""] -> Error
                // "Không tìm thấy nhân viên."; PList bỏ rỗng nên phải
                // fail rõ thay vì success 0 phòng khám được tạo.
                if (expertList.Count == 0) throw Fail("Vui lòng chọn chuyên gia.");
                foreach (var gh in expertList)
                {
                    var staff = Svc<ISysStaffRepo>().IQueryable()
                        .Where(p => p.gh == gh && p.OrganizeId == Org(r) && p.zt == "1")
                        .FirstOrDefault();
                    if (staff == null) throw Fail("Không tìm thấy nhân viên.");
                    var entity = new SysConsultEntity
                    {
                        zsmc = staff.Name + "Phòng khám chuyên gia",
                        zsCode = staff.py + "ZJZS",
                        ksCode = ksCode,
                        ys = gh,
                        OrganizeId = Org(r),
                        py = staff.py + "ZJZS",
                        xh = 0,
                    };
                    if (Svc<ISysConsultRepo>().IQueryable()
                        .Any(p => p.zsCode == entity.zsCode && p.OrganizeId == Org(r) && p.zt == "1"))
                        continue;
                    entity.Create();
                    Svc<ISysConsultRepo>().Insert(entity);
                }
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("Consult_CreateNormalConsult")]
        public ContentResult Consult_CreateNormalConsult([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var ksCode = P(r, "ksCode");
                var zssl = PInt(r, "zssl") ?? 0;
                if (zssl < 0 || zssl > 200)
                    throw Fail("Số phòng khám tạo mỗi lần phải từ 0 đến 200.");
                var dept = Svc<ISysDepartmentRepository>().IQueryable()
                    .Where(p => p.Code == ksCode && p.OrganizeId == Org(r) && p.zt == "1")
                    .FirstOrDefault();
                if (dept == null) throw Fail("Không tìm thấy khoa.");
                var maxConsult = Svc<ISysConsultRepo>().IQueryable()
                    .Where(p => p.ksCode == ksCode && p.OrganizeId == Org(r) && p.zt == "1")
                    .OrderByDescending(p => p.xh).FirstOrDefault();
                var num = maxConsult == null ? 0 : maxConsult.xh;
                for (var i = 0; i < zssl; i++)
                {
                    num++;
                    var entity = new SysConsultEntity
                    {
                        zsmc = dept.Name + "Phòng khám" + num,
                        zsCode = ksCode + "zs" + num,
                        ksCode = ksCode,
                        ys = null,
                        OrganizeId = Org(r),
                        py = ksCode + "zs" + num,
                        xh = num,
                    };
                    if (Svc<ISysConsultRepo>().IQueryable()
                        .Any(p => p.zsCode == entity.zsCode && p.OrganizeId == Org(r) && p.zt == "1"))
                        continue;
                    entity.Create();
                    Svc<ISysConsultRepo>().Insert(entity);
                }
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region CommonLibrary (Thư viện dùng chung)

        [HttpPost("CommonLibrary_GetGridJson")]
        public ContentResult CommonLibrary_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var dlCode = P(r, "dlCode");
                var zxyfl = P(r, "zxyfl");
                if (!string.IsNullOrEmpty(zxyfl)) dlCode = zxyfl;
                // dot-1470: luoi goc doc organizeId="*" (thu vien dung chung);
                // BFF truyen orgScope="*" cho rieng action doc nay, Sync van
                // Org(r) to chuc session lam dich.
                var rows = Svc<ICommonLibraryDmnService>().GetPaginationList(ScopeOrg(r), pagination,
                    P(r, "zt"), P(r, "ypflCode"), Keyword(r), P(r, "ypgg"), P(r, "ycmc"), dlCode);
                return Paged(rows, pagination);
            });
        }

        [HttpPost("CommonLibrary_GetFormJson")]
        public ContentResult CommonLibrary_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue ? Svc<ICommonLibraryDmnService>().GetFormJson(keyValue.Value) : null;
            });
        }

        [HttpPost("CommonLibrary_GetPcSelectJson")]
        public ContentResult CommonLibrary_GetPcSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var entityList = Svc<ISysMedicalOrderFrequencyRepo>().GetOrderFrequencyList(Org(r));
                return entityList.Select(item => new { id = item.yzpcCode, text = item.yzpcmc }).ToList();
            });
        }

        [HttpPost("CommonLibrary_Sync")]
        public ContentResult CommonLibrary_Sync([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // Đồng bộ từng id tường minh vào tổ chức session (gốc nhận
                // organizeId từ client); giới hạn 500/lần, không đồng bộ
                // toàn bộ thư viện.
                var organizeId = Org(r);
                var type = P(r, "Type", "type");
                var idList = PIntList(r, "idList");
                if (idList.Count == 0) throw Fail("Vui lòng chọn mục cần đồng bộ");
                if (idList.Count > 500) throw Fail("Mỗi lần chỉ đồng bộ tối đa 500 mục.");
                foreach (var id in idList)
                {
                    if ("yp".Equals(type))
                    {
                        var s = Svc<ISysMedicineBaseRepo>().FindEntity(p => p.ypId == id);
                        if (s == null) throw Fail("Không tìm thấy thuốc trong thư viện chung");
                        var s1 = Svc<ISysMedicinePropertyBaseRepo>().FindEntity(p => p.ypId == id);
                        var sysMedicineEntity = Svc<ISysMedicineRepo>().FindEntity(
                            p => p.ycmc == s.ycmc && p.OrganizeId == organizeId && p.ypmc == s.ypmc);
                        var sysMedicineEntityProperty = s1 == null ? null
                            : Svc<ISysMedicinePropertyRepo>().FindEntity(
                                p => p.OrganizeId == organizeId && p.gjybdm == s1.gjybdm);
                        if (sysMedicineEntity == null && sysMedicineEntityProperty == null)
                            Svc<ICommonLibraryDmnService>().SyncCommonDrug(s, organizeId);
                        else
                            throw Fail("[" + s.ypmc + "]Đã đồng bộ rồi!Vui lòng không tích chọn");
                    }
                    else if ("sfdl".Equals(type))
                    {
                        var s = Svc<ISysChargeCategoryBaseRepo>().FindEntity(p => p.dlId == id);
                        if (s == null) throw Fail("Không tìm thấy nhóm thu phí trong thư viện chung");
                        var sysChargeCategoryEntity = Svc<ISysChargeCategoryRepo>().FindEntity(
                            p => p.dlCode == s.dlCode && p.OrganizeId == organizeId && p.dlmc == s.dlmc);
                        if (sysChargeCategoryEntity == null)
                        {
                            Svc<ICommonLibraryDmnService>().SyncCommonSfdl(s, organizeId);
                            try
                            {
                                var relation = Svc<ISysChargeCategoryTypeRelationRepo>().FindEntity(
                                    p => p.dlCode == s.dlCode && p.OrganizeId == "*");
                                if (relation != null)
                                {
                                    relation.OrganizeId = organizeId;
                                    relation.Id = Guid.NewGuid().ToString();
                                    Svc<ISysChargeCategoryTypeRelationRepo>().Insert(relation);
                                }
                            }
                            catch
                            {
                                continue;
                            }
                        }
                        else
                        {
                            throw Fail("[" + s.dlmc + "]Đã đồng bộ rồi!Vui lòng không tích chọn");
                        }
                    }
                    else if ("hc".Equals(type))
                    {
                        var s = Svc<ISysMedicineBaseRepo>().FindEntity(p => p.ypId == id);
                        if (s == null) throw Fail("Không tìm thấy vật tư trong thư viện chung");
                        var sysMedicineEntity = Svc<ISysMedicineRepo>().FindEntity(
                            p => p.ycmc == s.ycmc && p.OrganizeId == organizeId && p.ypmc == s.ypmc);
                        if (sysMedicineEntity == null)
                            Svc<ICommonLibraryDmnService>().SyncCommonDrug(s, organizeId);
                        else
                            throw Fail("[" + s.ypmc + "]Đã đồng bộ rồi!Vui lòng không tích chọn");
                    }
                    else if ("sfxm".Equals(type))
                    {
                        var s = Svc<ISysChargeItemBaseRepo>().FindEntity(p => p.sfxmId == id);
                        if (s == null) throw Fail("Không tìm thấy hạng mục phí trong thư viện chung");
                        var sysChargeItem = Svc<ISysChargeItemRepo>().FindEntity(
                            p => p.sfxmmc == s.sfxmmc && p.OrganizeId == organizeId && p.sfdlCode == s.sfdlCode);
                        if (sysChargeItem == null)
                            Svc<ICommonLibraryDmnService>().SyncCommonSfxm(s, organizeId);
                        else
                            throw Fail("[" + s.sfxmmc + "]Đã đồng bộ rồi!Vui lòng không tích chọn");
                    }
                    else if ("yzpc".Equals(type))
                    {
                        var s = Svc<ISysMedicalOrderFrequencyRepo>().FindEntity(p => p.yzpcId == id);
                        if (s == null) throw Fail("Không tìm thấy tần suất y lệnh trong thư viện chung");
                        var existing = Svc<ISysMedicalOrderFrequencyRepo>().FindEntity(
                            p => p.yzpcCode == s.yzpcCode && p.OrganizeId == organizeId && p.yzpcmc == s.yzpcmc);
                        if (existing == null)
                        {
                            s.OrganizeId = organizeId;
                            Svc<ISysMedicalOrderFrequencyRepo>().Insert(s);
                        }
                        else
                        {
                            throw Fail("[" + s.yzpcmc + "]Đã đồng bộ rồi!Vui lòng không tích chọn");
                        }
                    }
                    else
                    {
                        throw Fail("Loại đồng bộ không hợp lệ");
                    }
                }
                return Ok("Đồng bộ thành công!");
            });
        }

        [HttpPost("CommonLibrary_SyncYbyp")]
        public ContentResult CommonLibrary_SyncYbyp([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Không mở SyncYbyp qua API: đồng bộ toàn bộ danh mục thuốc BHYT là ghi hàng loạt, " +
                "cần quyết định riêng. Dùng CommonLibrary_Sync với danh sách id tường minh."));
        }

        #endregion

        #region Combination (Tổ hợp/đối chiếu BHYT - chỉ đọc)

        // dot-3075 (pilot vòng 37/38): bảng/view vendor BHYT vắng
        // trên demo DB (xt_mldz của GetMldzxxList; vw_gb_ypxx/
        // G_yb_wm_tcmpat_info_b, vw_gb_clxx/G_yb_mcs_info_b,
        // vw_gb_sfxm/G_yb_ylfuxm_new_list_b của 3 lưới BHYT theo
        // dataSource 1/2) -> SqlException 208 bị ApiControllerBase
        // sanitize thành lỗi kết nối DB chung + BFF 502. Bắt đúng
        // 208 (IsMissingTableError, tiền lệ dot-2413) thành Fail
        // tường minh sub_code VENDOR_TABLE_MISSING nêu tên bảng để
        // BFF hiện rỗng + ghi chú thân thiện; lỗi DB khác ném tiếp
        // như cũ. Không bịa DDL/seed bảng vendor, không trả rỗng
        // giả ở API — quyết định rỗng + ghi chú là của BFF/UI.
        private static T CombinationVendorRead<T>(Func<T> read, string table)
        {
            try
            {
                return read();
            }
            catch (Exception ex)
            {
                if (!IsMissingTableError(ex)) throw;
                var fail = Fail("Bảng danh mục BHYT (" + table + ") " +
                    "chưa có trong cơ sở dữ liệu của môi trường này. " +
                    "Cần cài đặt/nạp bảng vendor rồi thử lại.");
                fail.Code = "VENDOR_TABLE_MISSING";
                throw fail;
            }
        }

        [HttpPost("Combination_GetYpxxList")]
        public ContentResult Combination_GetYpxxList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineDmnService>()
                    .GetPaginationListdm(Org(r), pagination, P(r, "type"), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Combination_GetMldzxxList")]
        public ContentResult Combination_GetMldzxxList([FromBody] BaseRequest req)
        {
            return Run(req, r => CombinationVendorRead(() =>
            {
                var pagination = Page(r, "Id desc");
                var rows = Svc<ISysMedicineDmnService>()
                    .GetPaginationListMldzxx(Org(r), pagination, P(r, "type"), Keyword(r));
                return Paged(rows, pagination);
            }, "xt_mldz"));
        }

        [HttpPost("Combination_GetYpypxxList")]
        public ContentResult Combination_GetYpypxxList([FromBody] BaseRequest req)
        {
            return Run(req, r => CombinationVendorRead(
                () => Svc<ISysMedicineDmnService>().GetYpypxxlist(Org(r),
                    P(r, "ypmc"), P(r, "py"), P(r, "gjybdm"), P(r, "pzwh"), P(r, "dataSource")),
                P(r, "dataSource") == "2" ? "G_yb_wm_tcmpat_info_b" : "vw_gb_ypxx"));
        }

        [HttpPost("Combination_GetClxxList")]
        public ContentResult Combination_GetClxxList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineDmnService>()
                    .GetclxxList(Org(r), pagination, P(r, "type"), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Combination_GetYbclxxList")]
        public ContentResult Combination_GetYbclxxList([FromBody] BaseRequest req)
        {
            return Run(req, r => CombinationVendorRead(
                () => Svc<ISysMedicineDmnService>().GetYbclxxlist(Org(r),
                    P(r, "ypmc"), P(r, "py"), P(r, "gjybdm"), P(r, "pzwh"), P(r, "dataSource")),
                P(r, "dataSource") == "2" ? "G_yb_mcs_info_b" : "vw_gb_clxx"));
        }

        [HttpPost("Combination_GetXmxxList")]
        public ContentResult Combination_GetXmxxList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysMedicineDmnService>()
                    .GetxmxxList(Org(r), pagination, P(r, "type"), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Combination_GetYbxmxxList")]
        public ContentResult Combination_GetYbxmxxList([FromBody] BaseRequest req)
        {
            return Run(req, r => CombinationVendorRead(
                () => Svc<ISysMedicineDmnService>().GetYbxmxxlist(Org(r),
                    P(r, "ypmc"), P(r, "py"), P(r, "gjybdm"), P(r, "pzwh"), P(r, "dataSource")),
                P(r, "dataSource") == "2" ? "G_yb_ylfuxm_new_list_b" : "vw_gb_sfxm"));
        }

        [HttpPost("Combination_SaveYpYb")]
        public ContentResult Combination_SaveYpYb([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Chưa mở ghi đối chiếu BHYT (SaveYpYb) trong vòng này: chỉ đọc danh mục đối chiếu, " +
                "ghi đối chiếu cần quyết định riêng."));
        }

        [HttpPost("Combination_SaveYpcl")]
        public ContentResult Combination_SaveYpcl([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Chưa mở ghi đối chiếu BHYT (SaveYpcl) trong vòng này: chỉ đọc danh mục đối chiếu, " +
                "ghi đối chiếu cần quyết định riêng."));
        }

        [HttpPost("Combination_SaveYpxm")]
        public ContentResult Combination_SaveYpxm([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Chưa mở ghi đối chiếu BHYT (SaveYpxm) trong vòng này: chỉ đọc danh mục đối chiếu, " +
                "ghi đối chiếu cần quyết định riêng."));
        }

        #endregion
    }
}
