using System.Collections.Generic;
using SqlSugar;
using NewtouchHIS.Lib.Base.Model;
using Newtouch.Herp.Domain.Entity;
using Newtouch.Herp.Domain.Entity.VEntity;
using Newtouch.Herp.Domain.IDomainServices;
using Newtouch.Herp.Domain.IRepository;
using EFDbTransaction = Newtouch.Infrastructure.EF.EFDbTransaction;

namespace Newtouch.Herp.DomainServices.Warehouse
{
    /// <summary>
    /// Thao tác kho
    /// </summary>
    public class WarehouseDmnService : DmnServiceBase, IWarehouseDmnService
    {
        private readonly IKfWarehouseRepo _kfWarehouseRepo;

        public WarehouseDmnService(IKfWarehouseRepo kfWarehouseRepo)
        {
            _kfWarehouseRepo = kfWarehouseRepo;
        }

        /// <summary>
        /// insert new warehouse information
        /// </summary>
        /// <param name="wzEntity"></param>
        /// <param name="userList"></param>
        /// <param name="deptList"></param>
        public void InsertWarehouse(KfWarehouseEntity wzEntity, List<RelWarehouseUserEntity> userList, List<RelWarehouseDeptEntity> deptList)
        {
            using (var db = new EFDbTransaction(Db).BeginTrans())
            {
                if (wzEntity != null) db.Insert(wzEntity);
                if (deptList != null && deptList.Count > 0) db.Insert(deptList);
                if (userList != null && userList.Count > 0) db.Insert(userList);
                db.Commit();
            }
        }

        /// <summary>
        /// update warehouse information
        /// </summary>
        /// <param name="wzEntity"></param>
        /// <param name="deptList"></param>
        /// <param name="userList"></param>
        /// <returns>false khi không tìm thấy kho cần sửa</returns>
        public bool UpdateWarehouse(KfWarehouseEntity wzEntity, List<RelWarehouseUserEntity> userList, List<RelWarehouseDeptEntity> deptList)
        {
            using (var db = new EFDbTransaction(Db).BeginTrans())
            {
                var dbwzEntity = _kfWarehouseRepo.FindEntity(p => p.Id == wzEntity.Id);
                if (dbwzEntity == null) return false;
                // Chỉ copy field chuỗi khác null: POST thiếu field mà copy
                // null sẽ lỗi SQL (cột name NOT NULL), như SupplierApp.
                if (wzEntity.address != null) dbwzEntity.address = wzEntity.address;
                dbwzEntity.level = wzEntity.level;
                if (wzEntity.name != null) dbwzEntity.name = wzEntity.name;
                if (wzEntity.parentId != null) dbwzEntity.parentId = wzEntity.parentId;
                if (wzEntity.py != null) dbwzEntity.py = wzEntity.py;
                if (wzEntity.remark != null) dbwzEntity.remark = wzEntity.remark;
                dbwzEntity.px = wzEntity.px;
                if (wzEntity.zt != null) dbwzEntity.zt = wzEntity.zt;
                if (wzEntity.isDefSyn != null) dbwzEntity.isDefSyn = wzEntity.isDefSyn;
                dbwzEntity.LastModifierCode = wzEntity.LastModifierCode;
                dbwzEntity.LastModifyTime = wzEntity.LastModifyTime;
                db.Update(dbwzEntity);
                db.Delete<RelWarehouseDeptEntity>(d => d.warehouseId == dbwzEntity.Id);
                deptList.ForEach(p =>
                {
                    db.Insert(p);
                });
                db.Delete<RelWarehouseUserEntity>(d => d.warehouseId == dbwzEntity.Id);
                userList.ForEach(p =>
                {
                    db.Insert(p);
                });
                db.Commit();
                return true;
            }
        }

