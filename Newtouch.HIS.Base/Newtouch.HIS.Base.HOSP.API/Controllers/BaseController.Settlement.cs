using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Linq;
using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;
using Newtouch.HIS.Base.HOSP.Request;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.Entity.Settlement;
using Newtouch.HIS.Domain.Entity.SystemManage;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IDomainServices.Settlement;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.IRepository.Settlement;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;

namespace Newtouch.HIS.Base.HOSP.API.Controllers
{
    /// <summary>dot-147: thanh toán — ChargeCategory/SysChargeClassification/
    /// SysChargeItem (trừ YibaoUploadApi BHYT ngoài)/quan hệ loại phí/tần
    /// suất y lệnh/BH nông nghiệp/phí bệnh án/ủy quyền thuốc/khu-phòng-
    /// giường/GzybBaseInfo (chỉ đọc). orgScope="*" = danh mục dùng chung
    /// (bảng Base) như gốc khi OrganizeId="*"; mặc định tổ chức session.</summary>
    public partial class BaseController
    {
        private static string EnumDesc(Enum value)
        {
            var field = value.GetType().GetField(value.ToString());
            return field?.GetCustomAttribute<DescriptionAttribute>()?.Description ?? value.ToString();
        }

        private static T ConvertEntity<T>(object entity) where T : class, new()
        {
            return JObject.FromObject(entity).ToObject<T>();
        }

        #region ChargeCategory (Phân loại phí - cây)

