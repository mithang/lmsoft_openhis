using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using NewtouchHIS.Lib.Base.Utilities;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.IRepository;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
using Newtouch.PDS.Requset.PharmacyDepartment;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Extension;
using Newtouch.Tools;

namespace Newtouch.HIS.Application
{
    /// <summary>
    /// Khoa dược hệ thống
    /// </summary>
    public class SysPharmacyDepartmentApp : AppBase, ISysPharmacyDepartmentApp
    {
        private readonly ISysMedicineDmnService _sysMedicineDmnService;
        private readonly IPharmacyDmnService _pharmacyDmnService;
        private readonly ISysPharmacyDrugRepo _sysPharmacyDrugRepo;

        public SysPharmacyDepartmentApp(ISysMedicineDmnService sysMedicineDmnService, IPharmacyDmnService pharmacyDmnService, ISysPharmacyDrugRepo sysPharmacyDrugRepo)
        {
            _sysMedicineDmnService = sysMedicineDmnService;
            _pharmacyDmnService = pharmacyDmnService;
            _sysPharmacyDrugRepo = sysPharmacyDrugRepo;
        }

        /// <summary>
        /// Lấy tổ chức được ủy quyền cho thuốc đó
        /// </summary>
        /// <param name="ypId"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public List<SysPharmacyDepartmentVEntity> EmpowermentPharmacyDepartmentQuery(string ypId, string organizeId,
            string forwardToken = null, string forwardTokenType = null)
        {
            var reqObj = new
            {
                ypId = ypId,
                organizeId = organizeId,
                TimeStamp = DateTime.Now
            };
            var apiResp = SitePdsApiHelper.Request<APIRequestHelper.DefaultResponse>("api/PharmacyDepartment/EmpowermentPharmacyDepartmentQuery", reqObj, 1, forwardToken, forwardTokenType);
            // dot-247: data null (auth/nghiệp vụ phía PDS lỗi) -> lỗi tường
            // minh thay vì NullReferenceException như trước.
            if (apiResp == null || apiResp.data == null)
                throw new NewtouchHIS.Lib.Base.Exceptions.FailedException(
                    apiResp != null && !string.IsNullOrWhiteSpace(apiResp.sub_msg) ? apiResp.sub_msg
                    : "Không lấy được danh sách khoa dược được ủy quyền từ PDS.");
            var response = apiResp.data.ToString();
            return response.ToObject<List<SysPharmacyDepartmentVEntity>>();
        }

        /// <summary>
        /// Ủy quyền khoa dược
        /// </summary>
        /// <param name="ypId"></param>
        /// <param name="ypCode"></param>
        /// <param name="organizeId"></param>
        /// <param name="userCode"></param>
        /// <param name="epds"></param>
        /// <returns></returns>
        public string SubmitEmpowermentPharmacyDepartment(int? ypId, string ypCode, string organizeId, string userCode, List<string> epds,
            string forwardToken = null, string forwardTokenType = null)
        {
            if (epds == null || epds.Count == 0) return "";

            var ypxx = _sysMedicineDmnService.SelectMedicineInfo(ypCode, organizeId);
            if (ypxx == null) return string.Format("Ủy quyền nhà thuốc thất bại,theo mã thuốc [{0}] không tìm thấy thông tin thuốc", ypCode);
            var yfbmyp = _pharmacyDmnService.SelectDepartmentMedicine(ypxx.dlCode, organizeId);

            return ypId == null ? NewEpd(yfbmyp, ypxx, epds, forwardToken, forwardTokenType)
                : UpdateEpd(yfbmyp, ypxx, epds, forwardToken, forwardTokenType);
        }