        /// <summary>
        /// Lấy thông tin kho
        /// </summary>
        /// <param name="keyWord"></param>
        /// <param name="organizeId"></param>
        /// <param name="zt"></param>
        /// <returns></returns>
        public IList<VKfWarehouseEntity> QueryWarehouseInfo(string keyWord, string organizeId, string zt = "1")
        {
            const string sql = @"
SELECT kfw.Id, kfw.name, kfw.py, kfw.parentId, kfw.[address], kfw.[level], kfw.remark, kfw.zt, kfw.isDefSyn,kfw.CreatorCode, kfw.CreateTime, kfw.LastModifierCode, kfw.LastModifyTime, kfw.OrganizeId
, STUFF(( SELECT    ',' + relu.userName
                          FROM dbo.rel_warehouseUser(NOLOCK) relu
                          WHERE relu.warehouseId = kfw.Id AND relu.OrganizeId=kfw.OrganizeId AND relu.zt='1'
                        FOR
                          XML PATH('')
                        ), 1, 1, '') admins
,STUFF(( SELECT    ',' + reld.deptName
                          FROM dbo.rel_warehouseDept(NOLOCK) reld
                          WHERE reld.warehouseId = kfw.Id AND reld.OrganizeId=kfw.OrganizeId AND reld.zt='1'
                        FOR
                          XML PATH('')
                        ), 1, 1, '') deptNames
FROM dbo.kf_warehouse(NOLOCK) kfw
WHERE kfw.OrganizeId=@OrganizeId
AND (kfw.zt=@zt OR ''=@zt ) 
AND (kfw.name LIKE '%'+@keyWord+'%' OR kfw.Id LIKE '%'+@keyWord+'%')
order by isnull(kfw.px, 99999)
";
            var param = new SugarParameter[]
            {
                new SugarParameter("@keyWord", keyWord??""),
                new SugarParameter("@OrganizeId", organizeId),
                new SugarParameter("@zt", zt)
            };
            return FindList<VKfWarehouseEntity>(sql, param);
        }

        /// <summary>
        /// Xóa kho
        /// </summary>
        /// <param name="id">Kho Id</param>
        public void DeleteWarehouse(string id)
        {
            using (var db = new EFDbTransaction(Db).BeginTrans())
            {
                db.Delete<KfWarehouseEntity>(p => p.Id == id);
                db.Delete<RelProductWarehouseEntity>(p => p.warehouseId == id);
                db.Delete<RelWarehouseDeptEntity>(p => p.warehouseId == id);
                db.Delete<RelWarehouseUserEntity>(p => p.warehouseId == id);
                db.Commit();
            }
        }

        /// <summary>
        /// Lấy thông tin quản trị viên kho
        /// </summary>
        /// <param name="userId"></param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public List<VKfUserInfoEntity> GetKfUserInfo(string userId, string organizeId)
        {
            const string sql = @"
SELECT DISTINCT s.gh, s.Name staffName, kf.Id kfId, kf.name kfName, kf.[level] kfLeve, ISNULL(d.Name, '') dutyName
FROM NewtouchHIS_Base.dbo.Sys_UserStaff(NOLOCK) us
INNER JOIN NewtouchHIS_Base.dbo.Sys_Staff(NOLOCK) s ON s.Id=us.StaffId AND s.zt='1'
LEFT JOIN NewtouchHIS_Base.dbo.Sys_StaffDuty(NOLOCK) sd ON sd.StaffId=s.Id AND sd.zt='1'
LEFT JOIN NewtouchHIS_Base.dbo.Sys_Duty(NOLOCK) d ON d.Id=sd.DutyId AND d.zt='1'
INNER JOIN dbo.rel_warehouseUser(NOLOCK) rel ON rel.gh=s.gh AND rel.OrganizeId=s.OrganizeId AND rel.zt='1'
INNER JOIN dbo.kf_warehouse(NOLOCK) kf ON kf.Id=rel.warehouseId AND kf.OrganizeId=s.OrganizeId AND kf.zt='1'
WHERE s.OrganizeId=@OrganizeId
AND us.UserId=@UserId
AND us.zt='1'
";
            var param = new SugarParameter[]
            {
                new SugarParameter("@UserId", userId??""),
                new SugarParameter("@OrganizeId", organizeId)
            };
            return FindList<VKfUserInfoEntity>(sql, param);
        }

