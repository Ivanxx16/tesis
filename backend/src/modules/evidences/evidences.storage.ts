import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env';

function getStorageRoot(): string {
  return path.resolve(process.cwd(), env.EVIDENCE_STORAGE_PATH);
}

export const evidenceStorage = {
  async save(storageKey: string, buffer: Buffer): Promise<void> {
    const root = getStorageRoot();
    await fs.mkdir(root, { recursive: true });
    const safeKey = path.basename(storageKey);
    const targetPath = path.join(root, safeKey);
    await fs.writeFile(targetPath, buffer, { mode: 0o600 });
  },

  async read(storageKey: string): Promise<Buffer> {
    const root = getStorageRoot();
    const safeKey = path.basename(storageKey);
    const targetPath = path.join(root, safeKey);
    return fs.readFile(targetPath);
  },

  async remove(storageKey: string): Promise<void> {
    const root = getStorageRoot();
    const safeKey = path.basename(storageKey);
    const targetPath = path.join(root, safeKey);
    await fs.rm(targetPath, { force: true });
  },
};
