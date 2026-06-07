// import 'dotenv/config';

// const requiredDbVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
// const missingDbVars = requiredDbVars.filter((key) => !process.env[key]);

// if (missingDbVars.length > 0) {
//   throw new Error(`Missing required .env values: ${missingDbVars.join(', ')}`);
// }

// if (!process.env.JWT_ACCESS_SECRET) {
//   throw new Error('Missing required .env value: JWT_ACCESS_SECRET');
// }

// if (!process.env.GOOGLE_CLIENT_ID) {
//   throw new Error('Missing required .env value: GOOGLE_CLIENT_ID');
// }

// const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

// if (!Number.isInteger(bcryptSaltRounds) || bcryptSaltRounds < 8) {
//   throw new Error('BCRYPT_SALT_ROUNDS must be an integer >= 8');
// }

// const corsOriginRaw = process.env.CORS_ORIGIN ?? '*';
// const corsOrigins =
//   corsOriginRaw.trim() === '*'
//     ? '*'
//     : corsOriginRaw
//         .split(',')
//         .map((item) => item.trim())
//         .filter(Boolean);

// export const env = {
//   nodeEnv: process.env.NODE_ENV ?? 'development',
//   port: Number(process.env.PORT ?? 5000),
//   trustProxy: process.env.TRUST_PROXY === 'true',

//   dbHost: process.env.DB_HOST,
//   dbPort: Number(process.env.DB_PORT),
//   dbName: process.env.DB_NAME,
//   dbUser: process.env.DB_USER,
//   dbPassword: process.env.DB_PASSWORD,

//   corsOrigins,
//   jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
//   jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '1d',
//   bcryptSaltRounds,
//   googleClientId: process.env.GOOGLE_CLIENT_ID,
// };

import 'dotenv/config';

const requiredDbVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missingDbVars = requiredDbVars.filter((key) => !process.env[key]);

if (missingDbVars.length > 0) {
  throw new Error(`Missing required .env values: ${missingDbVars.join(', ')}`);
}

if (!process.env.JWT_ACCESS_SECRET) {
  throw new Error('Missing required .env value: JWT_ACCESS_SECRET');
}

if (!process.env.GOOGLE_CLIENT_ID) {
  throw new Error('Missing required .env value: GOOGLE_CLIENT_ID');
}

const storageProvider = String(process.env.STORAGE_PROVIDER ?? 'local').toLowerCase();

if (!['local', 's3'].includes(storageProvider)) {
  throw new Error('STORAGE_PROVIDER must be either "local" or "s3"');
}

if (storageProvider === 's3') {
  const requiredAwsVars = ['AWS_REGION', 'AWS_S3_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'];
  const missingAwsVars = requiredAwsVars.filter((key) => !process.env[key]);

  if (missingAwsVars.length > 0) {
    throw new Error(`Missing required .env values for S3: ${missingAwsVars.join(', ')}`);
  }
}

const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

if (!Number.isInteger(bcryptSaltRounds) || bcryptSaltRounds < 8) {
  throw new Error('BCRYPT_SALT_ROUNDS must be an integer >= 8');
}

const fileUploadMaxMb = Number(process.env.FILE_UPLOAD_MAX_MB ?? 1024);

if (!Number.isInteger(fileUploadMaxMb) || fileUploadMaxMb < 1) {
  throw new Error('FILE_UPLOAD_MAX_MB must be an integer >= 1');
}

const fileUploadMaxFiles = Number(process.env.FILE_UPLOAD_MAX_FILES ?? 100);

if (!Number.isInteger(fileUploadMaxFiles) || fileUploadMaxFiles < 1 || fileUploadMaxFiles > 100) {
  throw new Error('FILE_UPLOAD_MAX_FILES must be an integer between 1 and 100');
}

const corsOriginRaw = process.env.CORS_ORIGIN ?? '*';
const corsOrigins =
  corsOriginRaw.trim() === '*'
    ? '*'
    : corsOriginRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  trustProxy: process.env.TRUST_PROXY === 'true',

  dbHost: process.env.DB_HOST,
  dbPort: Number(process.env.DB_PORT),
  dbName: process.env.DB_NAME,
  dbUser: process.env.DB_USER,
  dbPassword: process.env.DB_PASSWORD,

  corsOrigins,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '1d',
  bcryptSaltRounds,
  googleClientId: process.env.GOOGLE_CLIENT_ID,

  storageProvider,
  localStorageRoot: process.env.LOCAL_STORAGE_ROOT ?? 'uploads',

  awsRegion: process.env.AWS_REGION ?? null,
  awsS3Bucket: process.env.AWS_S3_BUCKET ?? null,
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID ?? null,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? null,

  fileUploadMaxMb,
  fileUploadMaxBytes: fileUploadMaxMb * 1024 * 1024,
  fileUploadMaxFiles,
};