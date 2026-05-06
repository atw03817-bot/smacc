import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr
from typing import Optional

from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    company_name: str
    email: EmailStr
    password: str
    full_name: str
    business_type: str = "general"
    plan: str = "trial"
    vat_number: Optional[str] = None
    cr_number: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/register")
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    # التحقق من عدم تكرار البريد الإلكتروني
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "البريد الإلكتروني مستخدم بالفعل")

    # حساب تاريخ انتهاء الخطة
    plan_expires = None
    if data.plan == "trial":
        plan_expires = datetime.utcnow() + timedelta(days=14)

    # إنشاء الشركة
    tenant = Tenant(
        id=str(uuid.uuid4()),
        name=data.company_name,
        business_type=data.business_type,
        plan=data.plan,
        plan_expires_at=plan_expires,
        vat_number=data.vat_number or None,
        cr_number=data.cr_number or None,
    )
    db.add(tenant)

    # إنشاء المستخدم الأول (admin)
    user = User(
        id=str(uuid.uuid4()),
        tenant_id=tenant.id,
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role="admin",
    )
    db.add(user)
    await db.commit()
    return {"message": "تم تسجيل الشركة بنجاح", "tenant_id": tenant.id}


@router.post("/login")
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="بيانات الدخول غير صحيحة")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="الحساب موقوف")

    token = create_access_token({
        "sub": user.id,
        "tenant_id": user.tenant_id,
        "role": user.role,
    })
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "tenant_id": user.tenant_id,
        }
    }


class SuperAdminLoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/super-admin/login")
async def super_admin_login(data: SuperAdminLoginRequest, db: AsyncSession = Depends(get_db)):
    """تسجيل دخول المدير العام — يتحقق من role == super_admin"""
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="بيانات الدخول غير صحيحة")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="الحساب موقوف")

    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية الوصول للوحة المدير العام")

    token = create_access_token({
        "sub": user.id,
        "tenant_id": user.tenant_id,
        "role": user.role,
    })
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "tenant_id": user.tenant_id,
        }
    }


class CreateSuperAdminRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    secret_key: str  # مفتاح سري لحماية الـ endpoint


@router.post("/super-admin/create")
async def create_super_admin(data: CreateSuperAdminRequest, db: AsyncSession = Depends(get_db)):
    """إنشاء حساب مدير عام — يستخدم مرة واحدة فقط عند الإعداد الأولي"""
    from app.core.config import settings
    if data.secret_key != settings.SUPER_ADMIN_SECRET:
        raise HTTPException(status_code=403, detail="مفتاح سري غير صحيح")

    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "البريد الإلكتروني مستخدم بالفعل")

    # إنشاء tenant وهمي للمدير العام
    admin_tenant = Tenant(
        id=str(uuid.uuid4()),
        name="Super Admin",
        name_en="Super Admin",
        business_type="general",
        plan="enterprise",
    )
    db.add(admin_tenant)

    user = User(
        id=str(uuid.uuid4()),
        tenant_id=admin_tenant.id,
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role="super_admin",
    )
    db.add(user)
    await db.commit()
    return {"message": "تم إنشاء حساب المدير العام بنجاح"}
