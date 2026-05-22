CREATE TABLE IF NOT EXISTS usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
  session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
  uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  ai_model_id UUID REFERENCES ai_models(id) ON DELETE SET NULL,
  event_type usage_event_type NOT NULL,
  operation_name TEXT,
  request_id TEXT,
  duration_ms INTEGER,
  input_tokens INTEGER,
  output_tokens INTEGER,
  pages_processed INTEGER,
  files_processed INTEGER,
  images_processed INTEGER,
  seconds_used NUMERIC(18,6),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address INET,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS usage_event_meters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usage_event_id UUID NOT NULL REFERENCES usage_events(id) ON DELETE CASCADE,
  meter_type usage_meter_type NOT NULL,
  direction usage_meter_direction NOT NULL,
  quantity NUMERIC(18,6) NOT NULL CHECK (quantity >= 0),
  unit_name TEXT NOT NULL,
  ai_model_id UUID REFERENCES ai_models(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pricing_rate_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meter_type usage_meter_type NOT NULL,
  unit_name TEXT NOT NULL,
  ai_model_id UUID REFERENCES ai_models(id) ON DELETE SET NULL,
  unit_price NUMERIC(18,6) NOT NULL CHECK (unit_price >= 0),
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  effective_from TIMESTAMPTZ NOT NULL,
  effective_to TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CHECK (effective_to IS NULL OR effective_to > effective_from)
);

CREATE TABLE IF NOT EXISTS usage_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usage_event_id UUID NOT NULL REFERENCES usage_events(id) ON DELETE CASCADE,
  usage_event_meter_id UUID NOT NULL REFERENCES usage_event_meters(id) ON DELETE CASCADE,
  pricing_rate_version_id UUID NOT NULL REFERENCES pricing_rate_versions(id) ON DELETE RESTRICT,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
  charge_amount NUMERIC(18,6) NOT NULL CHECK (charge_amount >= 0),
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  billed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  balance NUMERIC(18,6) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (balance >= 0)
);