        /// <summary>
        /// Lấy vật tư đồng bộ của kho
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="warehouseId">Kho ID</param>
        /// <param name="wzlb">Loại vật tư</param>
        /// <param name="keyWord">Truy vấn từ khóa</param>
        /// <param name="organizeId"></param>
        /// <returns></returns>
        public IList<VSyncProductEntity> GetSyncProductList(Pagination pagination, string warehouseId, string wzlb, string keyWord, string organizeId)
        {
            const string sql = @"
SELECT ISNULL(rel.Id,'') Id, lb.name wzlb, wz.Id productId, wz.name productName, wz.gg, wz.lsj, dw.name zxdw, rel.unitId, ISNULL(dw2.name,'') bmdw, ISNULL(gys.name, '') sccj, ISNULL(rel.zt, '0') zt
FROM dbo.wz_product(NOLOCK) wz
LEFT JOIN dbo.rel_productWarehouse(NOLOCK) rel ON rel.productId=wz.Id AND rel.OrganizeId=wz.OrganizeId AND rel.warehouseId=@warehouseId
LEFT JOIN NewtouchHIS_Base.dbo.wz_type(NOLOCK) lb ON lb.Id=wz.typeId
LEFT JOIN dbo.gys_supplier(NOLOCK) gys ON gys.Id=wz.supplierId AND gys.OrganizeId=rel.OrganizeId
LEFT JOIN NewtouchHIS_Base.dbo.wz_unit(NOLOCK) dw ON dw.Id=wz.minUnit
LEFT JOIN NewtouchHIS_Base.dbo.wz_unit(NOLOCK) dw2 ON dw2.Id=rel.unitId
WHERE wz.OrganizeId=@OrganizeId
AND wz.zt='1' 
AND (wz.typeId=@lbId OR ''=@lbId)
AND (wz.name LIKE '%'+@keyWord+'%' OR wz.py LIKE '%'+@keyWord+'%' OR wz.Id=@keyword)
";
            var param = new SugarParameter[]
            {
                new SugarParameter("@warehouseId", warehouseId??""),
                new SugarParameter("@lbId", wzlb??""),
                new SugarParameter("@OrganizeId", organizeId),
                new SugarParameter("@keyWord", keyWord)
            };
            return QueryWithPage<VSyncProductEntity>(sql, pagination, param);
        }

        /// <summary>
        /// Lấy vật tư kho
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyWord"></param>
        /// <param name="lb"></param>
        /// <param name="kzbz"></param>
        /// <param name="zt"></param>
        /// <param name="organizeId"></param>
        /// <param name="warehouseId"></param>
        /// <returns></returns>
        public IList<VWarehouseProductEntity> GetWarehouseProducts(Pagination pagination, string keyWord, string lb, string kzbz, string zt
            , string organizeId, string warehouseId)
        {
            const string sql = @"
SELECT rpw.productId, wz.name wzmc, rpw.zt kzbz, wz.zt wzzt,wz.py, lb.name lb, wz.zxqds, ISNULL(CONVERT(NUMERIC(11,4),wz.lsj),0) lsj, dw.name zxdwmc
,wz.gg, wz.brand, gys.name sccj, wz.sflkc, wz.sffy, wz.sfgt,wz.gjybdm
FROM dbo.rel_productWarehouse(NOLOCK) rpw
INNER JOIN dbo.wz_product(NOLOCK) wz ON wz.Id=rpw.productId AND wz.OrganizeId=rpw.OrganizeId
LEFT JOIN NewtouchHIS_Base.dbo.wz_type(NOLOCK) lb ON lb.Id=wz.typeId AND lb.zt='1'
LEFT JOIN NewtouchHIS_Base.dbo.wz_unit(NOLOCK) dw ON dw.Id=wz.minUnit AND dw.zt='1'
LEFT JOIN dbo.gys_supplier(NOLOCK) gys ON gys.Id=wz.supplierId AND gys.zt='1' AND gys.OrganizeId=rpw.OrganizeId
WHERE rpw.warehouseId=@warehouseId
AND rpw.OrganizeId=@OrganizeId
AND (wz.name LIKE '%'+ @keyWord +'%' OR wz.py LIKE '%'+ @keyWord +'%')
AND (wz.typeId=@lbId OR ''=@lbId)
AND (rpw.zt=@kzbz OR ''=@kzbz)
AND (wz.zt=@wzzt OR ''=@wzzt)
";
            var param = new SugarParameter[]
            {
                new SugarParameter("@warehouseId", warehouseId ?? ""),
                new SugarParameter("@OrganizeId", organizeId),
                new SugarParameter("@lbId", lb ?? ""),
                new SugarParameter("@kzbz", kzbz ?? ""),
                new SugarParameter("@wzzt", zt ?? ""),
                new SugarParameter("@keyWord", keyWord??"")
            };
            return QueryWithPage<VWarehouseProductEntity>(sql, pagination, param);
        }
    }
}
