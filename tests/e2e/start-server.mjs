import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbFile = path.join(dataDir, 'e2e-test.db');
fs.rmSync(dbFile, { force: true });
fs.rmSync(`${dbFile}-journal`, { force: true });
fs.rmSync(`${dbFile}-wal`, { force: true });
fs.rmSync(`${dbFile}-shm`, { force: true });

const uploadsDir = path.join(dataDir, 'e2e-uploads');
fs.rmSync(uploadsDir, { recursive: true, force: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const env = {
  ...process.env,
  DATABASE_URL: 'file:../data/e2e-test.db',
  STORAGE_DRIVER: 'local',
  LOCAL_UPLOADS_DIR: './data/e2e-uploads',
};

execSync('npx prisma db push --skip-generate', {
  cwd: process.cwd(),
  env,
  stdio: 'inherit',
});

execSync('npx tsx prisma/seed.ts', {
  cwd: process.cwd(),
  env,
  stdio: 'inherit',
});

const nextBin = path.resolve(
  process.cwd(),
  'node_modules',
  'next',
  'dist',
  'bin',
  'next'
);

const child = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', '3100'], {
  cwd: process.cwd(),
  env,
  stdio: 'inherit',
});

const shutdown = (signal) => {
  child.kill(signal);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
child.on('exit', (code) => process.exit(code ?? 0));
