import crypto from 'node:crypto';
import { pool } from '../../db/pool.js';
import { VERIFICATION_PURPOSE } from '../../config/constants.js';
import {
  createChallenge,
  findPendingChallengeByTokenHash,
  markChallengeVerified,
} from './verification.repository.js';

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function createRawChallenge() {
  const code = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('hex');
  return { code, token };
}

function buildExpiresAt(minutes = 15) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export async function createEmailVerificationChallenge({
  accountId,
  destination,
  metadata = {},
  expiresInMinutes = 15,
}) {
  const raw = createRawChallenge();

  const challenge = await createChallenge(pool, {
    accountId,
    purpose: VERIFICATION_PURPOSE.EMAIL_VERIFICATION,
    destination,
    codeHash: sha256(raw.code),
    tokenHash: sha256(raw.token),
    expiresAt: buildExpiresAt(expiresInMinutes),
    metadata,
  });

  return {
    rawCode: raw.code,
    rawToken: raw.token,
    challenge,
  };
}

export async function createPasswordResetChallenge({
  accountId,
  destination,
  metadata = {},
  expiresInMinutes = 15,
}) {
  const raw = createRawChallenge();

  const challenge = await createChallenge(pool, {
    accountId,
    purpose: VERIFICATION_PURPOSE.PASSWORD_RESET,
    destination,
    codeHash: sha256(raw.code),
    tokenHash: sha256(raw.token),
    expiresAt: buildExpiresAt(expiresInMinutes),
    metadata,
  });

  return {
    rawCode: raw.code,
    rawToken: raw.token,
    challenge,
  };
}

export async function confirmChallengeByToken({ token, purpose }) {
  const tokenHash = sha256(token);
  const pending = await findPendingChallengeByTokenHash(tokenHash, purpose);

  if (!pending) {
    return null;
  }

  return markChallengeVerified(pool, pending.id);
}