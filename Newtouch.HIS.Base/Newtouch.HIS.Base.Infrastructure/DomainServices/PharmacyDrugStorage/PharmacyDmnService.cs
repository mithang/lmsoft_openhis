using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using NewtouchHIS.Lib.Base.Model;
using System.Data.Common;
using System.Data.SqlClient;
using DbConfigHelper;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IDomainServices;
using Newtouch.HIS.Domain.ValueObjects;
using Newtouch.Infrastructure;
using Newtouch.PDS.Requset.PharmacyDepartment;

namespace Newtouch.HIS.DomainServices
{
    /// <summary>
    /// 
    /// </summary>
    public class PharmacyDmnService : DmnServiceBase, IPharmacyDmnService
    {
        /// <summary>
        /// 
        /// </summary>
        public PharmacyDmnService()
            
        {
        }

        /// <summary>
        /// Tra cứu thông tin cửa sổ nhà thuốc
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="yfckCode"></param>
        /// <param name="yfckmc"></param>
        /// <param name="topOrganizeId"></param>
        /// <returns></returns>
        public IList<PharmacyWindowVO> GetPagintionList(Pagination pagination, string organizeId, string keyword = null)
        {
            var strSql = @"select yfck.yfckId,yfck.yfckCode,yfck.yfckmc,yfck.zt,yfck.px,yfck.CreateTime,yfck.CreatorCode,yfck.LastModifierCode,yfck.LastModifyTime
        from xt_yfck yfck
    where yfck.OrganizeId=@OrganizeId
and (isnull(@keyword, '') = '' or yfck.yfckCode like @searchkeyword or yfck.yfckmc like @searchkeyword )";
            SqlParameter[] param = new SqlParameter[] {
                            new SqlParameter("@keyword",keyword ?? ""),
                            new SqlParameter("@OrganizeId",organizeId),
                            new SqlParameter("@searchkeyword", "%" + (keyword ?? "") + "%")
                        };
            return this.QueryWithPage<PharmacyWindowVO>(strSql, pagination, param);
        }

        /// <summary>
        /// Xem thông tin thuốc của khoa dược
        /// </summary>
        /// <param name="keyword"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public IList<PharmacyDepartmentOpenMedicineRepoVO> OpenMedicineIndex(string organizeId, string keyword = null)
        {
            if (string.IsNullOrWhiteSpace(organizeId))
            {
                return new List<PharmacyDepartmentOpenMedicineRepoVO>();
            }
            const string sql = @"
SELECT * 
FROM xt_yfbm_yp(NOLOCK) yfbmyp
LEFT JOIN xt_yfbm as yfbm on yfbm.yfbmCode=yfbmyp.yfbmCode
LEFT JOIN xt_sfdl as sfdl on sfdl.dlCode=yfbmyp.dlCode
WHERE yfbmyp.OrganizeId=@organizeId 
AND yfbm.OrganizeId=@organizeId 
AND sfdl.OrganizeId=@organizeId
AND (isnull(@keyword, '') = '' 
	OR yfbmyp.yfbmCode like @searchkeyword 
	OR yfbmyp.dlCode like @searchkeyword
	OR yfbm.yfbmmc like @searchkeyword 
	OR sfdl.dlmc like @searchkeyword)
order by yfbmyp.yfbmCode, yfbmyp.CreateTime desc
";
            DbParameter[] parame = {
                            new SqlParameter("@keyword",keyword ?? ""),
                            new SqlParameter("@organizeId",organizeId),
                            new SqlParameter("@searchkeyword", "%" + (keyword ?? "") + "%")
            };
            return FindList<PharmacyDepartmentOpenMedicineRepoVO>(sql, parame);
        }

