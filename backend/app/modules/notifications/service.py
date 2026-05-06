import uuid
from datetime import datetime, timedelta
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.notifications import Notification, AssetAlertSetting, NotificationType, NotificationSeverity
from app.models.assets import Asset, AssetStatus


# ─── Notifications ───────────────────────────────────────────────────
async def get_notifications(db: AsyncSession, tenant_id: str, unread_only: bool = False):
    q = select(Notification).where(Notification.tenant_id == tenant_id)
    if unread_only:
        q = q.where(Notification.is_read == False)
    q = q.order_by(Notification.created_at.desc()).limit(50)
    r = await db.execute(q)
    return r.scalars().all()


async def mark_read(db: AsyncSession, tenant_id: str, notification_id: str):
    n = await db.get(Notification, notification_id)
    if n and n.tenant_id == tenant_id:
        n.is_read = True
        await db.commit()


async def mark_all_read(db: AsyncSession, tenant_id: str):
    r = await db.execute(
        select(Notification).where(Notification.tenant_id == tenant_id, Notification.is_read == False)
    )
    for n in r.scalars().all():
        n.is_read = True
    await db.commit()


async def get_unread_count(db: AsyncSession, tenant_id: str) -> int:
    r = await db.execute(
        select(Notification).where(Notification.tenant_id == tenant_id, Notification.is_read == False)
    )
    return len(r.scalars().all())


# ─── Alert Settings ──────────────────────────────────────────────────
async def get_alert_settings(db: AsyncSession, tenant_id: str) -> AssetAlertSetting:
    r = await db.execute(select(AssetAlertSetting).where(AssetAlertSetting.tenant_id == tenant_id))
    settings = r.scalar_one_or_none()
    if not settings:
        # إنشاء إعدادات افتراضية
        settings = AssetAlertSetting(id=str(uuid.uuid4()), tenant_id=tenant_id)
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings


async def update_alert_settings(db: AsyncSession, tenant_id: str, data: dict) -> AssetAlertSetting:
    settings = await get_alert_settings(db, tenant_id)
    for k, v in data.items():
        if hasattr(settings, k):
            setattr(settings, k, v)
    settings.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(settings)
    return settings


