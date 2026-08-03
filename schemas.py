from datetime import datetime
from typing import Dict, List
from pydantic import BaseModel, ConfigDict


class AuditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    filename: str
    file_size: int
    total_redactions: int
    email_count: int
    phone_count: int
    credit_card_count: int
    ssn_count: int
    ip_count: int
    secret_count: int
    created_at: datetime
    status: str


class SystemStatsResponse(BaseModel):
    total_files: int
    total_redactions: int
    category_breakdown: Dict[str, int]
    recent_audits: List[AuditResponse]


class TextMaskRequest(BaseModel):
    text: str
