import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { env } from '../../config/env.js';

const storageRoot = path.resolve(process.cwd(), env.localStorageRoot);

export function resolveLocalPath(storageKey) {
  return path.join(storageRoot, storageKey);
}

export async function uploadLocalObject({ key, body }) {
  const absolutePath = resolveLocalPath(key);

  await fsp.mkdir(path.dirname(absolutePath), { recursive: true });

  await pipeline(body, fs.createWriteStream(absolutePath));

  return {
    storageProvider: 'local',
    storageBucket: 'local',
    storageKey: key,
    absolutePath,
  };
}

export async function deleteLocalObject({ key }) {
  const absolutePath = resolveLocalPath(key);

  try {
    await fsp.unlink(absolutePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

export function openLocalReadStream({ key }) {
  const absolutePath = resolveLocalPath(key);
  return fs.createReadStream(absolutePath);
}