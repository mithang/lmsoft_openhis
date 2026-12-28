using System.Collections.Generic;
using NewtouchHIS.Lib.Base.Model;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.PDS.Requset.PharmacyDepartment;

namespace Newtouch.HIS.Domain.IDomainServices
{
    /// <summary>
    /// Nhà thuốc
    /// </summary>
    public interface IPharmacyDmnService
    {
        /// <summary>
        /// Tra cứu thông tin cửa sổ nhà thuốc
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="yfckCode"></param>
        /// <param name="yfckmc"></param>
        /// <param name="topOrganizeId"></param>
        /// <returns></returns>
        IList<PharmacyWindowVO> GetPagintionList(Pagination pagination, string organizeId, string keyword = null);

        /// <summary>
        /// 
        /// </summary>
        /// <param name="keyword"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        IList<PharmacyDepartmentOpenMedicineRepoVO> OpenMedicineIndex(string organizeId, string keyword = null);

        /// <summary>
        /// Xem thông tin thuốc của khoa dược(Nhóm lớn)
        /// </summary>
        /// <param name="dlCode"></param>
        /// <param name="yfbmCode"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        PharmacyDepartmentOpenMedicineRepoVO SelectDepartmentMedicine(string dlCode, string yfbmCode,string organizeId);

        /// <summary>
        /// Xem thông tin thuốc của khoa dược(Nhóm lớn)
        /// </summary>
        /// <param name="dlCode"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        IList<PharmacyDepartmentOpenMedicineRepoVO> SelectDepartmentMedicine(string dlCode, string organizeId);

        /// <summary>
        /// dot-3064: khoa dược được ủy quyền theo thuốc — port nguyên
        /// SQL PDS SysPharmacyDepartmentDmnService.SelectEmpowermentYfbmByYp
        /// chạy ngay trong HOSP.API 5333 (cross-DB xt_yp_bmypxx ở PdsDb),
        /// thay HTTP sang PDS.API 5337 đang shed (pilot vòng 53 502).
        /// </summary>
        List<SysPharmacyDepartmentVEntity> SelectEmpowermentYfbmByYp(string ypId, string organizeId);

        /// <summary>
        /// dot-3064: cấp ủy quyền một khoa dược — port nguyên logic
        /// PDS SysPharmacyDepartmentApp.EmpowermentPharmacyDepartment.
        /// Trả "" khi thành công, chuỗi lỗi nghiệp vụ khi thất bại.
        /// </summary>
        string EmpowermentPharmacyDepartment(EmpowermentPharmacyDepartmentRequestDto req);

        /// <summary>
        /// dot-3064: hủy ủy quyền cũ rồi cấp lại — port nguyên logic
        /// PDS EmpowermentPharmacyDepartmentAndRemoveOld.
        /// </summary>
        string EmpowermentPharmacyDepartmentAndRemoveOld(List<EmpowermentPharmacyDepartment> epds);

    }
}
