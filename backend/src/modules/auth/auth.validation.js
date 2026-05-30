import { ApiError } from '../../utils/ApiError.js';
import {
  ACCOUNT_KINDS,
  PUBLIC_SIGNUP_ACCOUNT_KIND,
} from '../../config/constants.js';

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeAccountKind(value) {
  return normalizeString(value).toLowerCase();
}

export function validateSignupPayload(body = {}) {
  const fullName = normalizeString(body.fullName ?? body.full_name);
  const email = normalizeString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const accountKind =
    normalizeAccountKind(body.accountKind ?? body.account_kind) ||
    PUBLIC_SIGNUP_ACCOUNT_KIND;

  if (!email) {
    throw new ApiError(400, 'Email is required');
  }

  if (!isEmail(email)) {
    throw new ApiError(400, 'Email format is invalid');
  }

  if (!password) {
    throw new ApiError(400, 'Password is required');
  }

  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  if (!Object.values(ACCOUNT_KINDS).includes(accountKind)) {
    throw new ApiError(400, 'Invalid account kind');
  }

  if (accountKind !== PUBLIC_SIGNUP_ACCOUNT_KIND) {
    throw new ApiError(
      403,
      'Public signup only allows customer accounts. Staff and service accounts must be created by an admin.'
    );
  }

  return {
    fullName: fullName || null,
    email,
    password,
    accountKind,
  };
}

export function validateLoginPayload(body = {}) {
  const email = normalizeString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    throw new ApiError(400, 'Email is required');
  }

  if (!isEmail(email)) {
    throw new ApiError(400, 'Email format is invalid');
  }

  if (!password) {
    throw new ApiError(400, 'Password is required');
  }

  return {
    email,
    password,
  };
}

export function validateGooglePayload(body = {}) {
  const credential = normalizeString(body.credential);

  if (!credential) {
    throw new ApiError(400, 'credential is required');
  }

  return { credential };
}

export function validateEmailVerificationPayload(body = {}) {
  const token = normalizeString(body.token);
  const code = normalizeString(body.code);
  const email = normalizeString(body.email).toLowerCase();

  if (!token && !(code && email)) {
    throw new ApiError(
      400,
      'Provide either token, or both code and email'
    );
  }

  return {
    token: token || null,
    code: code || null,
    email: email || null,
  };
}

export function validateRequestVerificationPayload(body = {}) {
  const email = normalizeString(body.email).toLowerCase();

  if (!email) {
    throw new ApiError(400, 'Email is required');
  }

  if (!isEmail(email)) {
    throw new ApiError(400, 'Email format is invalid');
  }

  return { email };
}