        /// <summary>
        /// Xem thông tin thuốc của khoa dược(Nhóm lớn)
        /// </summary>
        /// <param name="dlCode"></param>
        /// <param name="yfbmCode"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public PharmacyDepartmentOpenMedicineRepoVO SelectDepartmentMedicine(string dlCode, string yfbmCode, string organizeId)
        {
            const string sql = @"
SELECT * 
FROM xt_yfbm_yp(NOLOCK) yfbmyp
WHERE yfbmyp.OrganizeId=@organizeId 
AND yfbmyp.dlCode=@dlCode
AND yfbmyp.yfbmCode=@yfbmCode
AND yfbmyp.zt='1'
";
            DbParameter[] parame = {
                new SqlParameter("@dlCode",dlCode ?? ""),
                new SqlParameter("@organizeId",organizeId),
                new SqlParameter("@yfbmCode", yfbmCode)
            };
            return FirstOrDefault<PharmacyDepartmentOpenMedicineRepoVO>(sql, parame);
        }


        /// <summary>
        /// Xem thông tin thuốc của khoa dược(Nhóm lớn)
        /// </summary>
        /// <param name="dlCode"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public IList<PharmacyDepartmentOpenMedicineRepoVO> SelectDepartmentMedicine(string dlCode, string organizeId)
        {
            const string sql = @"
SELECT * 
FROM xt_yfbm_yp(NOLOCK) yfbmyp
WHERE yfbmyp.OrganizeId=@organizeId 
AND yfbmyp.dlCode=@dlCode
AND yfbmyp.zt='1'
";
            DbParameter[] parame = {
                new SqlParameter("@dlCode",dlCode ?? ""),
                new SqlParameter("@organizeId",organizeId)
            };
            return FindList<PharmacyDepartmentOpenMedicineRepoVO>(sql, parame);
        }

        // dot-3064 (pilot vòng 53): Empowerment* trước đây HTTP từ
        // HOSP.API 5333 sang PDS.API 5337 (SitePdsAPIHost) — API
        // portal khác đang shed theo lệnh một-portal nên Connection
        // refused -> BFF 502, trong khi GetAllYfbm đọc repo trực
        // tiếp vẫn 200. Không bật lại API shed: port nguyên SQL/logic
        // PDS (SysPharmacyDepartmentDmnService + SysPharmacyDepartmentApp
        // + SysPharmacyDepartmentMedicineRepo) chạy ngay trong 5333,
        // bảng xt_yp_bmypxx ở DB PDS qua DbNames PdsDb (appsettings
        // HOSP.API khai ConnId PdsDb; thiếu config thì fallback tên
        // gốc NewtouchHIS_PDS), view thuốc/khoa dược ở BaseDb.
        private static string PdsDb => DbNames.Name("PdsDb", "NewtouchHIS_PDS");
        private static string BaseDbName => DbNames.Name("BaseDb", "NewtouchHIS_Base");

        /// <summary>
        /// Lấy nhà thuốc kho thuốc đã ủy quyền theo mã thuốc
        /// (nguyên SQL PDS SelectEmpowermentYfbmByYp, đổi tiền tố DB).
        /// </summary>
        public List<SysPharmacyDepartmentVEntity> SelectEmpowermentYfbmByYp(string ypId, string organizeId)
        {
            var sql = @"
SELECT DISTINCT yfbm.*
FROM " + PdsDb + @".dbo.xt_yp_bmypxx(NOLOCK) bmyp
INNER JOIN " + BaseDbName + @".dbo.V_C_xt_yp yp ON yp.ypCode=bmyp.Ypdm AND yp.OrganizeId=bmyp.OrganizeId AND yp.zt='1'
INNER JOIN " + BaseDbName + @".dbo.V_S_xt_yfbm_yp bmdl ON bmdl.dlCode=yp.dlCode AND bmdl.OrganizeId=bmyp.OrganizeId
INNER JOIN " + BaseDbName + @".dbo.V_S_xt_yfbm yfbm ON yfbm.OrganizeId = bmyp.OrganizeId AND yfbm.yfbmCode=bmyp.yfbmCode AND yfbm.zt='1'
WHERE bmyp.zt='1'
AND yp.ypId=@ypId
AND bmyp.OrganizeId=@OrganizeId
";
            DbParameter[] parame = {
                new SqlParameter("@ypId", ypId ?? ""),
                new SqlParameter("@OrganizeId", organizeId ?? "")
            };
            return FindList<SysPharmacyDepartmentVEntity>(sql, parame);
        }

