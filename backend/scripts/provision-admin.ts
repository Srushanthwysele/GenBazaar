import 'dotenv/config';
import * as argon2 from 'argon2';
import { AdminRole, PrismaClient, UserStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

type AdminAccountInput = {
  email: string;
  role: AdminRole;
};

function optionValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function printUsage(): void {
  console.log(
    'Usage: npx ts-node scripts/provision-admin.ts --admin-email <email> --super-admin-email <email> [--admin-subtype operations_admin|verification_admin]',
  );
}

function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error(`Invalid email address: ${email}`);
  }
  return normalized;
}

function nameFromEmail(email: string): string {
  return email
    .split('@')[0]
    .replace(/[._+-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .slice(0, 100);
}

async function promptHidden(prompt: string): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Run this command from an interactive terminal.');
  }

  process.stdout.write(prompt);
  return new Promise((resolve, reject) => {
    let value = '';
    const cleanup = () => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
    };
    const onData = (chunk: string | Buffer) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          process.stdout.write('\n');
          reject(new Error('Provisioning cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else if (character >= ' ') {
          value += character;
        }
      }
    };

    input.setEncoding('utf8');
    input.on('data', onData);
    input.setRawMode(true);
    input.resume();
  });
}

function validatePassword(password: string): void {
  if (
    password.length < 12 ||
    password.length > 128 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error(
      'Use a 12–128 character password with uppercase, lowercase, number, and special characters.',
    );
  }
}

async function collectPassword(label: string): Promise<string> {
  const password = await promptHidden(`${label} password: `);
  const confirmation = await promptHidden(
    `Confirm ${label.toLowerCase()} password: `,
  );
  if (password !== confirmation) {
    throw new Error(`${label} passwords do not match.`);
  }
  validatePassword(password);
  return password;
}

function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Unknown error.';
  const databaseUrl = process.env.DATABASE_URL;
  return message
    .replaceAll(databaseUrl || '\u0000', '[redacted database URL]')
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, '[redacted database URL]');
}

async function main(): Promise<void> {
  if (process.argv.includes('--help')) {
    printUsage();
    return;
  }

  const adminEmail = normalizeEmail(optionValue('--admin-email') ?? '');
  const superAdminEmail = normalizeEmail(
    optionValue('--super-admin-email') ?? '',
  );
  const adminSubtype = optionValue('--admin-subtype') ?? 'operations_admin';
  if (!['operations_admin', 'verification_admin'].includes(adminSubtype)) {
    throw new Error(
      '--admin-subtype must be operations_admin or verification_admin.',
    );
  }
  if (adminEmail === superAdminEmail) {
    throw new Error(
      'Admin and Super Admin must use different email addresses.',
    );
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured for this backend.');
  }

  const accounts: AdminAccountInput[] = [
    {
      email: adminEmail,
      role:
        adminSubtype === 'operations_admin'
          ? AdminRole.OPERATIONS_ADMIN
          : AdminRole.VERIFICATION_ADMIN,
    },
    { email: superAdminEmail, role: AdminRole.SUPER_ADMIN },
  ];

  console.log('The following active Admin accounts will be provisioned:');
  for (const account of accounts) {
    console.log(`- ${account.email} (${account.role})`);
  }
  const confirmation = await promptHidden(
    'Type CREATE to continue (input is hidden): ',
  );
  if (confirmation !== 'CREATE') {
    console.log('Provisioning cancelled; no accounts were created.');
    return;
  }

  const adminPassword = await collectPassword('Admin');
  const superAdminPassword = await collectPassword('Super Admin');
  const passwords = [adminPassword, superAdminPassword];
  const passwordHashes = await Promise.all(
    passwords.map((password) =>
      argon2.hash(password, { type: argon2.argon2id }),
    ),
  );

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  try {
    const created = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findMany({
        where: {
          email: {
            in: accounts.map((account) => account.email),
            mode: 'insensitive',
          },
        },
        select: { email: true },
      });
      if (existing.length) {
        throw new Error(
          `Account already exists for ${existing.map((user) => user.email).join(', ')}. No existing account was changed.`,
        );
      }

      const adminRole = await tx.role.upsert({
        where: { name: 'ADMIN' },
        update: {},
        create: { name: 'ADMIN' },
      });

      const users: { email: string }[] = [];
      for (const [index, account] of accounts.entries()) {
        users.push(
          await tx.user.create({
            data: {
              name: nameFromEmail(account.email),
              email: account.email,
              emailVerified: true,
              status: UserStatus.ACTIVE,
              passwordHash: passwordHashes[index],
              roles: { create: { roleId: adminRole.id } },
              adminProfile: { create: { role: account.role } },
            },
            select: { email: true },
          }),
        );
      }
      return users;
    });

    console.log('Provisioning complete:');
    for (const [index, user] of created.entries()) {
      console.log(`- ${user.email} (${accounts[index].role})`);
    }
    console.log('Passwords were not displayed or stored in plaintext.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(`Provisioning failed: ${safeErrorMessage(error)}`);
  process.exitCode = 1;
});