        [HttpPost("ChargeCategory_GetTreeSelectJson")]
        public ContentResult ChargeCategory_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = ScopeOrg(r);
                var treeidFieldName = P(r, "treeidFieldName") ?? "Code";
                if (org == "*")
                {
                    var data1 = Svc<ISysChargeCategoryBaseRepo>().GetValidList(org);
                    return data1.Select(item => treeidFieldName == "Code"
                        ? Node(item.dlCode, item.dlmc, item.dlCode,
                            (item.ParentId.HasValue && item.ParentId.Value != 0)
                                ? data1.Where(p => p.dlId == item.ParentId).Select(p => p.dlCode).FirstOrDefault()
                                : null)
                        : Node(item.dlId.ToString(), item.dlmc, item.dlId.ToString(),
                            (item.ParentId.HasValue && item.ParentId.Value != 0)
                                ? item.ParentId.ToString() : null)).ToList();
                }
                var data = Svc<ISysChargeCategoryRepo>().GetValidList(org);
                return data.Select(item => treeidFieldName == "Code"
                    ? Node(item.dlCode, item.dlmc, item.dlCode,
                        (item.ParentId.HasValue && item.ParentId.Value != 0)
                            ? data.Where(p => p.dlId == item.ParentId).Select(p => p.dlCode).FirstOrDefault()
                            : null)
                    : Node(item.dlId.ToString(), item.dlmc, item.dlId.ToString(),
                        (item.ParentId.HasValue && item.ParentId.Value != 0)
                            ? item.ParentId.ToString() : null)).ToList();
            });
        }

        [HttpPost("ChargeCategory_GetTreeGridJson")]
        public ContentResult ChargeCategory_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = ScopeOrg(r);
                var keyword = Keyword(r);
                if (org == "*")
                {
                    var data = Svc<ISysChargeCategoryBaseRepo>().GetList(org, P(r, "zt")).ToList();
                    if (!string.IsNullOrEmpty(keyword))
                    {
                        data = TreeFilter(data, t => t.dlmc != null && t.dlmc.Contains(keyword),
                            t => t.dlId.ToString(),
                            t => (t.ParentId.HasValue && t.ParentId.Value != 0) ? t.ParentId.ToString() : null);
                    }
                    return data.Select(item => TreeRow(item, item.dlId.ToString(),
                        (item.ParentId.HasValue && item.ParentId.Value != 0) ? item.ParentId.ToString() : null,
                        data.Count(t => t.ParentId == item.dlId) != 0)).ToList();
                }
                var list = Svc<ISysChargeCategoryRepo>().GetList(org, P(r, "zt")).ToList();
                if (!string.IsNullOrEmpty(keyword))
                {
                    list = TreeFilter(list, t => t.dlmc != null && t.dlmc.Contains(keyword),
                        t => t.dlId.ToString(),
                        t => (t.ParentId.HasValue && t.ParentId.Value != 0) ? t.ParentId.ToString() : null);
                }
                return list.Select(item => TreeRow(item, item.dlId.ToString(),
                    (item.ParentId.HasValue && item.ParentId.Value != 0) ? item.ParentId.ToString() : null,
                    list.Count(t => t.ParentId == item.dlId) != 0)).ToList();
            });
        }

        [HttpPost("ChargeCategory_GetFormJson")]
        public ContentResult ChargeCategory_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                if (!keyValue.HasValue) return null;
                return ScopeOrg(r) == "*"
                    ? (object)Svc<ISysChargeCategoryBaseRepo>().GetForm(keyValue.Value)
                    : Svc<ISysChargeCategoryRepo>().GetForm(keyValue.Value);
            });
        }

        [HttpPost("ChargeCategory_SubmitForm")]
        public ContentResult ChargeCategory_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = ScopeOrg(r);
                var keyValue = KeyInt(r);
                object old = null;
                if (keyValue.HasValue)
                {
                    old = org == "*"
                        ? (object)Svc<ISysChargeCategoryBaseRepo>().GetForm(keyValue.Value)
                        : Svc<ISysChargeCategoryRepo>().GetForm(keyValue.Value);
                }
                var entity = Ent<SysChargeCategoryEntity>(r, old);
                if (string.IsNullOrWhiteSpace(entity.mzprintreportcode))
                    entity.mzprintreportcode = entity.dlCode;
                if (string.IsNullOrWhiteSpace(entity.mzprintbillcode))
                    entity.mzprintbillcode = entity.dlCode;
                if (keyValue.HasValue && keyValue.Value > 0 && keyValue.Value == entity.ParentId)
                    throw Fail("Chọn nhóm lớn cấp trên sai");
                if (!string.IsNullOrWhiteSpace(entity.fjCode))
                {
                    if (!int.TryParse(entity.fjCode, out var fjCodeVal))
                        throw Fail("Phân loại sở thuộc không đúng định dạng.");
                    entity.fjmc = GetFjmcByCode(fjCodeVal, org, keyValue);
                }
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(org, allowStar: true);
                ForceIdentity(entity, r, org, keyValue.HasValue);
                if (org == "*")
                    Svc<ISysChargeCategoryBaseRepo>()
                        .SubmitForm(ConvertEntity<SysChargeCategoryBaseEntity>(entity), keyValue);
                else
                    Svc<ISysChargeCategoryRepo>().SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        private string GetFjmcByCode(int fjCodeVal, string org, int? keyValue)
        {
            switch (fjCodeVal)
            {
                case 1002:
                    return "Phi kiem tra";
                case 1001:
                    var storedFjmc = GetStoredFjmc(org, keyValue);
                    if (storedFjmc == "Phi thuoc Tay y" || storedFjmc == "Phi thuoc thanh pham Dong y")
                        return storedFjmc;
                    return EnumSffjdlmc.PhiThuoc.ToString();
                default:
                    return ((EnumSffjdlmc)fjCodeVal).ToString();
            }
        }

        private string GetStoredFjmc(string org, int? keyValue)
        {
            if (!keyValue.HasValue || keyValue.Value <= 0) return null;
            if (org == "*")
                return Svc<ISysChargeCategoryBaseRepo>()
                    .FindEntity(val => val.dlId == keyValue.Value)?.fjmc;
            return Svc<ISysChargeCategoryRepo>()
                .FindEntity(val => val.dlId == keyValue.Value)?.fjmc;
        }

        [HttpPost("ChargeCategory_UpdateZt")]
        public ContentResult ChargeCategory_UpdateZt([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var dlId = PInt(r, "dlId", "keyValue");
                if (!dlId.HasValue) throw Fail("Thao tác thất bại.");
                var zt = P(r, "zt");
                if (ScopeOrg(r) == "*")
                {
                    var entity = Svc<ISysChargeCategoryBaseRepo>().FindEntity(val => val.dlId == dlId.Value);
                    if (entity == null) throw Fail("Thao tác thất bại.");
                    entity.zt = zt;
                    Svc<ISysChargeCategoryBaseRepo>().Update(entity);
                }
                else
                {
                    var entity = Svc<ISysChargeCategoryRepo>().FindEntity(val => val.dlId == dlId.Value);
                    if (entity == null) throw Fail("Thao tác thất bại.");
                    entity.zt = zt;
                    Svc<ISysChargeCategoryRepo>().Update(entity);
                }
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysChargeClassification (Danh mục phân loại phí)

        [HttpPost("SysChargeClassification_GetTreeSelectJson")]
        public ContentResult SysChargeClassification_GetTreeSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysChargeClassificationRepo>().GetValidList(Org(r));
                var treeidFieldName = P(r, "treeidFieldName") ?? "Code";
                return data.Select(item => treeidFieldName == "Code"
                    ? Node(item.flCode, item.flmc, item.flCode,
                        (item.ParentId.HasValue && item.ParentId.Value != 0)
                            ? data.Where(p => p.flId == item.ParentId).Select(p => p.flCode).FirstOrDefault()
                            : null)
                    : Node(item.flId.ToString(), item.flmc, item.flId.ToString(),
                        (item.ParentId.HasValue && item.ParentId.Value != 0)
                            ? item.ParentId.ToString() : null)).ToList();
            });
        }

        [HttpPost("SysChargeClassification_GetTreeGridJson")]
        public ContentResult SysChargeClassification_GetTreeGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysChargeClassificationRepo>().GetList(Keyword(r), Org(r));
                return data.Select(item => TreeRow(item, item.flId.ToString(),
                    (item.ParentId.HasValue && item.ParentId.Value != 0) ? item.ParentId.ToString() : null,
                    data.Count(t => t.ParentId == item.flId) != 0)).ToList();
            });
        }

        [HttpPost("SysChargeClassification_GetFormJson")]
        public ContentResult SysChargeClassification_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue
                    ? Svc<ISysChargeClassificationRepo>().GetForm(keyValue.Value) : null;
            });
        }

        [HttpPost("SysChargeClassification_SubmitForm")]
        public ContentResult SysChargeClassification_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysChargeClassificationRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.GetForm(keyValue.Value) : null;
                var entity = Ent<SysChargeClassificationEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                if (Svc<ISysOrganizeDmnService>().IsHasLowerOrganize(Org(r)))
                    throw Fail("Vui lòng chọn tổ chức(không có cơ sở cấp dưới)");
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysChargeItem (Hạng mục phí)

        [HttpPost("SysChargeItem_GetGridJson")]
        public ContentResult SysChargeItem_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var org = ScopeOrg(r);
                if (org != "*" && !Svc<ISysOrganizeDmnService>().IsMedicalOrganize(org))
                    return EmptyPaged(pagination);
                var rows = Svc<ISysChargeItemDmnService>().GetPagintionList(org, pagination,
                    P(r, "sfdl"), P(r, "zt"), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysChargeItem_GetFormJson")]
        public ContentResult SysChargeItem_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                if (!keyValue.HasValue) return null;
                return ScopeOrg(r) == "*"
                    ? (object)Svc<ISysChargeItemBaseRepo>().GetForm(keyValue.Value)
                    : Svc<ISysChargeItemRepo>().GetForm(keyValue.Value);
            });
        }

        [HttpPost("SysChargeItem_SubmitForm")]
        public ContentResult SysChargeItem_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = ScopeOrg(r);
                var keyValue = KeyInt(r);
                object old = null;
                if (keyValue.HasValue)
                {
                    old = org == "*"
                        ? (object)Svc<ISysChargeItemBaseRepo>().GetForm(keyValue.Value)
                        : Svc<ISysChargeItemRepo>().GetForm(keyValue.Value);
                }
                var entity = Ent<SysChargeItemEntity>(r, old);
                var isEdit = keyValue.HasValue;
                ApplyFlag(entity, r, "ssbz", isEdit, "0");
                ApplyFlag(entity, r, "tsbz", isEdit, "0");
                ApplyFlag(entity, r, "sfbz", isEdit, "0");
                ApplyFlag(entity, r, "zt", isEdit);
                RequireMedicalOrg(org, allowStar: true);
                ForceIdentity(entity, r, org, isEdit);
                if (org == "*")
                    Svc<ISysChargeItemBaseRepo>()
                        .SubmitForm(ConvertEntity<SysChargeItemBaseEntity>(entity), keyValue);
                else
                    Svc<ISysChargeItemRepo>().SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysChargeItem_UpdateZt")]
        public ContentResult SysChargeItem_UpdateZt([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var org = ScopeOrg(r);
                RequireMedicalOrg(org, allowStar: true);
                var sfxmId = PInt(r, "sfxmId", "keyValue");
                if (!sfxmId.HasValue) throw Fail("Thao tác thất bại.");
                var zt = P(r, "zt");
                if (org == "*")
                {
                    var entity = Svc<ISysChargeItemBaseRepo>().FindEntity(p => p.sfxmId == sfxmId.Value);
                    if (entity == null) throw Fail("Thao tác thất bại.");
                    entity.zt = zt;
                    entity.LastModifyTime = DateTime.Now;
                    Svc<ISysChargeItemBaseRepo>().Update(entity);
                }
                else
                {
                    var entity = Svc<ISysChargeItemRepo>().FindEntity(p => p.sfxmId == sfxmId.Value);
                    if (entity == null) throw Fail("Thao tác thất bại.");
                    entity.zt = zt;
                    entity.LastModifyTime = DateTime.Now;
                    Svc<ISysChargeItemRepo>().Update(entity);
                }
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysChargeItem_YibaoUploadApi")]
        public ContentResult SysChargeItem_YibaoUploadApi([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Không mở YibaoUploadApi qua API: đồng bộ hạng mục phí lên hệ thống BHYT bên ngoài, " +
                "không giả lập trong vòng chuyển đổi này."));
        }

        [HttpPost("SysChargeItem_GetYbbxblData")]
        public ContentResult SysChargeItem_GetYbbxblData([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysChargeItemDmnService>().Getybbxbldata(Key(r), Org(r)));
        }

        [HttpPost("SysChargeItem_SaveYbblValue")]
        public ContentResult SysChargeItem_SaveYbblValue([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var list = new List<Sh_YbfyxzblEntity>();
                var token = ExtraToken(r, "entityList") ?? ExtraToken(r, "list") ?? ExtraToken(r, "data");
                if (token is JArray ja)
                    list = ja.ToObject<List<Sh_YbfyxzblEntity>>() ?? list;
                Svc<ISysChargeItemDmnService>().SaveYbblValue(list,
                    P(r, "xmbm"), P(r, "xmmc"), Org(r), Rygh(r));
                return Ok("Thao tác thành công");
            });
        }

        #endregion

        #region SysChargeCategoryTypeRelation (Quan hệ loại phí)

        [HttpPost("SysChargeCategoryTypeRelation_GetGridJson")]
        public ContentResult SysChargeCategoryTypeRelation_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysChargeCategoryTypeRelationRepo>().GetList(Org(r), Keyword(r)));
        }

        [HttpPost("SysChargeCategoryTypeRelation_GetFormJson")]
        public ContentResult SysChargeCategoryTypeRelation_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysChargeCategoryTypeRelationRepo>().FindEntity(Key(r)));
        }

        [HttpPost("SysChargeCategoryTypeRelation_SubmitForm")]
        public ContentResult SysChargeCategoryTypeRelation_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysChargeCategoryTypeRelationRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.FindEntity(keyValue) : null;
                var entity = Ent<SysChargeCategoryTypeRelationEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysMedicalOrderFrequency (Tần suất y lệnh)

        [HttpPost("SysMedicalOrderFrequency_GetGridJson")]
        public ContentResult SysMedicalOrderFrequency_GetGridJson([FromBody] BaseRequest req)
        {
            // dot-1477: ScopeOrg nhu ChargeCategory/SysChargeItem de tab
            // Tan suat y lenh cua CommonLibrary doc duoc thu vien chung
            // orgScope="*" (goc GetGridJson(keyword, orgId="*"),
            // Index.cshtml gridList5); khong orgScope thi van Org session
            // nhu trang tan suat thuong.
            return Run(req, r => Svc<ISysMedicalOrderFrequencyRepo>()
                .GetOrderFrequencyList(ScopeOrg(r), Keyword(r)));
        }

        [HttpPost("SysMedicalOrderFrequency_GetFormJson")]
        public ContentResult SysMedicalOrderFrequency_GetFormJson([FromBody] BaseRequest req)
        {
            // dot-1480: form CommonLibrary SysMedicalOrderFrequencyForm
            // orgId="*" preload GetFormJson(yzpcId, orgId) goc; ScopeOrg
            // de doc ban ghi "*" khi BFF cap orgScope, khong marker van
            // Org session nhu trang tan suat thuong.
            return Run(req, r => Svc<ISysMedicalOrderFrequencyRepo>()
                .GetOrderFrequencyEntity(KeyInt(r, "yzpcId", "keyValue"), ScopeOrg(r)));
        }

        [HttpPost("SysMedicalOrderFrequency_SubmitForm")]
        public ContentResult SysMedicalOrderFrequency_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicalOrderFrequencyRepo>();
                var yzpcId = KeyInt(r, "yzpcId", "keyValue");
                // dot-1480: SubmitForm goc nhan entity.OrganizeId tu form
                // (CommonLibrary orgId="*", trang thuong org session);
                // ScopeOrg nhu ChargeCategory/SysChargeItem, cung bang
                // xt_yzpc, repo kiem trung theo entity.OrganizeId.
                // DeleteForm giu Org: goc CommonLibrary khong co nut xoa.
                var org = ScopeOrg(r);
                var old = yzpcId.HasValue ? repo.GetOrderFrequencyEntity(yzpcId.Value, org) : null;
                var entity = Ent<SysMedicalOrderFrequencyEntity>(r, old);
                entity.zbz = entity.zbz ?? "";
                ApplyFlag(entity, r, "zt", yzpcId.HasValue);
                ForceIdentity(entity, r, org, yzpcId.HasValue);
                repo.SubmitForm(entity, yzpcId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysMedicalOrderFrequency_DeleteForm")]
        public ContentResult SysMedicalOrderFrequency_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var yzpcId = KeyInt(r, "yzpcId", "keyValue");
                if (!yzpcId.HasValue) throw Fail("Vui lòng chọn tần suất y lệnh cần xóa");
                Svc<ISysMedicalOrderFrequencyRepo>().DeleteForm(Org(r), yzpcId.Value);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysAgriInsuranceChargeCategory / SysMedicalRecordChargeCategory

        [HttpPost("SysAgriInsuranceChargeCategory_GetListSelectJson")]
        public ContentResult SysAgriInsuranceChargeCategory_GetListSelectJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysAgriInsuranceChargeCategoryRepo>().GetValidList(Org(r)));
        }

        [HttpPost("SysAgriInsuranceChargeCategory_GetGridJson")]
        public ContentResult SysAgriInsuranceChargeCategory_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysAgriInsuranceChargeCategoryRepo>().GetList(Org(r), Keyword(r)));
        }

        [HttpPost("SysAgriInsuranceChargeCategory_GetFormJson")]
        public ContentResult SysAgriInsuranceChargeCategory_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue
                    ? Svc<ISysAgriInsuranceChargeCategoryRepo>().GetForm(keyValue.Value) : null;
            });
        }

        [HttpPost("SysAgriInsuranceChargeCategory_SubmitForm")]
        public ContentResult SysAgriInsuranceChargeCategory_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysAgriInsuranceChargeCategoryRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.GetForm(keyValue.Value) : null;
                var entity = Ent<SysAgriInsuranceChargeCategoryEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysMedicalRecordChargeCategory_GetListSelectJson")]
        public ContentResult SysMedicalRecordChargeCategory_GetListSelectJson([FromBody] BaseRequest req)
        {
            // dot-1627: gốc SysChargeItem/Form organizeId=session còn
            // CommonLibrary/ChargeItemForm organizeId="*" — ScopeOrg
            // giữ cả hai (orgScope="*" chỉ qua BFF marker thư viện).
            return Run(req, r => Svc<ISysMedicalRecordChargeCategoryRepo>().GetValidList(ScopeOrg(r)));
        }

        [HttpPost("SysMedicalRecordChargeCategory_GetGridJson")]
        public ContentResult SysMedicalRecordChargeCategory_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicalRecordChargeCategoryRepo>().GetList(Org(r), Keyword(r)));
        }

        [HttpPost("SysMedicalRecordChargeCategory_GetFormJson")]
        public ContentResult SysMedicalRecordChargeCategory_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var keyValue = KeyInt(r);
                return keyValue.HasValue
                    ? Svc<ISysMedicalRecordChargeCategoryRepo>().GetForm(keyValue.Value) : null;
            });
        }

        [HttpPost("SysMedicalRecordChargeCategory_SubmitForm")]
        public ContentResult SysMedicalRecordChargeCategory_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicalRecordChargeCategoryRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.GetForm(keyValue.Value) : null;
                var entity = Ent<SysMedicalRecordChargeCategoryEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysMedicineAuthority (Ủy quyền thuốc)

        [HttpPost("SysMedicineAuthority_GetGridJson")]
        public ContentResult SysMedicineAuthority_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repoList = Svc<ISysMedicineAuthorityRepo>().GetList(Org(r), Keyword(r));
                var list = new List<SysMedicineAuthorityVO>();
                foreach (var repo in repoList)
                {
                    var obj = ConvertEntity<SysMedicineAuthorityVO>(repo);
                    if (repo.rel_lxcode == "1")
                    {
                        obj.rel_lxname = "Thuốc đặc biệt";
                        obj.rel_name = EnumDesc((EnumYpsx)int.Parse(obj.rel_value));
                    }
                    else if (repo.rel_lxcode == "2")
                    {
                        obj.rel_lxname = "Nhóm thu phí lớn";
                        var sfdl = Svc<ISysChargeCategoryRepo>().FindEntity(
                            p => p.dlCode == obj.rel_value && p.OrganizeId == Org(r) && p.zt == "1");
                        obj.rel_name = sfdl != null ? sfdl.dlmc : "";
                    }
                    else if (repo.rel_lxcode == "3")
                    {
                        obj.rel_lxname = "Kháng sinh";
                        obj.rel_name = EnumDesc((EnumKss)int.Parse(obj.rel_value));
                    }
                    list.Add(obj);
                }
                return list;
            });
        }

        [HttpPost("SysMedicineAuthority_GetFormJson")]
        public ContentResult SysMedicineAuthority_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineAuthorityRepo>().GetForm(Key(r)));
        }

        [HttpPost("SysMedicineAuthority_SubmitForm")]
        public ContentResult SysMedicineAuthority_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineAuthorityRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.GetForm(keyValue) : null;
                var entity = Ent<SysMedicineAuthorityEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region SysMedicineAuthorityRelation (Quan hệ ủy quyền thuốc)

        [HttpPost("SysMedicineAuthorityRelation_GetGridJson")]
        public ContentResult SysMedicineAuthorityRelation_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "gh asc");
                var rows = Svc<ISysMedicineAuthorityRelationDmnService>()
                    .GetStaffPaginationList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysMedicineAuthorityRelation_GetGridQx")]
        public ContentResult SysMedicineAuthorityRelation_GetGridQx([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "gh asc");
                // Gốc bọc phân trang; API trả list phẳng (frontend kind
                // rows), vẫn nhận page/rows để giới hạn số dòng.
                return Svc<ISysMedicineAuthorityRelationDmnService>()
                    .GetGridQx(pagination, P(r, "gh"), Org(r), Keyword(r));
            });
        }

        [HttpPost("SysMedicineAuthorityRelation_GetFormJson")]
        public ContentResult SysMedicineAuthorityRelation_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysMedicineAuthorityRelationRepo>().GetForm(Key(r)));
        }

        [HttpPost("SysMedicineAuthorityRelation_SubmitForm")]
        public ContentResult SysMedicineAuthorityRelation_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysMedicineAuthorityRelationRepo>();
                var keyValue = Key(r);
                var old = !string.IsNullOrWhiteSpace(keyValue) ? repo.GetForm(keyValue) : null;
                var entity = Ent<SysMedicineAuthorityRelationEntity>(r, old);
                ApplyFlag(entity, r, "zt", !string.IsNullOrWhiteSpace(keyValue));
                ForceIdentity(entity, r, Org(r), !string.IsNullOrWhiteSpace(keyValue));
                repo.SubmitForm(entity, keyValue);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysMedicineAuthorityRelation_GetAuthorityList")]
        public ContentResult SysMedicineAuthorityRelation_GetAuthorityList([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var gh = P(r, "gh");
                var authorityList = Svc<ISysMedicineAuthorityRepo>().GetValidList(Org(r), Keyword(r));
                var current = new List<SysMedicineAuthorityRelationVO>();
                if (!string.IsNullOrWhiteSpace(gh))
                {
                    current = Svc<ISysMedicineAuthorityRelationDmnService>()
                        .GetListBygh(gh, Org(r), Keyword(r)).ToList();
                }
                var treeList = new List<object>
                {
                    Node("1", "Thuốc đặc biệt", "tsypbz", null, hasChildren: true),
                    Node("2", "Nhóm thu phí lớn", "sfdlCode", null, hasChildren: true),
                    Node("3", "Kháng sinh", "kssCode", null, hasChildren: true),
                };
                foreach (var item in authorityList)
                {
                    treeList.Add(Node(item.qxId, item.qxmc, item.qxCode, item.rel_lxcode,
                        checkstate: current.Count(t => t.qxId == item.qxId)));
                }
                return treeList;
            });
        }

        [HttpPost("SysMedicineAuthorityRelation_UpdateAuthority")]
        public ContentResult SysMedicineAuthorityRelation_UpdateAuthority([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                // dot-478: thiếu gh domain return im lặng (success giả);
                // AuthorityList rỗng tường minh = xóa hết ủy quyền như
                // gốc Split, vắng mặt = giữ nguyên (PListOrClear).
                Require(P(r, "gh"), "Vui lòng chọn nhân viên");
                Svc<ISysMedicineAuthorityRelationRepo>().UpdateAuthority(P(r, "gh"), Org(r),
                    PListOrClear(r, "AuthorityList", "authorityList"));
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region Ward / SysWardRoom / SysWardBed (Khu - phòng - giường bệnh)

        [HttpPost("Ward_GetGridJson")]
        public ContentResult Ward_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysWardRepo>().GetPagintionList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("Ward_Selectzccx")]
        public ContentResult Ward_Selectzccx([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysWardRepo>().Selectzccx(Org(r), PInt(r, "xz") ?? 0));
        }

        [HttpPost("Ward_GetFormJson")]
        public ContentResult Ward_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysWardRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("Ward_SubmitForm")]
        public ContentResult Ward_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysWardRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysWardEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                RequireMedicalOrg(Org(r));
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("SysWardRoom_GetGridJson")]
        public ContentResult SysWardRoom_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                var rows = Svc<ISysWardRoomDmnService>()
                    .GetPagintionList(pagination, Org(r), Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysWardRoom_GetFormJson")]
        public ContentResult SysWardRoom_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysWardRoomRepo>().FindEntity(KeyInt(r)));
        }

        [HttpPost("SysWardRoom_SubmitForm")]
        public ContentResult SysWardRoom_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var repo = Svc<ISysWardRoomRepo>();
                var keyValue = KeyInt(r);
                var old = keyValue.HasValue ? repo.FindEntity(keyValue.Value) : null;
                var entity = Ent<SysWardRoomEntity>(r, old);
                ApplyFlag(entity, r, "zt", keyValue.HasValue);
                ForceIdentity(entity, r, Org(r), keyValue.HasValue);
                repo.submitForm(entity, keyValue);
                return Ok("Thao tác thành công");
            });
        }

        [HttpPost("SysWardRoom_GetWardRoomValidSelect")]
        public ContentResult SysWardRoom_GetWardRoomValidSelect([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysWardRoomDmnService>().GetWardRoomListValid(Org(r), P(r, "bqCode"));
                return data.Select(item => Node(item.bfCode, item.bfNo, item.bfCode, "0")).ToList();
            });
        }

        [HttpPost("SysWardBed_GetWardBindSelect")]
        public ContentResult SysWardBed_GetWardBindSelect([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var data = Svc<ISysWardRepo>().SelectWardList(Org(r));
                return data.Select(item => Node(item.bqCode, item.bqmc, item.bqCode, "0")).ToList();
            });
        }

        [HttpPost("SysWardBed_GetGridJson")]
        public ContentResult SysWardBed_GetGridJson([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "CreateTime desc");
                if (!Svc<ISysOrganizeDmnService>().IsMedicalOrganize(Org(r)))
                    return EmptyPaged(pagination);
                var rows = Svc<ISysWardBedDmnService>()
                    .GetPagintionList(Org(r), pagination, Keyword(r));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("SysWardBed_GetFormJson")]
        public ContentResult SysWardBed_GetFormJson([FromBody] BaseRequest req)
        {
            return Run(req, r => Svc<ISysWardBedDmnService>()
                .GetWardBedList(KeyInt(r, "cwId", "keyValue"), Org(r)).FirstOrDefault());
        }

        [HttpPost("SysWardBed_SubmitForm")]
        public ContentResult SysWardBed_SubmitForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var cwId = KeyInt(r, "cwId", "keyValue");
                var old = cwId.HasValue
                    ? Svc<ISysWardBedDmnService>().GetWardBedList(cwId.Value, Org(r)).FirstOrDefault()
                    : null;
                var entity = Ent<SysWardBedEntity>(r, old);
                ApplyFlag(entity, r, "jcbz", cwId.HasValue, "0");
                ApplyFlag(entity, r, "zt", cwId.HasValue);
                ForceIdentity(entity, r, Org(r), cwId.HasValue);
                Svc<ISysWardBedRepo>().SubmitForm(entity, cwId);
                return Ok("Thao tác thành công.");
            });
        }

        [HttpPost("SysWardBed_DeleteForm")]
        public ContentResult SysWardBed_DeleteForm([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var cwId = KeyInt(r, "cwId", "keyValue");
                if (!cwId.HasValue) throw Fail("Vui lòng chọn giường bệnh cần xóa");
                Svc<ISysWardBedRepo>().DeleteForm(cwId.Value, Org(r));
                return Ok("Thao tác thành công.");
            });
        }

        #endregion

        #region GzybBaseInfo (Cơ sở dữ liệu BHYT - chỉ đọc)

        [HttpPost("GzybBaseInfo_GetGzybItemCode_MaxLsh")]
        public ContentResult GzybBaseInfo_GetGzybItemCode_MaxLsh([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                try
                {
                    return new { maxlsh = Svc<IGzybBaseInfoDmnService>().GetItemCodeMaxLsh() };
                }
                catch
                {
                    return new { maxlsh = (int?)null };
                }
            });
        }

        [HttpPost("GzybBaseInfo_GetVer")]
        public ContentResult GzybBaseInfo_GetVer([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var tbname = P(r, "tbname");
                switch (tbname)
                {
                    case "1301": tbname = "G_yb_wm_tcmpat_info_b"; break;
                    case "1302": tbname = "G_yb_tcmherb_info_b"; break;
                    case "1303": tbname = "G_yb_selfprep_info_b"; break;
                    case "1305": tbname = "G_yb_trt_serv_b"; break;
                    case "1306": tbname = "G_yb_mcs_info_b"; break;
                    case "1307": tbname = "G_yb_diag_list_b"; break;
                    case "1308": tbname = "G_yb_oprn_std_b"; break;
                    case "1309": tbname = "G_yb_opsp_dise_list_b"; break;
                    case "1310": tbname = "G_yb_dise_setl_list_b"; break;
                    case "1311": tbname = "G_yb_daysrg_trt_list_b"; break;
                    case "1313": tbname = "G_yb_tmor_mpy_b"; break;
                    case "1314": tbname = "G_yb_tcm_diag_b"; break;
                    case "1315": tbname = "G_yb_tcmsymp_type_b"; break;
                }
                return new
                {
                    bbh = Svc<IGzybBaseInfoDmnService>().Header(tbname?.Trim()) ?? "0",
                };
            });
        }

        [HttpPost("GzybBaseInfo_CatalogueData")]
        public ContentResult GzybBaseInfo_CatalogueData([FromBody] BaseRequest req)
        {
            return Run(req, r =>
            {
                var pagination = Page(r, "VER desc");
                var rows = Svc<IGzybBaseInfoDmnService>()
                    .Get_G_yb_mluCommon_Info(pagination, P(r, "tbname"), P(r, "key", "keyword"));
                return Paged(rows, pagination);
            });
        }

        [HttpPost("GzybBaseInfo_SaveCodeConstrast")]
        public ContentResult GzybBaseInfo_SaveCodeConstrast([FromBody] BaseRequest req)
        {
            return Run(req, r => Blocked(
                "Chưa mở ghi đối chiếu mã BHYT (SaveCodeConstrast) trong vòng này: chỉ đọc danh mục " +
                "BHYT, ghi đối chiếu cần quyết định riêng."));
        }

        #endregion
    }
}
