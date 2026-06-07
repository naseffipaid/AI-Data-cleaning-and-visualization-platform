import { ApiError } from '../../utils/ApiError.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseOptionalUuid(value, fieldName) {
  const normalized = normalizeString(value);

  if (!normalized) {
    return null;
  }

  if (!UUID_REGEX.test(normalized)) {
    throw new ApiError(400, `${fieldName} is invalid`);
  }

  return normalized;
}

export function validateUploadQuery(query = {}) {
  return {
    sessionId: parseOptionalUuid(query.sessionId, 'sessionId'),
  };
}

export function validateListFilesQuery(query = {}) {
  const sessionId = parseOptionalUuid(query.sessionId, 'sessionId');

  const limitRaw = Number(query.limit ?? 25);
  const offsetRaw = Number(query.offset ?? 0);

  const limit = Number.isInteger(limitRaw) ? limitRaw : 25;
  const offset = Number.isInteger(offsetRaw) ? offsetRaw : 0;

  if (limit < 1 || limit > 100) {
    throw new ApiError(400, 'limit must be between 1 and 100');
  }

  if (offset < 0) {
    throw new ApiError(400, 'offset must be 0 or more');
  }

  return {
    sessionId,
    limit,
    offset,
  };
}

export function validateDownloadUrlQuery(query = {}) {
  const expiresInRaw = Number(query.expiresIn ?? 900);

  if (!Number.isInteger(expiresInRaw)) {
    throw new ApiError(400, 'expiresIn must be an integer');
  }

  if (expiresInRaw < 60 || expiresInRaw > 604800) {
    throw new ApiError(400, 'expiresIn must be between 60 and 604800 seconds');
  }

  return {
    expiresIn: expiresInRaw,
  };
}