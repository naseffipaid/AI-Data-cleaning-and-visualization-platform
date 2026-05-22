BEGIN;

INSERT INTO roles (role_key, display_name)
VALUES
  ('staff', 'Staff'),
  ('admin', 'Admin')
ON CONFLICT (role_key) DO NOTHING;

INSERT INTO permissions (permission_key, display_name, description)
VALUES
  ('accounts.read_self', 'Read Own Account', 'View your own account profile'),
  ('accounts.update_self', 'Update Own Account', 'Update your own account profile'),
  ('auth.request_password_reset', 'Request Password Reset', 'Request a password reset challenge'),
  ('auth.verify_email', 'Verify Email', 'Verify email ownership'),
  ('rbac.read_self', 'Read Own Access', 'View own roles and permissions'),
  ('platform.manage_users', 'Manage Users', 'Create or manage user accounts'),
  ('platform.manage_roles', 'Manage Roles', 'Assign or manage roles and permissions')
ON CONFLICT (permission_key) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.permission_key IN (
  'accounts.read_self',
  'accounts.update_self',
  'auth.request_password_reset',
  'auth.verify_email',
  'rbac.read_self'
)
WHERE r.role_key = 'staff'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.permission_key IN (
  'accounts.read_self',
  'accounts.update_self',
  'auth.request_password_reset',
  'auth.verify_email',
  'rbac.read_self',
  'platform.manage_users',
  'platform.manage_roles'
)
WHERE r.role_key = 'admin'
ON CONFLICT DO NOTHING;

COMMIT;