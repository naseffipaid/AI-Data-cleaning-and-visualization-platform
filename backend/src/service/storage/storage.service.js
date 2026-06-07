import { env } from '../../config/env.js';
import { deleteLocalObject, openLocalReadStream, uploadLocalObject } from './local-storage.service.js';
import { createS3DownloadUrl, deleteS3Object, openS3ReadStream, uploadS3Object } from './s3-storage.service.js';

export function getStorageProvider() {
  return env.storageProvider;
}

export async function uploadObject(params) {
  if (env.storageProvider === 'local') {
    return uploadLocalObject(params);
  }

  return uploadS3Object(params);
}

export async function deleteObject(params) {
  if (env.storageProvider === 'local') {
    return deleteLocalObject(params);
  }

  return deleteS3Object(params);
}

export async function openReadStream({ storageProvider, key }) {
  if (storageProvider === 'local') {
    return openLocalReadStream({ key });
  }

  return openS3ReadStream({ key });
}

export async function createDownloadUrl({ storageProvider, key, expiresIn = 900 }) {
  if (storageProvider === 'local') {
    return null;
  }

  return createS3DownloadUrl({ key, expiresIn });
}