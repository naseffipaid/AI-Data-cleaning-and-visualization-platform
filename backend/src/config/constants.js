export const ACCOUNT_KINDS = Object.freeze({
  CUSTOMER: 'customer',
  STAFF: 'staff',
  SERVICE: 'service',
});

export const PUBLIC_SIGNUP_ACCOUNT_KIND = ACCOUNT_KINDS.CUSTOMER;
export const MANAGED_ACCOUNT_KINDS = [
  ACCOUNT_KINDS.STAFF,
  ACCOUNT_KINDS.SERVICE,
];

export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  PENDING: 'pending',
  SUSPENDED: 'suspended',
  DELETED: 'deleted',
};

export const AUTH_PROVIDER = {
  EMAIL: 'email',
  GOOGLE: 'google',
  MICROSOFT: 'microsoft',
  APPLE: 'apple',
  GITHUB: 'github',
};

export const LOGIN_LOCK_THRESHOLD = 5;
export const LOGIN_LOCK_MINUTES = 15;

export const VERIFICATION_PURPOSE = {
  EMAIL_VERIFICATION: 'email_verification',
  PASSWORD_RESET: 'password_reset',
  STAFF_INVITE: 'staff_invite',
  TOPUP_VERIFICATION: 'topup_verification',
};

export const VERIFICATION_STATUS = {
  PENDING: 'pending',
  VERIFIED: 'verified',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
};

export const DEFAULT_ADMIN_ROLE_KEY = 'admin';