        /// <summary>
        /// Cấp ủy quyền một khoa dược (nguyên logic PDS
        /// EmpowermentPharmacyDepartment: đã có zt='1' thì thôi,
        /// có dòng zt khác thì bật lại, chưa có thì chèn mới).
        /// </summary>
        public string EmpowermentPharmacyDepartment(EmpowermentPharmacyDepartmentRequestDto req)
        {
            if (req == null || string.IsNullOrWhiteSpace(req.bmypId)) return "Vui lòng truyền thông tin dược phẩm bộ phận này hiệu lực;";
            var oldData = FindList<EmpowermentRow>(
                "SELECT bmypId, zt FROM " + PdsDb + @".dbo.xt_yp_bmypxx(NOLOCK)
WHERE Ypdm=@ypCode AND OrganizeId=@OrganizeId AND yfbmCode=@yfbmCode",
                new DbParameter[] {
                    new SqlParameter("@ypCode", req.Ypdm ?? ""),
                    new SqlParameter("@OrganizeId", req.OrganizeId ?? ""),
                    new SqlParameter("@yfbmCode", req.yfbmCode ?? "")
                });
            if (oldData != null && oldData.Count > 0)
            {
                if (oldData.Any(p => p.zt == "1")) return "";
                var item = oldData.FirstOrDefault();
                if (item != null)
                {
                    var t = ExecuteSqlCommand(
                        "UPDATE " + PdsDb + @".dbo.xt_yp_bmypxx
SET zt=@zt, LastModifyTime=@LastModifyTime, LastModifierCode=@LastModifierCode
WHERE bmypId=@bmypId",
                        new[] {
                            new SqlParameter("@bmypId", item.bmypId),
                            new SqlParameter("@zt", "1"),
                            new SqlParameter("@LastModifyTime", req.CreateTime),
                            new SqlParameter("@LastModifierCode", (object)req.CreatorCode ?? DBNull.Value)
                        });
                    return t > 0 ? "" : string.Format("Sửa thuốc bộ phận ủy quyền thành【{0}】của thuốc【{1}】 Thất bại;", req.yfbmCode, req.Ypdm);
                }
            }
            var rt = ExecuteSqlCommand(
                "INSERT INTO " + PdsDb + @".dbo.xt_yp_bmypxx
(bmypId, OrganizeId, yfbmCode, Ypdm, Ypkw, Zcxh, Pxfs1, Pxfs2, Kcsx, Kcxx, Jhd, Jhl, Ypsxdm, Ylsx, Sysx, px, zt, CreatorCode, CreateTime, LastModifyTime, LastModifierCode)
VALUES
(@bmypId, @OrganizeId, @yfbmCode, @Ypdm, @Ypkw, @Zcxh, @Pxfs1, @Pxfs2, @Kcsx, @Kcxx, @Jhd, @Jhl, @Ypsxdm, @Ylsx, @Sysx, @px, @zt, @CreatorCode, @CreateTime, @LastModifyTime, @LastModifierCode)",
                new[] {
                    new SqlParameter("@bmypId", req.bmypId),
                    new SqlParameter("@OrganizeId", (object)req.OrganizeId ?? DBNull.Value),
                    new SqlParameter("@yfbmCode", (object)req.yfbmCode ?? DBNull.Value),
                    new SqlParameter("@Ypdm", (object)req.Ypdm ?? DBNull.Value),
                    new SqlParameter("@Ypkw", (object)req.Ypkw ?? DBNull.Value),
                    new SqlParameter("@Zcxh", (object)req.Zcxh ?? DBNull.Value),
                    new SqlParameter("@Pxfs1", (object)req.Pxfs1 ?? DBNull.Value),
                    new SqlParameter("@Pxfs2", (object)req.Pxfs2 ?? DBNull.Value),
                    new SqlParameter("@Kcsx", (object)req.Kcsx ?? DBNull.Value),
                    new SqlParameter("@Kcxx", (object)req.Kcxx ?? DBNull.Value),
                    new SqlParameter("@Jhd", (object)req.Jhd ?? DBNull.Value),
                    new SqlParameter("@Jhl", (object)req.Jhl ?? DBNull.Value),
                    new SqlParameter("@Ypsxdm", (object)req.Ypsxdm ?? DBNull.Value),
                    new SqlParameter("@Ylsx", (object)req.Ylsx ?? DBNull.Value),
                    new SqlParameter("@Sysx", (object)req.Sysx ?? DBNull.Value),
                    new SqlParameter("@px", (object)req.px ?? DBNull.Value),
                    new SqlParameter("@zt", (object)req.zt ?? DBNull.Value),
                    new SqlParameter("@CreatorCode", (object)req.CreatorCode ?? DBNull.Value),
                    new SqlParameter("@CreateTime", req.CreateTime),
                    new SqlParameter("@LastModifyTime", (object)req.LastModifyTime ?? DBNull.Value),
                    new SqlParameter("@LastModifierCode", (object)req.LastModifierCode ?? DBNull.Value)
                });
            return rt > 0 ? "" : string.Format("Thêm thuốc bộ phận ủy quyền thành【{0}】của thuốc【{1}】 Thất bại;", req.yfbmCode, req.Ypdm);
        }

