using System;
using System.Collections.Generic;
using System.Linq;
using Newtouch.HIS.Application.Interface;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Domain.IRepository;
using NewtouchHIS.Lib.Base.Exceptions;

namespace Newtouch.HIS.Application.Implementation
{
    /// <summary>
    /// MenuApp
    /// </summary>
    public class ModuleApp : IModuleApp
    {
        private readonly ISysModuleRepo _moduleRepository;

        public ModuleApp(ISysModuleRepo moduleRepository)
        {
            this._moduleRepository = moduleRepository;
        }

        /// <summary>
        /// Lấy danh sách menu hiệu lực
        /// </summary>
        /// <returns></returns>
        public List<SysModuleEntity> GetValidList()
        {
            return _moduleRepository.GetValidList().OrderBy(t => t.px).ToList();
        }

        /// <summary>
        /// Lấy thực thể
        /// </summary>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        public SysModuleEntity GetForm(string keyValue)
        {
            return _moduleRepository.FindEntity(keyValue);
        }

        /// <summary>
        /// Xóa menu
        /// </summary>
        /// <param name="keyValue"></param>
        public void DeleteForm(string keyValue)
        {
            if (_moduleRepository.IQueryable().Count(t => t.ParentId.Equals(keyValue)) > 0)
            {
                throw new Exception("Xóa thất bại!Đối tượng thao tác chứa dữ liệu cấp dưới.");
            }
            else
            {
                // dot-491: delete 0 row (menu khong ton tai/da xoa) -> fail
                // ro, khong de caller tra "Xoa thanh cong" gia (mau dot-490).
                if (_moduleRepository.Delete(t => t.Id == keyValue) == 0)
                {
                    throw new FailedException("Không tìm thấy menu cần xóa.");
                }
            }
        }

    }
}
