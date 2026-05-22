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
    (source_artifact_id IS NOT NULL)::int + (source_dataset_version_id IS NOT NULL)::int = 1
  ),
  UNIQUE (dataset_version_id, input_position)
);