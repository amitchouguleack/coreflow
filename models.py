from datetime import datetime, timezone
from database import Base
from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column


class LogAudit(Base):
    __tablename__ = "log_audits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    filename: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_redactions: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    email_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    phone_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    credit_card_count: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    ssn_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ip_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    secret_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    status: Mapped[str] = mapped_column(String(50), default="SUCCESS", nullable=False)
