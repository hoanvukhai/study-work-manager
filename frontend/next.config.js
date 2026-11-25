/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Bản đóng gói Docker dùng chế độ standalone (ảnh nhỏ); build thường trên máy phát triển không đổi
  ...(process.env.BUILD_STANDALONE === '1' ? { output: 'standalone' } : {}),
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/auth/login',
        destination: '/login',
        permanent: true,
      },
      {
        source: '/auth/register',
        destination: '/register',
        permanent: true,
      },
      // spec/10 §6: đường dẫn cũ chuyển sang bố cục mới (các trang cũ đã xoá)
      { source: '/spaces/:id', has: [{ type: 'query', key: 'tab', value: 'tasks' }], destination: '/tasks?space=:id', permanent: false },
      { source: '/spaces/:id', has: [{ type: 'query', key: 'tab', value: 'notes' }], destination: '/notes?space=:id', permanent: false },
      { source: '/spaces/:id', destination: '/?space=:id', permanent: false },
      { source: '/tools', has: [{ type: 'query', key: 'space', value: '(?<id>.*)' }], destination: '/space-settings?space=:id&tab=features', permanent: false },
      { source: '/tools', destination: '/spaces', permanent: false },
      { source: '/kanban', destination: '/tasks?view=board', permanent: false },
      // Mốc và Tập trung đã thành tab của Công việc và Thời gian (plan/12 Phần 9); tham số ?space được giữ
      { source: '/milestones', destination: '/tasks?view=milestones', permanent: false },
      { source: '/focus', destination: '/calendar?view=focus', permanent: false },
      { source: '/graph', destination: '/map', permanent: false },
      // Trang Đúc kết, Nhật ký bài học và Cần học đã gỡ (tách học khỏi làm)
      { source: '/reflect', destination: '/reports', permanent: false },
      { source: '/reflections', destination: '/reports', permanent: false },
      { source: '/learning', destination: '/tasks', permanent: false },
      { source: '/profile', destination: '/settings', permanent: false },
      { source: '/inbox', destination: '/tasks', permanent: false },
      { source: '/unassigned', destination: '/tasks', permanent: false },
      { source: '/overview-old', destination: '/', permanent: false },
      // Cụm trường học đã gỡ (plan/10)
      { source: '/courses', destination: '/', permanent: false },
      { source: '/courses/:path*', destination: '/', permanent: false },
      { source: '/timetable', destination: '/calendar', permanent: false },
      { source: '/grades', destination: '/', permanent: false },
      { source: '/study', destination: '/review', permanent: false },
    ];
  },
};

module.exports = nextConfig;
