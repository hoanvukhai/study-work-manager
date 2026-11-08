/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Bản đóng gói Docker dùng chế độ standalone (ảnh nhỏ); build thường trên máy phát triển không đổi
  ...(process.env.BUILD_STANDALONE === '1' ? { output: 'standalone' } : {}),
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
      { source: '/kanban', destination: '/tasks?view=board', permanent: false },
      { source: '/library', destination: '/notes', permanent: false },
      { source: '/graph', destination: '/notes?view=map', permanent: false },
      { source: '/reports', destination: '/reflect', permanent: false },
      { source: '/reflections', destination: '/reflect?view=journal', permanent: false },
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
