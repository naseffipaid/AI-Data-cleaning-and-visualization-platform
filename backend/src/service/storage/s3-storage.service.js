import { S3Client, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env.js';

const s3Client = new S3Client({
  region: env.awsRegion,
  credentials: {
    accessKeyId: env.awsAccessKeyId,
    secretAccessKey: env.awsSecretAccessKey,
  },
});

export async function uploadS3Object({ key, body, contentType, metadata = {} }) {
  const uploader = new Upload({
    client: s3Client,
    params: {
      Bucket: env.awsS3Bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: metadata,
    },
    queueSize: 4,
    partSize: 5 * 1024 * 1024,
    leavePartsOnError: false,
  });

  await uploader.done();

  return {
    storageProvider: 's3',
    storageBucket: env.awsS3Bucket,
    storageKey: key,
  };
}

export async function deleteS3Object({ key }) {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.awsS3Bucket,
      Key: key,
    })
  );
}

export async function openS3ReadStream({ key }) {
  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: env.awsS3Bucket,
      Key: key,
    })
  );

  return response.Body;
}

export async function createS3DownloadUrl({ key, expiresIn = 900 }) {
  return getSignedUrl(
    s3Client,
    new GetObjectCommand({
      Bucket: env.awsS3Bucket,
      Key: key,
    }),
    { expiresIn }
  );
}