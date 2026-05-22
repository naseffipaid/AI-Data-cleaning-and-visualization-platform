-- =========================================================
-- Schema header.
-- FINAL UPDATED DATA CLEANING + VISUALIZATION + CHAT + BILLING + VOICE PLATFORM
-- Added dataset lineage layer for cleaned, appended, and merged outputs.
-- Raw audio is stored in object storage; the database keeps file/artifact references and metadata.
-- =========================================================

-- =========================================================
-- Extensions.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS vector;

-- =========================================================
-- ENUM TYPES.

DO $$ BEGIN
    CREATE TYPE account_kind AS ENUM ('customer', 'staff', 'service');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE account_status AS ENUM ('active', 'pending', 'suspended', 'deleted');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE auth_provider AS ENUM ('email', 'google', 'microsoft', 'apple', 'github');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE session_status AS ENUM ('active', 'archived', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE file_format AS ENUM ('csv', 'xlsx', 'xls', 'pdf', 'json', 'txt', 'parquet', 'docx', 'image', 'audio', 'mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'webm', 'opus');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE file_status AS ENUM ('uploaded', 'parsed', 'cleaned', 'failed', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE artifact_kind AS ENUM ('raw_file', 'extracted_text', 'cleaned_dataset', 'summary_report', 'chart_image', 'raw_audio', 'speech_transcript', 'tts_audio');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE message_role AS ENUM ('user', 'assistant', 'system', 'tool');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE job_status AS ENUM ('queued', 'running', 'succeeded', 'failed', 'canceled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE usage_event_type AS ENUM ('api_call', 'chat_turn', 'file_upload', 'file_parse', 'embedding', 'visualization', 'page_view', 'click', 'login', 'speech_to_text', 'text_to_speech', 'voice_turn');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE usage_meter_type AS ENUM ('request', 'input_token', 'output_token', 'file', 'page', 'second', 'image', 'embedding', 'custom', 'audio_second', 'stt_second', 'tts_second');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE usage_meter_direction AS ENUM ('credit', 'debit');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE verification_purpose AS ENUM ('email_verification', 'password_reset', 'staff_invite', 'topup_verification');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'expired', 'revoked');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE wallet_tx_type AS ENUM ('topup_credit', 'manual_credit', 'usage_debit', 'discount_credit', 'refund', 'adjustment');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('pending', 'verified', 'rejected', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE promo_status AS ENUM ('submitted', 'under_review', 'approved', 'rejected', 'credited');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE visualization_type AS ENUM ('bar', 'line', 'scatter', 'pie', 'histogram', 'box', 'heatmap', 'table', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE promo_submission_type AS ENUM ('platform_template', 'custom_video');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE social_platform_type AS ENUM ('youtube', 'tiktok', 'instagram', 'facebook', 'linkedin', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE stacking_behavior AS ENUM ('stack', 'replace', 'extend');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method_kind AS ENUM ('crypto_wallet', 'binance_pay', 'bank_transfer', 'card', 'mobile_money', 'manual_crypto', 'other');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_verification_check_type AS ENUM ('screenshot', 'blockchain_tx', 'provider_api', 'manual_review');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE voice_audio_kind AS ENUM ('input', 'output');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ADDED: dataset lineage enums.
DO $$ BEGIN
    CREATE TYPE dataset_status AS ENUM ('draft', 'ready', 'archived', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE dataset_version_kind AS ENUM ('cleaned', 'appended', 'merged');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- =========================================================
-- Table 1: ai_models.

CREATE TABLE IF NOT EXISTS ai_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_name TEXT NOT NULL,
    model_name TEXT NOT NULL,
    model_family TEXT,
    modality TEXT,
    context_window INTEGER,
    embedding_dimensions INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider_name, model_name)
);

-- =========================================================
-- Table 2: accounts.

CREATE TABLE IF NOT EXISTS accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_kind account_kind NOT NULL DEFAULT 'customer',
    status account_status NOT NULL DEFAULT 'active',
    full_name TEXT,
    email CITEXT NOT NULL UNIQUE,
    password_hash TEXT,
    google_sub TEXT UNIQUE,
    phone_number TEXT,
    email_verified_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,
    failed_login_count INTEGER NOT NULL DEFAULT 0,
    last_failed_at TIMESTAMPTZ,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    last_seen_ip INET,
    last_seen_user_agent TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

-- =========================================================
-- Table 3: account_identities.

CREATE TABLE IF NOT EXISTS account_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    provider auth_provider NOT NULL,
    provider_subject TEXT NOT NULL,
    provider_email CITEXT,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_subject)
);

-- =========================================================
-- Table 4: roles.

CREATE TABLE IF NOT EXISTS roles (
    id SMALLSERIAL PRIMARY KEY,
    role_key TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 4.1: permissions.

CREATE TABLE IF NOT EXISTS permissions (
    id SMALLSERIAL PRIMARY KEY,
    permission_key TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 4.2: role_permissions.

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id SMALLINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id SMALLINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES accounts(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (role_id, permission_id)
);

-- =========================================================
-- Table 5: account_roles.

CREATE TABLE IF NOT EXISTS account_roles (
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    role_id SMALLINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES accounts(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, role_id)
);

-- =========================================================
-- Table 6: staff_profiles.

CREATE TABLE IF NOT EXISTS staff_profiles (
    account_id UUID PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    employee_code TEXT UNIQUE,
    department TEXT,
    hired_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 7: auth_challenges.

CREATE TABLE IF NOT EXISTS auth_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    purpose verification_purpose NOT NULL,
    destination CITEXT NOT NULL,
    code_hash TEXT,
    token_hash TEXT,
    status verification_status NOT NULL DEFAULT 'pending',
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 8: login_events.

CREATE TABLE IF NOT EXISTS login_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    provider auth_provider NOT NULL,
    success BOOLEAN NOT NULL DEFAULT TRUE,
    ip_address INET,
    user_agent TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 9: workspaces.

CREATE TABLE IF NOT EXISTS workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    workspace_name TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 10: sessions.

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    owner_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    session_title TEXT,
    status session_status NOT NULL DEFAULT 'active',
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 11: chat_messages.
-- UNIQUE (id, session_id) supports the composite FK from voice_message_assets.

CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    message_index INTEGER NOT NULL,
    role message_role NOT NULL,
    content TEXT NOT NULL,
    content_length INTEGER GENERATED ALWAYS AS (char_length(content)) STORED,
    model_name TEXT,
    token_count INTEGER,
    tool_name TEXT,
    tool_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (session_id, message_index),
    UNIQUE (id, session_id)
);

-- =========================================================
-- Table 12: uploaded_files.

CREATE TABLE IF NOT EXISTS uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    uploaded_by_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    original_filename TEXT NOT NULL,
    file_format file_format NOT NULL,
    mime_type TEXT,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
    storage_provider TEXT NOT NULL DEFAULT 's3',
    storage_bucket TEXT NOT NULL,
    storage_key TEXT NOT NULL UNIQUE,
    sha256 TEXT,
    parse_status file_status NOT NULL DEFAULT 'uploaded',
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 13: session_files.

CREATE TABLE IF NOT EXISTS session_files (
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    uploaded_file_id UUID NOT NULL REFERENCES uploaded_files(id) ON DELETE CASCADE,
    attached_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (session_id, uploaded_file_id)
);

-- =========================================================
-- Table 14: file_artifacts.

CREATE TABLE IF NOT EXISTS file_artifacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_file_id UUID NOT NULL REFERENCES uploaded_files(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    artifact_kind artifact_kind NOT NULL,
    artifact_name TEXT NOT NULL DEFAULT '',
    content_type TEXT,
    storage_provider TEXT NOT NULL DEFAULT 's3',
    storage_bucket TEXT,
    storage_key TEXT,
    text_content TEXT,
    row_count BIGINT,
    column_count BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (uploaded_file_id, artifact_kind, artifact_name)
);

-- =========================================================
-- Table 15: dataset_profiles.

CREATE TABLE IF NOT EXISTS dataset_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_file_id UUID NOT NULL UNIQUE REFERENCES uploaded_files(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    profile_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 17: processing_jobs.

CREATE TABLE IF NOT EXISTS processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    job_type TEXT NOT NULL,
    status job_status NOT NULL DEFAULT 'queued',
    input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Added section: dataset lineage for cleaned, appended, and merged outputs.
-- This lets the platform keep one clean result per file, then build versioned
-- combined datasets when the agent decides append/merge is needed.

-- Table 15.1: datasets.

CREATE TABLE IF NOT EXISTS datasets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    created_by_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    dataset_name TEXT NOT NULL,
    description TEXT,
    status dataset_status NOT NULL DEFAULT 'draft',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (workspace_id, dataset_name)
);

-- Table 15.2: dataset_versions.

CREATE TABLE IF NOT EXISTS dataset_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    version_kind dataset_version_kind NOT NULL,
    derived_from_version_id UUID REFERENCES dataset_versions(id) ON DELETE SET NULL,
    created_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    created_by_job_id UUID REFERENCES processing_jobs(id) ON DELETE SET NULL,
    operation_spec JSONB NOT NULL DEFAULT '{}'::jsonb,
    result_row_count BIGINT,
    result_column_count BIGINT,
    result_file_format file_format,
    result_mime_type TEXT,
    result_storage_provider TEXT NOT NULL DEFAULT 's3',
    result_storage_bucket TEXT,
    result_storage_key TEXT,
    result_sha256 TEXT,
    result_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (dataset_id, version_number),
    UNIQUE (result_storage_key)
);

-- Table 15.3: dataset_sources.
-- ADDED: direct lineage between uploaded files and datasets.

CREATE TABLE IF NOT EXISTS dataset_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    uploaded_file_id UUID NOT NULL REFERENCES uploaded_files(id) ON DELETE CASCADE,
    contribution_type TEXT NOT NULL DEFAULT 'source',
    merge_strategy TEXT,
    weight NUMERIC(10,4),
    source_order INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (dataset_id, uploaded_file_id)
);

-- Table 15.4: dataset_version_inputs.

CREATE TABLE IF NOT EXISTS dataset_version_inputs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_version_id UUID NOT NULL REFERENCES dataset_versions(id) ON DELETE CASCADE,
    input_position INTEGER NOT NULL,
    source_artifact_id UUID REFERENCES file_artifacts(id) ON DELETE CASCADE,
    source_dataset_version_id UUID REFERENCES dataset_versions(id) ON DELETE CASCADE,
    source_label TEXT,
    contribution_role TEXT NOT NULL DEFAULT 'input',
    transformation_notes TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (source_artifact_id IS NOT NULL)::int +
        (source_dataset_version_id IS NOT NULL)::int = 1
    ),
    UNIQUE (dataset_version_id, input_position)
);

