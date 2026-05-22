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