        /// <summary>
        /// Thêm ủy quyền khoa dược
        /// </summary>
        /// <param name="yfbmyp"></param>
        /// <param name="ypxx"></param>
        /// <param name="epds"></param>
        /// <returns></returns>
        private string NewEpd(IList<PharmacyDepartmentOpenMedicineRepoVO> yfbmyp, SysMedicineVO ypxx, List<string> epds,
            string forwardToken = null, string forwardTokenType = null)
        {
            var result = new StringBuilder();
            epds.Distinct().ToList().ForEach(p =>
            {
                if (yfbmyp == null || yfbmyp.Count == 0)
                {
                    result.Append(InsertSysPharmacyDrug(p, ypxx));
                }
                else if (yfbmyp.All(o => o.yfbmCode != p))
                {
                    result.Append(InsertSysPharmacyDrug(p, ypxx));
                }
                var reqObj = new EmpowermentPharmacyDepartmentRequestDto
                {
                    bmypId = Guid.NewGuid().ToString(),
                    yfbmCode = p,
                    Ypdm = ypxx.ypCode,
                    OrganizeId = ypxx.OrganizeId,
                    Ypkw = "",
                    Zcxh = "",
                    px = null,
                    Pxfs1 = "",
                    Pxfs2 = "",
                    Kcsx = 0,
                    Kcxx = 0,
                    Jhd = 0,
                    Jhl = 0,
                    Ypsxdm = null,
                    Sysx = 0,
                    Ylsx = 0,
                    zt = "1",
                    CreateTime = DateTime.Now,
                    CreatorCode = ypxx.CreatorCode,
                    LastModifierCode = "",
                    LastModifyTime = null,
                    Timestamp = DateTime.Now
                };
                var apiResp = SitePdsApiHelper.Request<APIRequestHelper.DefaultResponse>("api/PharmacyDepartment/EmpowermentPharmacyDepartment", reqObj, 1, forwardToken, forwardTokenType);
                var response = apiResp != null && apiResp.data != null ? apiResp.data.ToString()
                    : (apiResp != null && !string.IsNullOrWhiteSpace(apiResp.sub_msg) ? apiResp.sub_msg + ";"
                        : "Ủy quyền khoa dược qua PDS thất bại;");
                if (!string.IsNullOrWhiteSpace(response)) result.Append(response);
            });
            return result.ToString();
        }

        /// <summary>
        /// Thêm ủy quyền khoa dược
        /// </summary>
        /// <param name="yfbmyp"></param>
        /// <param name="ypxx"></param>
        /// <param name="epds"></param>
        /// <returns></returns>
        private string UpdateEpd(IList<PharmacyDepartmentOpenMedicineRepoVO> yfbmyp, SysMedicineVO ypxx, List<string> epds,
            string forwardToken = null, string forwardTokenType = null)
        {
            var result = new StringBuilder();
            var request = new EmpowermentPharmacyDepartmentAndRemoveOldRequestDto
            {
                epds = new List<EmpowermentPharmacyDepartment>(),
                Timestamp = DateTime.Now
            };
            epds.Distinct().ToList().ForEach(p =>
            {
                if (yfbmyp == null || yfbmyp.Count == 0)
                {
                    result.Append(InsertSysPharmacyDrug(p, ypxx));
                }
                else if (yfbmyp.All(o => o.yfbmCode != p))
                {
                    result.Append(InsertSysPharmacyDrug(p, ypxx));
                }
                request.epds.Add(new EmpowermentPharmacyDepartment
                {
                    bmypId = Guid.NewGuid().ToString(),
                    yfbmCode = p,
                    Ypdm = ypxx.ypCode,
                    OrganizeId = ypxx.OrganizeId,
                    Ypkw = "",
                    Zcxh = "",
                    px = null,
                    Pxfs1 = "",
                    Pxfs2 = "",
                    Kcsx = 0,
                    Kcxx = 0,
                    Jhd = 0,
                    Jhl = 0,
                    Ypsxdm = null,
                    Sysx = 0,
                    Ylsx = 0,
                    zt = "1",
                    CreateTime = DateTime.Now,
                    CreatorCode = ypxx.CreatorCode,
                    LastModifierCode = "",
                    LastModifyTime = null
                });
            });
            var apiResp = SitePdsApiHelper.Request<APIRequestHelper.DefaultResponse>("api/PharmacyDepartment/EmpowermentPharmacyDepartmentAndRemoveOld", request, 1, forwardToken, forwardTokenType);
            var response = apiResp != null && apiResp.data != null ? apiResp.data.ToString()
                : (apiResp != null && !string.IsNullOrWhiteSpace(apiResp.sub_msg) ? apiResp.sub_msg + ";"
                    : "Ủy quyền khoa dược qua PDS thất bại;");
            if (!string.IsNullOrWhiteSpace(response)) result.Append(response);
            return result.ToString();
        }

        /// <summary>
        /// Chèn thuốc khoa dược
        /// </summary>
        /// <param name="p"></param>
        /// <param name="ypxx"></param>
        /// <returns></returns>
        private string InsertSysPharmacyDrug(string p, SysMedicineVO ypxx)
        {
            var yfbmypEntity = new SysPharmacyDepartmentOpenMedicineEntity
            {
                Id = Guid.NewGuid().ToString(),
                yfbmCode = p,
                dlCode = ypxx.dlCode,
                OrganizeId = OrganizeId,
                CreatorCode = ypxx.CreatorCode,
                CreateTime = DateTime.Now,
                zt = "1",
                px = null
            };
            var r1 = _sysPharmacyDrugRepo.Insert(yfbmypEntity);
            return r1 <= 0 ? string.Format("Khoa dược{0} gán quyền nhóm thuốc lớn{1} thất bại;", p, ypxx.dlCode) : "";
        }
    }
}