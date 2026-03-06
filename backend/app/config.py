from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # Server Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    log_level: str = "info"
    
    # CORS Configuration
    cors_origins: str = "http://localhost:3000,http://localhost:5173,http://localhost:8000"
    
    # Database Configuration
    database_url: Optional[str] = None
    
    # Redis Configuration
    redis_url: str = "redis://localhost:6379"
    
    # Data Aggregator Configuration
    aggregator_interval: int = 60  # Seconds
    
    # Bybit API Configuration
    bybit_api_base_url: str = "https://api.bybit.com"
    bybit_api_timeout: int = 30
    
    # Analysis Configuration
    analysis_window_size: int = 30
    bollinger_period: int = 20
    bollinger_std_dev: int = 2
    atr_period: int = 14
    atr_threshold: float = 2.0
    
    # Cache Configuration
    cache_ttl: int = 300  # Seconds
    
    # WebSocket Configuration
    ws_broadcast_interval: int = 30  # Seconds
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False
        extra = "allow"


# Global settings instance
settings = Settings()