-- =========================================================
-- Table 16: document_chunks.
-- embedding column has explicit dimension vector(1536).

CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_file_id UUID NOT NULL REFERENCES uploaded_files(id) ON DELETE CASCADE,
    artifact_id UUID REFERENCES file_artifacts(id) ON DELETE SET NULL,
    chunk_index INTEGER NOT NULL,
    source_column_name TEXT,
    chunk_text TEXT NOT NULL,
    token_count INTEGER,
    embedding_model_id UUID REFERENCES ai_models(id) ON DELETE SET NULL,
    embedding_dimensions INTEGER,
    embedding vector(1536),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (uploaded_file_id, chunk_index)
);

-- =========================================================
-- ADDED: AI operation logs, suggestions, and user decisions.
-- These tables create a permanent explainability/audit trail for file uploads,
-- cleaning steps, append/merge recommendations, approvals, and executions.
-- They are linked to accounts, sessions, workspaces, files, datasets, dataset versions, and jobs.

-- Table 16.1: ai_operation_logs.

CREATE TABLE IF NOT EXISTS ai_operation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    processing_job_id UUID REFERENCES processing_jobs(id) ON DELETE SET NULL,
    uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    dataset_id UUID REFERENCES datasets(id) ON DELETE SET NULL,
    dataset_version_id UUID REFERENCES dataset_versions(id) ON DELETE SET NULL,
    parent_operation_id UUID REFERENCES ai_operation_logs(id) ON DELETE CASCADE,
    operation_type TEXT NOT NULL,
    operation_step TEXT NOT NULL,
    status job_status NOT NULL DEFAULT 'queued',
    confidence_score NUMERIC(5,4),
    reasoning_summary TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    CHECK (confidence_score IS NULL OR confidence_score BETWEEN 0 AND 1)
);

