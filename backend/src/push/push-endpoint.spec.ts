import { isAllowedPushEndpoint } from './push-endpoint';

describe('isAllowedPushEndpoint (plan/11 A12)', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QK3abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('nhận %s', (url) => expect(isAllowedPushEndpoint(url)).toBe(true));

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://10.0.0.5/x',
    'https://169.254.169.254/',
    'https://localhost/',
    'https://fcm.googleapis.com.evil.com/',
    'https://evil.com/fcm.googleapis.com',
    'https://fcm.googleapis.com:8443/x',
    'không phải địa chỉ',
  ])('từ chối %s', (url) => expect(isAllowedPushEndpoint(url)).toBe(false));
});
