// Kiểm tra bản build bằng cách DỰNG THẬT tài liệu Swagger từ dist/ (cần CSDL đang chạy: docker compose up -d).
// Lý do: plugin Swagger của Nest đôi khi sinh `require("<đường dẫn tuyệt đối>/src/...")` cho DTO lồng nhau;
// backend sập lúc khởi động mà unit/e2e test (chạy bằng ts-jest, không có plugin) vẫn xanh.
// Chạy: npm run build && npm run check:build
require('reflect-metadata');
const path = require('path');

(async () => {
  const dist = path.join(__dirname, '..', 'dist');
  const { NestFactory } = require('@nestjs/core');
  const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
  const { AppModule } = require(path.join(dist, 'app.module'));
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('check').build());
    console.log(`Bản build sạch: dựng được tài liệu Swagger (${Object.keys(doc.paths).length} đường dẫn).`);
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error('Bản build LỖI khi dựng Swagger / khởi động:', e && e.message ? e.message : e);
  console.error('Gợi ý: DTO lồng nhau cần @ApiProperty({ type: () => KiểuLồng }).');
  process.exit(1);
});