-- Table 16.2: ai_operation_targets.

CREATE TABLE IF NOT EXISTS ai_operation_targets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    operation_id UUID NOT NULL REFERENCES ai_operation_logs(id) ON DELETE CASCADE,
    target_kind TEXT NOT NULL,
    target_uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE CASCADE,
    target_dataset_id UUID REFERENCES datasets(id) ON DELETE CASCADE,
    target_dataset_version_id UUID REFERENCES dataset_versions(id) ON DELETE CASCADE,
    target_artifact_id UUID REFERENCES file_artifacts(id) ON DELETE CASCADE,
    target_chat_message_id UUID REFERENCES chat_messages(id) ON DELETE CASCADE,
    target_visualization_id UUID REFERENCES visualizations(id) ON DELETE CASCADE,
    target_order INTEGER NOT NULL DEFAULT 1,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (target_uploaded_file_id IS NOT NULL)::int +
        (target_dataset_id IS NOT NULL)::int +
        (target_dataset_version_id IS NOT NULL)::int +
        (target_artifact_id IS NOT NULL)::int +
        (target_chat_message_id IS NOT NULL)::int +
        (target_visualization_id IS NOT NULL)::int = 1
    ),
    UNIQUE (operation_id, target_order)
);

-- Table 16.3: ai_user_decisions.

