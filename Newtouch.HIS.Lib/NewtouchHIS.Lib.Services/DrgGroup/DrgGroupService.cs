using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Model.DRG;
using static NewtouchHIS.Base.Domain.EnumExtend.DRGEnum;

namespace NewtouchHIS.Lib.Services.DrgGroup
{
    /// <summary>
    /// Drg Chiến lược nhóm
    /// </summary>
    public class DrgGroupService : IDrgGroupService
    {
        private readonly Dictionary<EnumDrgGrouperTypePolicy, Type> _drgGrouperPolicy = new Dictionary<EnumDrgGrouperTypePolicy, Type>();
        private readonly IServiceProvider _serviceProvider;
        public DrgGroupService(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;

            _drgGrouperPolicy.Add(EnumDrgGrouperTypePolicy.ChsDrg11Policy, typeof(IChsDrg11Policy));
            _drgGrouperPolicy.Add(EnumDrgGrouperTypePolicy.DrgWuhan2022Policy, typeof(IDrgWuhan2022Policy));
        }
        public async Task<BusResult<DrgGroupResult>> GroupMedRecordAsync(DrgAreaMedicalRecord record)
        {
            var result = new BusResult<DrgGroupResult>();
            if (record.versionPolicy == null)
            {
                if (!Enum.TryParse<EnumDrgGrouperType>(record.version, out var versionParsed))
                {
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                record.versionPolicy = (int)versionParsed;
            }
            if (_drgGrouperPolicy.TryGetValue((EnumDrgGrouperTypePolicy)record.versionPolicy, out var groupVersion))
            {
                var drgPolicy = _serviceProvider.GetService(groupVersion);
                if (drgPolicy is not IDrgGroupBasePolicy execPolicy)
                {
                    // Policy đã đăng ký trong bảng nhưng DI không resolve được:
                    // phải FAIL rõ, không để BusResult mặc định (code=Default).
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                result = await execPolicy.GroupMedRecordAsync(record);
            }
            else
            {
                result.code = ResponseResultCode.FAIL;
                result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
            }
            return result;
        }
        public async Task<BusResult<List<DrgGroupResult>>> GroupMedRecordAsync(DrgAreaMedicalRecordS record)
        {
            var result = new BusResult<List<DrgGroupResult>>();
            if (record.versionPolicy == null)
            {
                if (!Enum.TryParse<EnumDrgGrouperType>(record.version, out var versionParsed))
                {
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                record.versionPolicy = (int)versionParsed;
            }
            if (_drgGrouperPolicy.TryGetValue((EnumDrgGrouperTypePolicy)record.versionPolicy, out var groupVersion))
            {
                var drgPolicy = _serviceProvider.GetService(groupVersion);
                if (drgPolicy is not IDrgGroupBasePolicy execPolicy)
                {
                    // Policy đã đăng ký trong bảng nhưng DI không resolve được:
                    // phải FAIL rõ, không để BusResult mặc định (code=Default).
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                result = await execPolicy.GroupMedRecordAsync(record);
            }
            else
            {
                result.code = ResponseResultCode.FAIL;
                result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
            }
            return result;
        }

        public async Task<BusResult<DrgGroupFileResult>> GroupFileRecordAsync(DrgAreaFileInfo record)
        {
            var result = new BusResult<DrgGroupFileResult>();
            if (record.versionPolicy == null)
            {
                if (!Enum.TryParse<EnumDrgGrouperType>(record.version, out var versionParsed))
                {
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                record.versionPolicy = (int)versionParsed;
            }
            if (_drgGrouperPolicy.TryGetValue((EnumDrgGrouperTypePolicy)record.versionPolicy, out var groupVersion))
            {
                var drgPolicy = _serviceProvider.GetService(groupVersion);
                if (drgPolicy is not IDrgGroupBasePolicy execPolicy)
                {
                    // Policy đã đăng ký trong bảng nhưng DI không resolve được:
                    // phải FAIL rõ, không để BusResult mặc định (code=Default).
                    result.code = ResponseResultCode.FAIL;
                    result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
                    return result;
                }
                result = await execPolicy.GroupFileRecordAsync(record);
            }
            else
            {
                result.code = ResponseResultCode.FAIL;
                result.msg = "Tạm thời chưa hỗ trợ phân tích nhóm DRG cho khu vực này";
            }
            return result;
        }
    }
}
