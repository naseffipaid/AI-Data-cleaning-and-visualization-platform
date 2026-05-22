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