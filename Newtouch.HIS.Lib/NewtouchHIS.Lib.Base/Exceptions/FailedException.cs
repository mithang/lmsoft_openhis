using NewtouchHIS.Lib.Base.Model;
using System.Runtime.CompilerServices;

namespace NewtouchHIS.Lib.Base.Exceptions
{
    /// <summary>
    /// Ngoại lệ có thể dự đoán khi xử lý nghiệp vụ thất bại
    /// </summary>
    public class FailedException : Exception
    {
        /// <summary>
        /// mã lỗi
        /// </summary>
        public string? Code { get; set; }

        /// <summary>
        /// Mô tả lỗi
        /// </summary>
        public string? Msg { get; set; }

        /// <summary>
        /// Có ghi vào nhật ký không, mặc định là false, không ghi vào nhật ký
        /// </summary>
        public bool Log { get; set; } = false;
        public Exception? exception { get; set; } = null;

        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        public FailedException() : base("Xử lý nghiệp vụ thất bại")
        {
            this.Msg = "Xử lý nghiệp vụ thất bại";
        }

        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        /// <param name="msg">Mô tả lỗi</param>
        // dot-492: truyền message xuống base để Exception.Message là message
        // nghiệp vụ thật (generic catch/log không còn text mặc định của .NET).
        public FailedException(string msg) : base(msg)
        {
            this.Msg = msg;
        }

        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        /// <param name="code">mã lỗi</param>
        /// <param name="msg">Mô tả lỗi</param>
        public FailedException(string code, string msg) : base(msg)
        {
            this.Code = code;
            this.Msg = msg;
        }
        public FailedException(ResponseResultCode code, string msg) : base(FormatMsg(code, msg))
        {
            // dot-492: giữ mã số thật của ResponseResultCode (vd 400040/40001)
            // thay vì "error" — envelope/sub_code phân biệt được loại fail.
            this.Code = ((int)code).ToString();
            this.Msg = FormatMsg(code, msg);
        }

        private static string FormatMsg(ResponseResultCode code, string msg)
        {
            switch (code)
            {
                case ResponseResultCode.FAILOfConfigInit:
                    return $"Khởi tạo mục cấu hình ngoại lệ: {msg}";
                case ResponseResultCode.FAILOfEmpty:
                    return $"Mục không được để trống: {msg}";
                case ResponseResultCode.FAILOfExists:
                    return $"Giá trị trùng lặp: {msg}";
                default:
                    return msg;
            }
        }
        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        /// <param name="code">mã lỗi</param>
        /// <param name="msg">Mô tả lỗi</param>
        /// <param name="log">Có ghi vào nhật ký không</param>
        public FailedException(string code, string msg, bool log) : base(msg)
        {
            this.Code = code;
            this.Msg = msg;
            this.Log = log;
        }
        public FailedException(string code, string msg, Exception ex, bool log = true) : base(msg)
        {
            this.Code = code;
            this.Msg = msg;
            this.Log = log;
            this.exception = ex;
        }


    }


    /// <summary>
    /// Ngoại lệ có thể dự đoán khi xử lý nghiệp vụ thất bại (nội dung nhắc nhở được khởi tạo trước từ cơ sở dữ liệu)
    /// </summary>
    public class FailedCodeException : FailedException
    {
        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        /// <param name="code">mã lỗi</param>
        public FailedCodeException(string code) : base(code)
        {
            this.Code = code;
            // dot-492: Msg fallback = code — trước đây Msg=null nên mọi envelope
            // (middleware AjaxResult.message, AppResultFilter msg, sub_msg các API)
            // nhận message=null (G28). Nơi nào map code->tiếng Việt riêng vẫn
            // kiểm Code trước nên không đổi hành vi.
            this.Msg = code;
        }

        /// <summary>
        /// Hàm khởi tạo
        /// </summary>
        /// <param name="code">mã lỗi</param>
        /// <param name="log">Loại ngoại lệ này có ghi vào nhật ký không (thông thường không ghi)</param>
        public FailedCodeException(string code, bool log) : base(code)
        {
            this.Code = code;
            this.Msg = code;
            this.Log = log;
        }
    }
}
