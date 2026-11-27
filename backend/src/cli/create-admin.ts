/**
 * Tạo (hoặc nâng quyền) tài khoản quản trị khi chạy thật, nơi `prisma db seed` không chạy (QD-93, S-4).
 *
 * Trên VPS (trong container backend):
 *   docker compose exec backend node dist/cli/create-admin.js admin@orbit.id.vn --name "Quản trị viên"
 * Máy phát triển:
 *   npx ts-node src/cli/create-admin.ts admin@example.com
 *
 * Mật khẩu nhập ẩn hai lần (chạy không tương tác thì đặt biến ADMIN_PASSWORD), phải đạt luật mật khẩu (QD-89).
 * Email đã có tài khoản thường: chỉ nâng quyền khi thêm --promote (giữ mật khẩu cũ, đăng xuất mọi phiên cũ).
 * --reset-2fa: tắt xác thực hai lớp của tài khoản đó (mất điện thoại và hết mã khôi phục, QD-97).
 */
import { PrismaClient, Role } from '@prisma/client';
import * as readline from 'readline';
import { passwordProblem } from '../auth/password-policy';
import { hashPassword } from '../auth/password-hash';
import { ensureDefaultSpace } from '../space/default-space';
import { parseCreateAdminArgs } from './create-admin-args';

/** Hỏi mật khẩu, không hiện ký tự gõ ra màn hình. */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void };
    const write = out._writeToOutput.bind(rl);
    out._writeToOutput = (s: string) => {
      if (s.includes(question)) write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function readPassword(): Promise<string | null> {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const first = await askHidden('Mật khẩu quản trị: ');
  const again = await askHidden('Nhập lại mật khẩu: ');
  if (first !== again) {
    console.error('Hai lần nhập không khớp.');
    return null;
  }
  return first;
}

async function main() {
  const args = parseCreateAdminArgs(process.argv.slice(2));
  if (typeof args === 'string') {
    console.error(args);
    process.exitCode = 2;
    return;
  }
  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email: args.email } });
    if (existing) {
      if (args.resetTwoFactor) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { totpSecretEnc: null, totpEnabledAt: null, totpLastStep: null, totpRecoveryHashes: [], tokenVersion: { increment: 1 } },
        });
        console.log(`Đã tắt xác thực hai lớp của ${args.email}; các phiên đăng nhập cũ đã bị đăng xuất.`);
        if (!args.promote) return;
      }
      if (existing.role === Role.ADMIN) {
        console.log(`${args.email} đã là quản trị viên.`);
        return;
      }
      if (!args.promote) {
        console.error(`${args.email} đã có tài khoản thường. Thêm --promote để nâng thành quản trị viên (giữ mật khẩu cũ).`);
        process.exitCode = 1;
        return;
      }
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: Role.ADMIN, tokenVersion: { increment: 1 }, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() },
      });
      console.log(`Đã nâng ${args.email} thành quản trị viên; các phiên đăng nhập cũ đã bị đăng xuất.`);
      return;
    }

    const password = await readPassword();
    if (password === null) {
      process.exitCode = 1;
      return;
    }
    const problem = passwordProblem(password, args.email);
    if (problem) {
      console.error(problem);
      process.exitCode = 1;
      return;
    }
    const user = await prisma.user.create({
      // Người vận hành tự tạo nên coi như email đã xác thực (QD-94)
      data: { email: args.email, fullName: args.name, passwordHash: await hashPassword(password), role: Role.ADMIN, emailVerifiedAt: new Date() },
    });
    await ensureDefaultSpace(prisma, user.id);
    console.log(`Đã tạo quản trị viên ${args.email}.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error('Không tạo được quản trị viên:', e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
