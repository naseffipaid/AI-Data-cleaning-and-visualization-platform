from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "data-cleaning-processor"
    api_v1_prefix: str = "/api/v1"
    shared_upload_root: str
    max_profile_rows: int = 5000
    max_text_chars: int = 20000
    max_document_pages: int = 3

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()