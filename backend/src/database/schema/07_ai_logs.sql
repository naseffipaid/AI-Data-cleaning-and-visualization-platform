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

CREATE TABLE IF NOT EXISTS ai_user_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_id UUID NOT NULL REFERENCES ai_operation_logs(id) ON DELETE CASCADE,
  decided_by_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  decision_status TEXT NOT NULL,
  decision_notes TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);