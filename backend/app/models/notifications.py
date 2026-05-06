from sqlalchemy import String, Boolean, ForeignKey, DateTime, Text, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime
import enum
from app.core.database import Base


class NotificationType(str, enum.Enum):
    ASSET_WARRANTY_EXPIRY = "asset_warranty_expiry"       # انتهاء الضمان
    ASSET_FULLY_DEPRECIATED = "asset_fully_depreciated"   # استهلاك كامل
    ASSET_DEPRECIATION_DUE = "asset_depreciation_due"     # استهلاك متأخر
    ASSET_HIGH_DEPRECIATION = "asset_high_depreciation"   # استهلاك 90%+
    GENERAL = "general"


class NotificationSeverity(str, enum.Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    tenant_id: Mapped[str] = mapped_column(String, ForeignKey("tenants.id"), index=True)
    user_id: Mapped[str | None] = mapped_column(String, nullable=True)  # None = لكل المستخدمين
    type: Mapped[NotificationType] = mapped_column(SAEnum(NotificationType))
    severity: Mapped[NotificationSeverity] = mapped_column(SAEnum(NotificationSeverity), default=NotificationSeverity.INFO)
    title_ar: Mapped[str] = mapped_column(String(300))
    title_en: Mapped[str] = mapped_column(String(300))
    message_ar: Mapped[str] = mapped_column(Text)
    message_en: Mapped[str] = mapped_column(Text)
    reference_id: Mapped[str | None] = mapped_column(String, nullable=True)   # asset_id مثلاً
    reference_type: Mapped[str | None] = mapped_column(String(50), nullable=True)  # "asset"
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AssetAlertSetting(Base):
    """إعدادات تنبيهات الأصول لكل شركة"""
    __tablename__ = "asset_alert_settings"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    tenant_id: Mapped[str] = mapped_column(String, ForeignKey("tenants.id"), unique=True)

    # تنبيه انتهاء الضمان
    warranty_alert_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    warranty_alert_days: Mapped[int] = mapped_column(default=30)  # قبل كم يوم

    # تنبيه الاستهلاك الكامل
    full_depreciation_alert: Mapped[bool] = mapped_column(Boolean, default=True)

    # تنبيه الاستهلاك المتأخر
    depreciation_due_alert: Mapped[bool] = mapped_column(Boolean, default=True)
    depreciation_due_days: Mapped[int] = mapped_column(default=35)  # بعد كم يوم من آخر استهلاك

    # تنبيه الاستهلاك العالي
    high_depreciation_alert: Mapped[bool] = mapped_column(Boolean, default=True)
    high_depreciation_threshold: Mapped[int] = mapped_column(default=90)  # نسبة %

    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
