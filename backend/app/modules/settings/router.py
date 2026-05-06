import base64
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.tenant import get_tenant_id
from app.models.tenant import Tenant

router = APIRouter(prefix="/settings", tags=["settings"])


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    name_en: Optional[str] = None
    vat_number: Optional[str] = None
    cr_number: Optional[str] = None
    address_street: Optional[str] = None
    address_building: Optional[str] = None
    address_city: Optional[str] = None
    address_district: Optional[str] = None
    address_postal: Optional[str] = None
    address_country: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    currency: Optional[str] = None
    fiscal_year_start: Optional[int] = None
    business_type: Optional[str] = None


@router.get("/company")
async def get_company(tenant_id=Depends(get_tenant_id), db: AsyncSession = Depends(get_db)):
    r = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = r.scalar_one_or_none()
    if not tenant:
        raise HTTPException(404, "Company not found")
    return tenant


@router.put("/company")
async def update_company(data: CompanyUpdate, tenant_id=Depends(get_tenant_id), db: AsyncSession = Depends(get_db)):
    r = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = r.scalar_one_or_none()
    if not tenant:
        raise HTTPException(404, "Company not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(tenant, k, v)
    tenant.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(tenant)
    return tenant


@router.post("/company/logo")
async def upload_logo(
    file: UploadFile = File(...),
    tenant_id=Depends(get_tenant_id),
    db: AsyncSession = Depends(get_db),
):
    # التحقق من نوع الملف
    if file.content_type not in ("image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"):
        raise HTTPException(400, "Only PNG, JPG, SVG, WEBP allowed")

    # التحقق من الحجم (max 2MB)
    content = await file.read()
    if len(content) > 2 * 1024 * 1024:
        raise HTTPException(400, "Logo must be less than 2MB")

    # حفظ كـ base64
    logo_b64 = f"data:{file.content_type};base64,{base64.b64encode(content).decode()}"

    r = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = r.scalar_one_or_none()
    if not tenant:
        raise HTTPException(404, "Company not found")

    tenant.logo_data = logo_b64
    tenant.updated_at = datetime.utcnow()
    await db.commit()

    return {"logo_data": logo_b64, "message": "Logo uploaded successfully"}


@router.delete("/company/logo")
async def delete_logo(tenant_id=Depends(get_tenant_id), db: AsyncSession = Depends(get_db)):
    r = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = r.scalar_one_or_none()
    if tenant:
        tenant.logo_data = None
        tenant.updated_at = datetime.utcnow()
        await db.commit()
    return {"message": "Logo removed"}
