using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Newtouch.Herp.API.Requests;

namespace Newtouch.Herp.API.Controllers
{
    /// <summary>
    /// dot-164: upload multipart thật, bọc đúng app gốc của web .NET Herp
    /// (LicLicenceApp.UploadFile / ProductApp.UploadImag — whitelist đuôi
    /// file + giới hạn kích thước gốc, tên file Guid, lưu dưới thư mục
    /// Upload của chính API). Envelope token dịch vụ + identity đi trong
    /// form fields như các action JSON khác (Run/CommonExecute kiểm token).
    /// File không hợp lệ -> app gốc trả chuỗi rỗng -> FAIL rõ ràng,
    /// không giả đường dẫn.
    /// </summary>
    public partial class HerpController
    {
        public class HerpUploadRequest : HerpRequestBase
        {
            public IFormFile file { get; set; }
        }

        [HttpPost("UploadLicenceFile")]
        [RequestSizeLimit(10 * 1024 * 1024)]
        public ContentResult UploadLicenceFile([FromForm] HerpUploadRequest req)
        {
            return Run(req, nameof(UploadLicenceFile), (r, resp) =>
            {
                if (r.file == null || r.file.Length == 0)
                    throw Fail("Vui lòng chọn file giấy phép để tải lên.");
                var path = _licLicenceApp.UploadFile(r.file);
                if (string.IsNullOrWhiteSpace(path))
                    throw Fail("File không hợp lệ: chỉ nhận jpg/bmp/png/ppt/pptx/xls/xlsx/doc/docx/pdf, tối đa 5MB.");
                resp.data = new { path = path, fileName = r.file.FileName };
            });
        }

        [HttpPost("UploadProductImage")]
        [RequestSizeLimit(10 * 1024 * 1024)]
        public ContentResult UploadProductImage([FromForm] HerpUploadRequest req)
        {
            return Run(req, nameof(UploadProductImage), (r, resp) =>
            {
                if (r.file == null || r.file.Length == 0)
                    throw Fail("Vui lòng chọn ảnh vật tư để tải lên.");
                var path = _productApp.UploadImag(r.file);
                if (string.IsNullOrWhiteSpace(path))
                    throw Fail("Ảnh không hợp lệ: kiểm tra định dạng ảnh và kích thước tối đa 5MB.");
                resp.data = new { path = path, fileName = r.file.FileName };
            });
        }
    }
}
