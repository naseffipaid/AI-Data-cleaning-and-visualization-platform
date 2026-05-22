CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  method_key TEXT NOT NULL UNIQUE,
  method_name TEXT NOT NULL,
  method_kind payment_method_kind NOT NULL,
  currency CHAR(4),
  network_name TEXT,
  provider_name TEXT,
  requires_tx_hash BOOLEAN NOT NULL DEFAULT FALSE,
  requires_screenshot BOOLEAN NOT NULL DEFAULT FALSE,
  requires_manual_review BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS topup_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  payment_method_id UUID NOT NULL REFERENCES payment_methods(id) ON DELETE RESTRICT,
  amount NUMERIC(18,6) NOT NULL CHECK (amount > 0),
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  external_reference TEXT,
  blockchain_tx_hash TEXT,
  blockchain_network TEXT,
  payer_wallet_address TEXT,
  proof_url TEXT,
  proof_note TEXT,
  status payment_status NOT NULL DEFAULT 'pending',
  reviewed_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  current_verification_check_id UUID
);

CREATE TABLE IF NOT EXISTS payment_verification_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topup_request_id UUID NOT NULL REFERENCES topup_requests(id) ON DELETE CASCADE,
  check_type payment_verification_check_type NOT NULL,
  check_status payment_status NOT NULL DEFAULT 'pending',
  checked_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  checked_at TIMESTAMPTZ,
  external_reference TEXT,
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE topup_requests
  ADD CONSTRAINT fk_topup_requests_current_verification_check
  FOREIGN KEY (current_verification_check_id)
  REFERENCES payment_verification_checks(id)
  ON DELETE SET NULL
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  tx_type wallet_tx_type NOT NULL,
  tx_direction usage_meter_direction NOT NULL,
  amount NUMERIC(18,6) NOT NULL CHECK (amount > 0),
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  related_usage_charge_id UUID REFERENCES usage_charges(id) ON DELETE SET NULL,
  related_topup_request_id UUID REFERENCES topup_requests(id) ON DELETE SET NULL,
  balance_after NUMERIC(18,6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS social_platforms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_key social_platform_type NOT NULL UNIQUE,
  platform_name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS promo_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_name TEXT NOT NULL,
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  applies_to_all_costs BOOLEAN NOT NULL DEFAULT TRUE,
  stacking_behavior stacking_behavior NOT NULL DEFAULT 'stack',
  max_total_discount_percent NUMERIC(5,2),
  created_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS promo_discount_policy_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES promo_campaigns(id) ON DELETE CASCADE,
  submission_type promo_submission_type NOT NULL,
  discount_percent NUMERIC(5,2) NOT NULL CHECK (discount_percent >= 0),
  validity_days INTEGER NOT NULL CHECK (validity_days > 0),
  stacking_behavior stacking_behavior NOT NULL DEFAULT 'stack',
  applies_to_all_costs BOOLEAN NOT NULL DEFAULT TRUE,
  max_total_discount_percent NUMERIC(5,2),
  effective_from TIMESTAMPTZ NOT NULL,
  effective_to TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CHECK (effective_to IS NULL OR effective_to > effective_from)
);

CREATE TABLE IF NOT EXISTS promo_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES promo_campaigns(id) ON DELETE CASCADE,
  policy_version_id UUID REFERENCES promo_discount_policy_versions(id) ON DELETE SET NULL,
  social_platform_id UUID NOT NULL REFERENCES social_platforms(id) ON DELETE RESTRICT,
  submission_type promo_submission_type NOT NULL,
  video_url TEXT NOT NULL,
  video_duration_seconds INTEGER NOT NULL CHECK (video_duration_seconds BETWEEN 1 AND 60),
  video_title TEXT,
  status promo_status NOT NULL DEFAULT 'submitted',
  reviewed_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE OR REPLACE FUNCTION validate_promo_submission_campaign_consistency()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  policy_campaign_id UUID;
BEGIN
  IF NEW.policy_version_id IS NOT NULL THEN
    SELECT campaign_id INTO policy_campaign_id
    FROM promo_discount_policy_versions
    WHERE id = NEW.policy_version_id;

    IF policy_campaign_id IS DISTINCT FROM NEW.campaign_id THEN
      RAISE EXCEPTION 'promo_submissions.campaign_id must match promo_discount_policy_versions.campaign_id';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_promo_submission_campaign_consistency ON promo_submissions;
CREATE TRIGGER trg_validate_promo_submission_campaign_consistency
BEFORE INSERT OR UPDATE ON promo_submissions
FOR EACH ROW EXECUTE FUNCTION validate_promo_submission_campaign_consistency();

CREATE TABLE IF NOT EXISTS discount_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  promo_submission_id UUID NOT NULL UNIQUE REFERENCES promo_submissions(id) ON DELETE CASCADE,
  policy_version_id UUID REFERENCES promo_discount_policy_versions(id) ON DELETE SET NULL,
  discount_percent NUMERIC(5,2) NOT NULL CHECK (discount_percent >= 0),
  valid_from TIMESTAMPTZ NOT NULL,
  valid_until TIMESTAMPTZ NOT NULL,
  status verification_status NOT NULL DEFAULT 'pending',
  granted_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CHECK (valid_until > valid_from)
);

CREATE TABLE IF NOT EXISTS promo_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL UNIQUE REFERENCES promo_submissions(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  wallet_transaction_id UUID UNIQUE REFERENCES wallet_transactions(id) ON DELETE SET NULL,
  reward_amount NUMERIC(18,6) NOT NULL CHECK (reward_amount > 0),
  currency CHAR(4) NOT NULL DEFAULT 'USDT',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  target_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  action_name TEXT NOT NULL,
  action_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS voice_message_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  chat_message_id UUID NOT NULL,
  account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  audio_kind voice_audio_kind NOT NULL,
  uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  artifact_id UUID REFERENCES file_artifacts(id) ON DELETE SET NULL,
  transcript_text TEXT,
  transcript_language TEXT,
  duration_seconds NUMERIC(10,3),
  transcription_confidence NUMERIC(5,4),
  provider_name TEXT,
  model_name TEXT,
  voice_name TEXT,
  storage_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT fk_voice_asset_chat_message_session
    FOREIGN KEY (chat_message_id, session_id)
    REFERENCES chat_messages (id, session_id)
    ON DELETE CASCADE,
  UNIQUE (chat_message_id),
  CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  CHECK (transcription_confidence IS NULL OR transcription_confidence BETWEEN 0 AND 1)
);