import { HttpStatus } from '@nestjs/common';
import { uploadLengthError } from './upload-limit';

const MB = 1024 * 1024;

describe('uploadLengthError (A-3, QD-98)', () => {
  it('trong giới hạn hoặc không có thân yêu cầu thì cho qua', () => {
    expect(uploadLengthError({ 'content-length': String(3 * MB) }, 25 * MB)).toBeNull();
    expect(uploadLengthError({ 'content-length': String(25 * MB) }, 25 * MB)).toBeNull();
    expect(uploadLengthError({}, 25 * MB)).toBeNull();
  });

  it('quá giới hạn thì 413 và nói rõ giới hạn', () => {
    const e = uploadLengthError({ 'content-length': String(25 * MB + 1) }, 25 * MB)!;
    expect(e.getStatus()).toBe(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(e.message).toContain('25 MB');
  });

  it('gửi từng khúc không có độ dài thì 411; độ dài không phải số thì 400', () => {
    expect(uploadLengthError({ 'transfer-encoding': 'chunked' }, 25 * MB)!.getStatus()).toBe(HttpStatus.LENGTH_REQUIRED);
    expect(uploadLengthError({ 'content-length': 'abc' }, 25 * MB)!.getStatus()).toBe(HttpStatus.BAD_REQUEST);
    expect(uploadLengthError({ 'content-length': '-1' }, 25 * MB)!.getStatus()).toBe(HttpStatus.BAD_REQUEST);
  });
});