# ─── Check & Generate Alerts ─────────────────────────────────────────
async def run_asset_alerts(db: AsyncSession, tenant_id: str):
    """فحص الأصول وإنشاء التنبيهات المطلوبة"""
    settings = await get_alert_settings(db, tenant_id)
    now = datetime.utcnow()
    created = 0

    # جلب الأصول النشطة
    assets_r = await db.execute(
        select(Asset).where(Asset.tenant_id == tenant_id, Asset.status == AssetStatus.ACTIVE)
    )
    assets = assets_r.scalars().all()

    for asset in assets:
        # 1. تنبيه انتهاء الضمان
        if settings.warranty_alert_enabled and asset.warranty_expiry:
            days_left = (asset.warranty_expiry - now).days
            if 0 <= days_left <= settings.warranty_alert_days:
                if not await _alert_exists(db, tenant_id, asset.id, NotificationType.ASSET_WARRANTY_EXPIRY):
                    db.add(Notification(
                        id=str(uuid.uuid4()), tenant_id=tenant_id,
                        type=NotificationType.ASSET_WARRANTY_EXPIRY,
                        severity=NotificationSeverity.WARNING if days_left > 7 else NotificationSeverity.CRITICAL,
                        title_ar=f"انتهاء ضمان أصل: {asset.name_ar}",
                        title_en=f"Warranty Expiring: {asset.name_en or asset.name_ar}",
                        message_ar=f"ضمان الأصل '{asset.name_ar}' (رقم: {asset.asset_number}) سينتهي خلال {days_left} يوم.",
                        message_en=f"Warranty for asset '{asset.name_en or asset.name_ar}' (#{asset.asset_number}) expires in {days_left} days.",
                        reference_id=asset.id, reference_type="asset",
                    ))
                    created += 1

        # 2. تنبيه الاستهلاك الكامل
        if settings.full_depreciation_alert and asset.book_value <= asset.salvage_value and asset.accumulated_depreciation > 0:
            if not await _alert_exists(db, tenant_id, asset.id, NotificationType.ASSET_FULLY_DEPRECIATED):
                db.add(Notification(
                    id=str(uuid.uuid4()), tenant_id=tenant_id,
                    type=NotificationType.ASSET_FULLY_DEPRECIATED,
                    severity=NotificationSeverity.INFO,
                    title_ar=f"أصل مستهلك بالكامل: {asset.name_ar}",
                    title_en=f"Fully Depreciated: {asset.name_en or asset.name_ar}",
                    message_ar=f"الأصل '{asset.name_ar}' (رقم: {asset.asset_number}) تم استهلاكه بالكامل. القيمة الدفترية: {asset.book_value} ر.س",
                    message_en=f"Asset '{asset.name_en or asset.name_ar}' (#{asset.asset_number}) is fully depreciated. Book value: {asset.book_value} SAR",
                    reference_id=asset.id, reference_type="asset",
                ))
                created += 1

        # 3. تنبيه الاستهلاك المتأخر
        if settings.depreciation_due_alert and asset.last_depreciation_date:
            days_since = (now - asset.last_depreciation_date).days
            if days_since > settings.depreciation_due_days:
                if not await _alert_exists(db, tenant_id, asset.id, NotificationType.ASSET_DEPRECIATION_DUE):
                    db.add(Notification(
                        id=str(uuid.uuid4()), tenant_id=tenant_id,
                        type=NotificationType.ASSET_DEPRECIATION_DUE,
                        severity=NotificationSeverity.WARNING,
                        title_ar=f"استهلاك متأخر: {asset.name_ar}",
                        title_en=f"Depreciation Overdue: {asset.name_en or asset.name_ar}",
                        message_ar=f"لم يتم احتساب استهلاك الأصل '{asset.name_ar}' منذ {days_since} يوم.",
                        message_en=f"Asset '{asset.name_en or asset.name_ar}' has not been depreciated for {days_since} days.",
                        reference_id=asset.id, reference_type="asset",
                    ))
                    created += 1

        # 4. تنبيه الاستهلاك العالي
        if settings.high_depreciation_alert and asset.purchase_cost > 0:
            dep_pct = float(asset.accumulated_depreciation / asset.purchase_cost * 100)
            if dep_pct >= settings.high_depreciation_threshold:
                if not await _alert_exists(db, tenant_id, asset.id, NotificationType.ASSET_HIGH_DEPRECIATION):
                    db.add(Notification(
                        id=str(uuid.uuid4()), tenant_id=tenant_id,
                        type=NotificationType.ASSET_HIGH_DEPRECIATION,
                        severity=NotificationSeverity.WARNING,
                        title_ar=f"استهلاك مرتفع: {asset.name_ar}",
                        title_en=f"High Depreciation: {asset.name_en or asset.name_ar}",
                        message_ar=f"الأصل '{asset.name_ar}' استُهلك {dep_pct:.0f}% من قيمته الأصلية.",
                        message_en=f"Asset '{asset.name_en or asset.name_ar}' is {dep_pct:.0f}% depreciated.",
                        reference_id=asset.id, reference_type="asset",
                    ))
                    created += 1

    await db.commit()
    return {"checked": len(assets), "alerts_created": created}


async def _alert_exists(db: AsyncSession, tenant_id: str, asset_id: str, alert_type: NotificationType) -> bool:
    """تحقق إذا التنبيه موجود مسبقاً وغير مقروء"""
    r = await db.execute(
        select(Notification).where(
            and_(
                Notification.tenant_id == tenant_id,
                Notification.reference_id == asset_id,
                Notification.type == alert_type,
                Notification.is_read == False,
            )
        )
    )
    return r.scalar_one_or_none() is not None
