using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.DataBaseSvr;
using SqlSugar;
using System;
using System.Linq;
using System.Linq.Expressions;

namespace Newtouch.Sett.Repository
{
    /// <summary>
    /// Minimal generic repository surface (mirrors the MRQC pilot).
    /// Area repos extend RepositoryBase&lt;T&gt; (Sett DB) or BaseRepositoryBase&lt;T&gt;
    /// (Base DB, e.g. sys-config tables). ConnId override picks the DB.
    /// </summary>
    public interface IRepositoryBase<T> where T : class, new()
    {
        ISugarQueryable<T> IQueryable();
        ISugarQueryable<T> IQueryable(Expression<Func<T, bool>> predicate);
        T FindEntity(Expression<Func<T, bool>> predicate);
        int Insert(T entity);
        int Delete(Expression<Func<T, bool>> predicate);
    }

    public class RepositoryBase<T> : IRepositoryBase<T> where T : class, new()
    {
        protected virtual string ConnId => "SettDb";
        protected SqlSugarProvider Db => SqlSugarDbContext.Db.GetConnection(ConnId);

        public ISugarQueryable<T> IQueryable()
        {
            return Db.Queryable<T>();
        }

        public ISugarQueryable<T> IQueryable(Expression<Func<T, bool>> predicate)
        {
            return Db.Queryable<T>().Where(predicate);
        }

        public T FindEntity(Expression<Func<T, bool>> predicate)
        {
            return Db.Queryable<T>().Where(predicate).ToList().FirstOrDefault();
        }

        public int Insert(T entity)
        {
            // dot-497: rows contract như 7 bản RepositoryBase còn lại — trả
            // số dòng đã ghi thay vì void nuốt rows; insert 1 entity ghi
            // đúng 1 dòng hoặc throw lỗi SQL, rows==0 là bất thường nên
            // fail rõ thay vì success giả.
            var rows = Db.Insertable<T>(entity).ExecuteCommand();
            if (rows == 0)
            {
                throw new FailedException("Thêm dữ liệu thất bại, không có dòng nào được ghi.");
            }
            return rows;
        }

        public int Delete(Expression<Func<T, bool>> predicate)
        {
            return Db.Deleteable<T>().Where(predicate).ExecuteCommand();
        }
    }

    public class BaseRepositoryBase<T> : RepositoryBase<T> where T : class, new()
    {
        protected override string ConnId => "BaseDb";
    }

    public class UnionRepositoryBase<T> : RepositoryBase<T> where T : class, new()
    {
        protected override string ConnId => "UnionDb";
    }
}