        /// <summary>
        /// Hủy ủy quyền cũ rồi cấp lại (nguyên logic PDS
        /// EmpowermentPharmacyDepartmentAndRemoveOld).
        /// </summary>
        public string EmpowermentPharmacyDepartmentAndRemoveOld(List<EmpowermentPharmacyDepartment> epds)
        {
            var result = new StringBuilder();
            if (epds == null || epds.Count == 0) return "Vui lòng truyền thông tin dược phẩm bộ phận này hiệu lực;";
            epds.Select(p => p.Ypdm).Distinct().ToList().ForEach(o =>
            {
                ExecuteSqlCommand(
                    "DELETE FROM " + PdsDb + ".dbo.xt_yp_bmypxx WHERE Ypdm=@ypCode AND OrganizeId=@OrganizeId",
                    new[] {
                        new SqlParameter("@ypCode", o ?? ""),
                        new SqlParameter("@OrganizeId", epds[0].OrganizeId ?? "")
                    });
            });
            epds.ForEach(p =>
            {
                result.Append(EmpowermentPharmacyDepartment(new EmpowermentPharmacyDepartmentRequestDto
                {
                    bmypId = p.bmypId,
                    OrganizeId = p.OrganizeId,
                    yfbmCode = p.yfbmCode,
                    Ypdm = p.Ypdm,
                    Ypkw = p.Ypkw,
                    Zcxh = p.Zcxh,
                    Pxfs1 = p.Pxfs1,
                    Pxfs2 = p.Pxfs2,
                    Kcsx = p.Kcsx,
                    Kcxx = p.Kcxx,
                    Jhd = p.Jhd,
                    Jhl = p.Jhl,
                    Ypsxdm = p.Ypsxdm,
                    Ylsx = p.Ylsx,
                    Sysx = p.Sysx,
                    px = p.px,
                    zt = p.zt,
                    CreatorCode = p.CreatorCode,
                    CreateTime = p.CreateTime,
                    LastModifyTime = p.LastModifyTime,
                    LastModifierCode = p.LastModifierCode
                }));
            });
            return result.ToString();
        }

        private class EmpowermentRow
        {
            public string bmypId { get; set; }
            public string zt { get; set; }
        }
    }
}

