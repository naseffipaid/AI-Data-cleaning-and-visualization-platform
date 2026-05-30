import { ApiError } from '../../utils/ApiError.js';

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function ensureText(value, fieldName, minLength = 2, maxLength = 120) {
  const text = normalizeString(value);

  if (!text) {
    throw new ApiError(400, `${fieldName} is required`);
  }

  if (text.length < minLength || text.length > maxLength) {
    throw new ApiError(
      400,
      `${fieldName} must be between ${minLength} and ${maxLength} characters`
    );
  }

  return text;
}

export function validateCreateWorkspacePayload(body = {}) {
  const workspaceName = ensureText(
    body.workspaceName ?? body.workspace_name,
    'workspaceName'
  );

  const description =
    normalizeString(body.description ?? body.workspace_description) || null;

  const starterSessionTitle =
    normalizeString(body.starterSessionTitle ?? body.starter_session_title) ||
    'Starter Session';

  return {
    workspaceName,
    description,
    starterSessionTitle,
  };
}

export function validateUpdateWorkspacePayload(body = {}) {
  const workspaceName = ensureText(
    body.workspaceName ?? body.workspace_name,
    'workspaceName'
  );

  const description =
    normalizeString(body.description ?? body.workspace_description) || null;

  return {
    workspaceName,
    description,
  };
}

export function validateCreateSessionPayload(body = {}) {
  const sessionTitle =
    normalizeString(body.sessionTitle ?? body.session_title) || 'Session 1';

  return {
    sessionTitle,
  };
}

export function validateUpdateSessionPayload(body = {}) {
  const sessionTitle = ensureText(
    body.sessionTitle ?? body.session_title,
    'sessionTitle'
  );

  return {
    sessionTitle,
  };
}