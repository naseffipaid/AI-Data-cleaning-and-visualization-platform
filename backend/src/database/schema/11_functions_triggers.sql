CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION apply_wallet_transaction()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  current_balance NUMERIC(18,6);
  new_balance NUMERIC(18,6);
  wallet_owner UUID;
BEGIN
  SELECT balance, account_id
  INTO current_balance, wallet_owner
  FROM wallets
  WHERE id = NEW.wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'wallet % does not exist', NEW.wallet_id;
  END IF;

  IF wallet_owner IS DISTINCT FROM NEW.account_id THEN
    RAISE EXCEPTION 'wallet % does not belong to account %', NEW.wallet_id, NEW.account_id;
  END IF;

  IF NEW.tx_direction = 'credit' THEN
    new_balance := current_balance + NEW.amount;
  ELSE
    new_balance := current_balance - NEW.amount;
  END IF;

  IF new_balance < 0 THEN
    RAISE EXCEPTION 'wallet balance cannot go negative';
  END IF;

  UPDATE wallets
  SET balance = new_balance
  WHERE id = NEW.wallet_id;

  NEW.balance_after := new_balance;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION sync_topup_current_verification_check()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE topup_requests
  SET current_verification_check_id = NEW.id
  WHERE id = NEW.topup_request_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_models_updated_at ON ai_models;
CREATE TRIGGER trg_ai_models_updated_at BEFORE UPDATE ON ai_models FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON accounts;
CREATE TRIGGER trg_accounts_updated_at BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_account_identities_updated_at ON account_identities;
CREATE TRIGGER trg_account_identities_updated_at BEFORE UPDATE ON account_identities FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at BEFORE UPDATE ON staff_profiles FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_auth_challenges_updated_at ON auth_challenges;
CREATE TRIGGER trg_auth_challenges_updated_at BEFORE UPDATE ON auth_challenges FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_workspaces_updated_at ON workspaces;
CREATE TRIGGER trg_workspaces_updated_at BEFORE UPDATE ON workspaces FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_sessions_updated_at ON sessions;
CREATE TRIGGER trg_sessions_updated_at BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_chat_messages_updated_at ON chat_messages;
CREATE TRIGGER trg_chat_messages_updated_at BEFORE UPDATE ON chat_messages FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_uploaded_files_updated_at ON uploaded_files;
CREATE TRIGGER trg_uploaded_files_updated_at BEFORE UPDATE ON uploaded_files FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_file_artifacts_updated_at ON file_artifacts;
CREATE TRIGGER trg_file_artifacts_updated_at BEFORE UPDATE ON file_artifacts FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_profiles_updated_at ON dataset_profiles;
CREATE TRIGGER trg_dataset_profiles_updated_at BEFORE UPDATE ON dataset_profiles FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_datasets_updated_at ON datasets;
CREATE TRIGGER trg_datasets_updated_at BEFORE UPDATE ON datasets FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_versions_updated_at ON dataset_versions;
CREATE TRIGGER trg_dataset_versions_updated_at BEFORE UPDATE ON dataset_versions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_version_inputs_updated_at ON dataset_version_inputs;
CREATE TRIGGER trg_dataset_version_inputs_updated_at BEFORE UPDATE ON dataset_version_inputs FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_processing_jobs_updated_at ON processing_jobs;
CREATE TRIGGER trg_processing_jobs_updated_at BEFORE UPDATE ON processing_jobs FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_visualizations_updated_at ON visualizations;
CREATE TRIGGER trg_visualizations_updated_at BEFORE UPDATE ON visualizations FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_pricing_rate_versions_updated_at ON pricing_rate_versions;
CREATE TRIGGER trg_pricing_rate_versions_updated_at BEFORE UPDATE ON pricing_rate_versions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_payment_methods_updated_at ON payment_methods;
CREATE TRIGGER trg_payment_methods_updated_at BEFORE UPDATE ON payment_methods FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_topup_requests_updated_at ON topup_requests;
CREATE TRIGGER trg_topup_requests_updated_at BEFORE UPDATE ON topup_requests FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_payment_verification_checks_updated_at ON payment_verification_checks;
CREATE TRIGGER trg_payment_verification_checks_updated_at BEFORE UPDATE ON payment_verification_checks FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_campaigns_updated_at ON promo_campaigns;
CREATE TRIGGER trg_promo_campaigns_updated_at BEFORE UPDATE ON promo_campaigns FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_discount_policy_versions_updated_at ON promo_discount_policy_versions;
CREATE TRIGGER trg_promo_discount_policy_versions_updated_at BEFORE UPDATE ON promo_discount_policy_versions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_submissions_updated_at ON promo_submissions;
CREATE TRIGGER trg_promo_submissions_updated_at BEFORE UPDATE ON promo_submissions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_discount_entitlements_updated_at ON discount_entitlements;
CREATE TRIGGER trg_discount_entitlements_updated_at BEFORE UPDATE ON discount_entitlements FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_rewards_updated_at ON promo_rewards;
CREATE TRIGGER trg_promo_rewards_updated_at BEFORE UPDATE ON promo_rewards FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_social_platforms_updated_at ON social_platforms;
CREATE TRIGGER trg_social_platforms_updated_at BEFORE UPDATE ON social_platforms FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_wallets_updated_at ON wallets;
CREATE TRIGGER trg_wallets_updated_at BEFORE UPDATE ON wallets FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_voice_message_assets_updated_at ON voice_message_assets;
CREATE TRIGGER trg_voice_message_assets_updated_at BEFORE UPDATE ON voice_message_assets FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_apply_wallet_transaction ON wallet_transactions;
CREATE TRIGGER trg_apply_wallet_transaction BEFORE INSERT ON wallet_transactions FOR EACH ROW EXECUTE FUNCTION apply_wallet_transaction();

DROP TRIGGER IF EXISTS trg_sync_topup_current_verification_check ON payment_verification_checks;
CREATE TRIGGER trg_sync_topup_current_verification_check AFTER INSERT ON payment_verification_checks FOR EACH ROW EXECUTE FUNCTION sync_topup_current_verification_check();