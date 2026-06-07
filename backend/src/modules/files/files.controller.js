import Busboy from 'busboy';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { createS3DownloadUrl } from '../../service/storage/s3-storage.service.js';
import { resolveLocalPath } from '../../service/storage/local-storage.service.js';
import {
  getDownloadInfoForWorkspace,
  getFileForWorkspace,
  listFilesForWorkspace,
  uploadWorkspaceFile,
} from './files.service.js';
import {
  validateDownloadUrlQuery,
  validateListFilesQuery,
  validateUploadQuery,
} from './files.validation.js';

export async function uploadFile(req, res, next) {
  try {
    const { sessionId } = validateUploadQuery(req.query);

    const busboy = Busboy({
      headers: req.headers,
      limits: {
        files: env.fileUploadMaxFiles,
        fileSize: env.fileUploadMaxBytes,
      },
    });

    const result = await new Promise((resolve, reject) => {
      const allowedFieldNames = new Set(['file', 'files']);
      const uploadPromises = [];
      let fileSeen = 0;
      let settled = false;

      const fail = (error) => {
        if (!settled) {
          settled = true;
          reject(error);
        }
      };

      busboy.on('file', (fieldname, fileStream, info) => {
        if (!allowedFieldNames.has(fieldname)) {
          fileStream.resume();
          return;
        }

        fileSeen += 1;

        fileStream.on('limit', () => {
          fileStream.destroy(
            new ApiError(
              413,
              `File exceeds the maximum allowed size of ${env.fileUploadMaxMb} MB`
            )
          );
        });

        const uploadPromise = uploadWorkspaceFile({
          accountId: req.auth.account.id,
          workspaceId: req.params.workspaceId,
          sessionId,
          fileStream,
          originalFilename: info.filename,
          mimeType: info.mimeType,
          ipAddress: req.ip,
          userAgent: req.get('user-agent') ?? null,
        })
          .then((value) => ({
            status: 'fulfilled',
            value,
            originalFilename: info.filename,
          }))
          .catch((reason) => ({
            status: 'rejected',
            reason,
            originalFilename: info.filename,
          }));

        uploadPromises.push(uploadPromise);
      });

      busboy.on('filesLimit', () => {
        fail(new ApiError(413, `You can upload at most ${env.fileUploadMaxFiles} files per request`));
      });

      busboy.on('error', (error) => {
        fail(error);
      });

      busboy.on('finish', async () => {
        try {
          if (fileSeen === 0) {
            throw new ApiError(400, 'file is required');
          }

          const settledResults = await Promise.all(uploadPromises);

          const successes = settledResults
            .filter((item) => item.status === 'fulfilled')
            .map((item) => item.value);

          const failures = settledResults
            .filter((item) => item.status === 'rejected')
            .map((item) => ({
              originalFilename: item.originalFilename,
              message: item.reason?.message ?? 'Upload failed',
            }));

          if (successes.length === 0) {
            throw new ApiError(400, failures[0]?.message ?? 'File upload failed');
          }

          const responseData =
            successes.length === 1 && failures.length === 0
              ? successes[0]
              : {
                  uploadedFiles: successes,
                  counts: {
                    total: settledResults.length,
                    succeeded: successes.length,
                    failed: failures.length,
                  },
                  failures,
                };

          settled = true;
          resolve(responseData);
        } catch (error) {
          fail(error);
        }
      });

      req.pipe(busboy);
    });

    return res.status(201).json({
      success: true,
      message:
        result && Object.prototype.hasOwnProperty.call(result, 'uploadedFile')
          ? 'File uploaded successfully'
          : 'Files uploaded successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listFiles(req, res, next) {
  try {
    const { sessionId, limit, offset } = validateListFilesQuery(req.query);

    const result = await listFilesForWorkspace({
      accountId: req.auth.account.id,
      workspaceId: req.params.workspaceId,
      sessionId,
      limit,
      offset,
    });

    return res.status(200).json({
      success: true,
      message: 'Files loaded successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getFile(req, res, next) {
  try {
    const file = await getFileForWorkspace({
      accountId: req.auth.account.id,
      workspaceId: req.params.workspaceId,
      fileId: req.params.fileId,
    });

    return res.status(200).json({
      success: true,
      message: 'File loaded successfully',
      data: file,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDownloadUrl(req, res, next) {
  try {
    const { expiresIn } = validateDownloadUrlQuery(req.query);

    const result = await getDownloadInfoForWorkspace({
      accountId: req.auth.account.id,
      workspaceId: req.params.workspaceId,
      fileId: req.params.fileId,
      expiresIn,
    });

    return res.status(200).json({
      success: true,
      message: 'Download URL created successfully',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function downloadFile(req, res, next) {
  try {
    const file = await getFileForWorkspace({
      accountId: req.auth.account.id,
      workspaceId: req.params.workspaceId,
      fileId: req.params.fileId,
    });

    if (file.storage_provider === 'local') {
      const absolutePath = resolveLocalPath(file.storage_key);

      return res.download(absolutePath, file.original_filename, (error) => {
        if (error) {
          return next(error);
        }

        return undefined;
      });
    }

    const downloadUrl = await createS3DownloadUrl({
      key: file.storage_key,
      expiresIn: 900,
    });

    return res.redirect(downloadUrl);
  } catch (error) {
    return next(error);
  }
}