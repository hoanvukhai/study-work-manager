import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, mixin, Type } from '@nestjs/common';

type Headers = Record<string, string | string[] | undefined>;

/**
 * Kiểm tổng dung lượng một yêu cầu tải lên theo `Content-Length` (A-3, QD-98). multer chỉ giới hạn TỪNG tệp và số tệp,
 * không giới hạn tổng, và đọc hết vào RAM: 500 tệp × 5 MB là 2,5 GB cho một yêu cầu. Trả lỗi HTTP, hoặc null nếu được.
 * Không có `Content-Length` mà có `Transfer-Encoding` (gửi từng khúc) thì không biết trước độ dài nên từ chối;
 * trình duyệt luôn gửi `Content-Length` cho FormData.
 */
export function uploadLengthError(headers: Headers, maxBytes: number): HttpException | null {
  const raw = headers['content-length'];
  if (raw === undefined) {
    return headers['transfer-encoding'] ? new HttpException('Cần gửi kèm độ dài nội dung (Content-Length)', HttpStatus.LENGTH_REQUIRED) : null;
  }
  const len = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!Number.isFinite(len) || len < 0) return new HttpException('Độ dài nội dung không hợp lệ', HttpStatus.BAD_REQUEST);
  if (len > maxBytes) {
    return new HttpException(`Tổng dung lượng tải lên tối đa ${Math.round(maxBytes / (1024 * 1024))} MB`, HttpStatus.PAYLOAD_TOO_LARGE);
  }
  return null;
}

/** Guard chạy TRƯỚC interceptor của multer nên yêu cầu quá lớn bị chặn khi chưa đọc byte nào vào bộ nhớ. */
export function MaxUploadGuard(maxBytes: number): Type<CanActivate> {
  @Injectable()
  class MaxUpload implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const err = uploadLengthError(context.switchToHttp().getRequest<{ headers: Headers }>().headers, maxBytes);
      if (err) throw err;
      return true;
    }
  }
  return mixin(MaxUpload);
}