CREATE TABLE IF NOT EXISTS ai_user_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    operation_id UUID NOT NULL REFERENCES ai_operation_logs(id) ON DELETE CASCADE,
    decided_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    decision_status TEXT NOT NULL,
    decision_notes TEXT,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Helpful indexes for AI workflow tracking.

CREATE INDEX IF NOT EXISTS idx_ai_operation_logs_workspace_time ON ai_operation_logs (workspace_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_operation_logs_session_time ON ai_operation_logs (session_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_operation_logs_job_time ON ai_operation_logs (processing_job_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_operation_logs_file_time ON ai_operation_logs (uploaded_file_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_operation_logs_dataset_time ON ai_operation_logs (dataset_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_operation_targets_operation ON ai_operation_targets (operation_id);
CREATE INDEX IF NOT EXISTS idx_ai_operation_targets_uploaded_file ON ai_operation_targets (target_uploaded_file_id);
CREATE INDEX IF NOT EXISTS idx_ai_operation_targets_dataset ON ai_operation_targets (target_dataset_id);
CREATE INDEX IF NOT EXISTS idx_ai_operation_targets_dataset_version ON ai_operation_targets (target_dataset_version_id);
CREATE INDEX IF NOT EXISTS idx_ai_operation_targets_artifact ON ai_operation_targets (target_artifact_id);

-- =========================================================
-- Table 18: visualizations.
-- ADDED: visualization can now target a derived dataset version directly.

CREATE TABLE IF NOT EXISTS visualizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    uploaded_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    dataset_version_id UUID REFERENCES dataset_versions(id) ON DELETE SET NULL,
    requested_by_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    visualization_type visualization_type NOT NULL,
    title TEXT,
    chart_spec JSONB NOT NULL,
    artifact_id UUID REFERENCES file_artifacts(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 19: usage_events.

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

-- =========================================================
-- Table 20: usage_event_meters.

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

-- =========================================================
-- Table 21: pricing_rate_versions.

CREATE TABLE IF NOT EXISTS pricing_rate_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meter_type usage_meter_type NOT NULL,
    unit_name TEXT NOT NULL,
    ai_model_id UUID REFERENCES ai_models(id) ON DELETE SET NULL,
    unit_price NUMERIC(18,6) NOT NULL CHECK (unit_price >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    effective_from TIMESTAMPTZ NOT NULL,
    effective_to TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    CHECK (effective_to IS NULL OR effective_to > effective_from)
);

-- =========================================================
-- Table 22: usage_charges.

CREATE TABLE IF NOT EXISTS usage_charges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usage_event_id UUID NOT NULL REFERENCES usage_events(id) ON DELETE CASCADE,
    usage_event_meter_id UUID NOT NULL REFERENCES usage_event_meters(id) ON DELETE CASCADE,
    pricing_rate_version_id UUID NOT NULL REFERENCES pricing_rate_versions(id) ON DELETE RESTRICT,
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
    charge_amount NUMERIC(18,6) NOT NULL CHECK (charge_amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    billed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 23: wallets.

CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    balance NUMERIC(18,6) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (balance >= 0)
);

-- =========================================================
-- Table 24: payment_methods.

CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    method_key TEXT NOT NULL UNIQUE,
    method_name TEXT NOT NULL,
    method_kind payment_method_kind NOT NULL,
    currency CHAR(3),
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

-- =========================================================
-- Table 25: topup_requests.

CREATE TABLE IF NOT EXISTS topup_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    payment_method_id UUID NOT NULL REFERENCES payment_methods(id) ON DELETE RESTRICT,
    amount NUMERIC(18,6) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD',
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

-- =========================================================
-- Table 26: payment_verification_checks.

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

-- =========================================================
-- Table 27: wallet_transactions.

CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    tx_type wallet_tx_type NOT NULL,
    tx_direction usage_meter_direction NOT NULL,
    amount NUMERIC(18,6) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    related_usage_charge_id UUID REFERENCES usage_charges(id) ON DELETE SET NULL,
    related_topup_request_id UUID REFERENCES topup_requests(id) ON DELETE SET NULL,
    balance_after NUMERIC(18,6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 28: social_platforms.

CREATE TABLE IF NOT EXISTS social_platforms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform_key social_platform_type NOT NULL UNIQUE,
    platform_name TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 29: promo_campaigns.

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

-- =========================================================
-- Table 30: promo_discount_policy_versions.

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

-- =========================================================
-- Table 31: promo_submissions.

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

-- =========================================================
-- Promo campaign/policy consistency function and trigger.

CREATE OR REPLACE FUNCTION validate_promo_submission_campaign_consistency()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    policy_campaign_id UUID;
BEGIN
    IF NEW.policy_version_id IS NOT NULL THEN
        SELECT campaign_id
        INTO policy_campaign_id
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
FOR EACH ROW
EXECUTE FUNCTION validate_promo_submission_campaign_consistency();

-- =========================================================
-- Table 32: discount_entitlements.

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

-- =========================================================
-- Table 33: promo_rewards.

CREATE TABLE IF NOT EXISTS promo_rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID NOT NULL UNIQUE REFERENCES promo_submissions(id) ON DELETE CASCADE,
    account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    wallet_transaction_id UUID UNIQUE REFERENCES wallet_transactions(id) ON DELETE SET NULL,
    reward_amount NUMERIC(18,6) NOT NULL CHECK (reward_amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- =========================================================
-- Table 34: admin_actions.

CREATE TABLE IF NOT EXISTS admin_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    target_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
    action_name TEXT NOT NULL,
    action_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address INET,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================
-- Table 35: voice_message_assets.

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

-- =========================================================
-- Updated_at helper.

CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- =========================================================
-- Wallet transaction application helper.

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

-- =========================================================
-- Top-up verification sync helper.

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

-- =========================================================
-- Updated_at triggers.

DROP TRIGGER IF EXISTS trg_ai_models_updated_at ON ai_models;
CREATE TRIGGER trg_ai_models_updated_at
BEFORE UPDATE ON ai_models
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON accounts;
CREATE TRIGGER trg_accounts_updated_at
BEFORE UPDATE ON accounts
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_account_identities_updated_at ON account_identities;
CREATE TRIGGER trg_account_identities_updated_at
BEFORE UPDATE ON account_identities
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at
BEFORE UPDATE ON staff_profiles
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_auth_challenges_updated_at ON auth_challenges;
CREATE TRIGGER trg_auth_challenges_updated_at
BEFORE UPDATE ON auth_challenges
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_workspaces_updated_at ON workspaces;
CREATE TRIGGER trg_workspaces_updated_at
BEFORE UPDATE ON workspaces
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_sessions_updated_at ON sessions;
CREATE TRIGGER trg_sessions_updated_at
BEFORE UPDATE ON sessions
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_chat_messages_updated_at ON chat_messages;
CREATE TRIGGER trg_chat_messages_updated_at
BEFORE UPDATE ON chat_messages
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_uploaded_files_updated_at ON uploaded_files;
CREATE TRIGGER trg_uploaded_files_updated_at
BEFORE UPDATE ON uploaded_files
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_file_artifacts_updated_at ON file_artifacts;
CREATE TRIGGER trg_file_artifacts_updated_at
BEFORE UPDATE ON file_artifacts
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_profiles_updated_at ON dataset_profiles;
CREATE TRIGGER trg_dataset_profiles_updated_at
BEFORE UPDATE ON dataset_profiles
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

-- ADDED: dataset lineage triggers.

DROP TRIGGER IF EXISTS trg_datasets_updated_at ON datasets;
CREATE TRIGGER trg_datasets_updated_at
BEFORE UPDATE ON datasets
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_versions_updated_at ON dataset_versions;
CREATE TRIGGER trg_dataset_versions_updated_at
BEFORE UPDATE ON dataset_versions
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_version_inputs_updated_at ON dataset_version_inputs;
CREATE TRIGGER trg_dataset_version_inputs_updated_at
BEFORE UPDATE ON dataset_version_inputs
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_processing_jobs_updated_at ON processing_jobs;
CREATE TRIGGER trg_processing_jobs_updated_at
BEFORE UPDATE ON processing_jobs
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_visualizations_updated_at ON visualizations;
CREATE TRIGGER trg_visualizations_updated_at
BEFORE UPDATE ON visualizations
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_pricing_rate_versions_updated_at ON pricing_rate_versions;
CREATE TRIGGER trg_pricing_rate_versions_updated_at
BEFORE UPDATE ON pricing_rate_versions
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_payment_methods_updated_at ON payment_methods;
CREATE TRIGGER trg_payment_methods_updated_at
BEFORE UPDATE ON payment_methods
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_topup_requests_updated_at ON topup_requests;
CREATE TRIGGER trg_topup_requests_updated_at
BEFORE UPDATE ON topup_requests
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_payment_verification_checks_updated_at ON payment_verification_checks;
CREATE TRIGGER trg_payment_verification_checks_updated_at
BEFORE UPDATE ON payment_verification_checks
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_campaigns_updated_at ON promo_campaigns;
CREATE TRIGGER trg_promo_campaigns_updated_at
BEFORE UPDATE ON promo_campaigns
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_discount_policy_versions_updated_at ON promo_discount_policy_versions;
CREATE TRIGGER trg_promo_discount_policy_versions_updated_at
BEFORE UPDATE ON promo_discount_policy_versions
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_submissions_updated_at ON promo_submissions;
CREATE TRIGGER trg_promo_submissions_updated_at
BEFORE UPDATE ON promo_submissions
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_discount_entitlements_updated_at ON discount_entitlements;
CREATE TRIGGER trg_discount_entitlements_updated_at
BEFORE UPDATE ON discount_entitlements
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_promo_rewards_updated_at ON promo_rewards;
CREATE TRIGGER trg_promo_rewards_updated_at
BEFORE UPDATE ON promo_rewards
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_social_platforms_updated_at ON social_platforms;
CREATE TRIGGER trg_social_platforms_updated_at
BEFORE UPDATE ON social_platforms
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_wallets_updated_at ON wallets;
CREATE TRIGGER trg_wallets_updated_at
BEFORE UPDATE ON wallets
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_voice_message_assets_updated_at ON voice_message_assets;
CREATE TRIGGER trg_voice_message_assets_updated_at
BEFORE UPDATE ON voice_message_assets
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

-- =========================================================
-- Wallet transaction trigger.

DROP TRIGGER IF EXISTS trg_apply_wallet_transaction ON wallet_transactions;
CREATE TRIGGER trg_apply_wallet_transaction
BEFORE INSERT ON wallet_transactions
FOR EACH ROW
EXECUTE FUNCTION apply_wallet_transaction();

-- =========================================================
-- Top-up verification sync trigger.

DROP TRIGGER IF EXISTS trg_sync_topup_current_verification_check ON payment_verification_checks;
CREATE TRIGGER trg_sync_topup_current_verification_check
AFTER INSERT ON payment_verification_checks
FOR EACH ROW
EXECUTE FUNCTION sync_topup_current_verification_check();

-- =========================================================
-- Indexes.

CREATE INDEX IF NOT EXISTS idx_accounts_status ON accounts (status);
CREATE INDEX IF NOT EXISTS idx_accounts_created_at ON accounts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_accounts_not_deleted ON accounts (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_login_events_account_time ON login_events (account_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_challenges_account_purpose ON auth_challenges (account_id, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_roles_role_key ON roles (role_key);
CREATE INDEX IF NOT EXISTS idx_permissions_permission_key ON permissions (permission_key);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions (permission_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_assigned_by ON role_permissions (assigned_by);
CREATE INDEX IF NOT EXISTS idx_account_roles_role_id ON account_roles (role_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_owner ON workspaces (owner_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_owner_activity ON sessions (owner_account_id, last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_workspace_activity ON sessions (workspace_id, last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_time ON chat_messages (session_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_index ON chat_messages (session_id, message_index);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_workspace_time ON uploaded_files (workspace_id, uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_session ON uploaded_files (session_id);
CREATE INDEX IF NOT EXISTS idx_session_files_file ON session_files (uploaded_file_id);
CREATE INDEX IF NOT EXISTS idx_file_artifacts_uploaded_file_kind ON file_artifacts (uploaded_file_id, artifact_kind);
CREATE INDEX IF NOT EXISTS idx_dataset_profiles_uploaded_file ON dataset_profiles (uploaded_file_id);
CREATE INDEX IF NOT EXISTS idx_dataset_sources_dataset ON dataset_sources (dataset_id);
CREATE INDEX IF NOT EXISTS idx_dataset_sources_uploaded_file ON dataset_sources (uploaded_file_id);
CREATE INDEX IF NOT EXISTS idx_dataset_sources_dataset_order ON dataset_sources (dataset_id, source_order);

-- ADDED: dataset lineage indexes.
CREATE INDEX IF NOT EXISTS idx_datasets_workspace_time ON datasets (workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_datasets_created_by ON datasets (created_by_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dataset_versions_dataset_version ON dataset_versions (dataset_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_dataset_versions_kind ON dataset_versions (version_kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dataset_version_inputs_version_order ON dataset_version_inputs (dataset_version_id, input_position);
CREATE INDEX IF NOT EXISTS idx_dataset_version_inputs_source_artifact ON dataset_version_inputs (source_artifact_id);
CREATE INDEX IF NOT EXISTS idx_dataset_version_inputs_source_dataset_version ON dataset_version_inputs (source_dataset_version_id);
CREATE INDEX IF NOT EXISTS idx_processing_jobs_workspace_status ON processing_jobs (workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visualizations_session_time ON visualizations (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visualizations_dataset_version ON visualizations (dataset_version_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_document_chunks_file_index ON document_chunks (uploaded_file_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding ON document_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_usage_events_account_time ON usage_events (account_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_events_session_time ON usage_events (session_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_event_meters_event ON usage_event_meters (usage_event_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rate_versions_lookup ON pricing_rate_versions (meter_type, ai_model_id, effective_from DESC);
CREATE INDEX IF NOT EXISTS idx_usage_charges_account_time ON usage_charges (account_id, billed_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_charges_event ON usage_charges (usage_event_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_account_time ON wallet_transactions (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet_time ON wallet_transactions (wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topup_requests_account_time ON topup_requests (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topup_requests_wallet_time ON topup_requests (wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_verification_checks_topup_time ON payment_verification_checks (topup_request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_campaigns_active ON promo_campaigns (active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_discount_policy_versions_campaign_time ON promo_discount_policy_versions (campaign_id, effective_from DESC);
CREATE INDEX IF NOT EXISTS idx_promo_submissions_account_time ON promo_submissions (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_submissions_status_time ON promo_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_submissions_campaign_time ON promo_submissions (campaign_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_discount_entitlements_account_valid_until ON discount_entitlements (account_id, valid_until DESC);
CREATE INDEX IF NOT EXISTS idx_promo_rewards_account_time ON promo_rewards (account_id, granted_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_actions_actor_time ON admin_actions (actor_account_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_actions_target_time ON admin_actions (target_account_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_platforms_active ON social_platforms (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_message_assets_session_time ON voice_message_assets (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_message_assets_message ON voice_message_assets (chat_message_id);

-- =========================================================
-- End schema.