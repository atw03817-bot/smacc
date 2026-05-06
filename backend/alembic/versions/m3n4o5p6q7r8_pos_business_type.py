"""pos_business_type

Revision ID: m3n4o5p6q7r8
Revises: l2m3n4o5p6q7
Create Date: 2026-05-02

إضافة business_type للـ Terminal لربط كل جهاز بنشاط محدد
"""
from alembic import op
import sqlalchemy as sa

revision = 'm3n4o5p6q7r8'
down_revision = 'l2m3n4o5p6q7'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # business_type على الجهاز — يحدد سلوك الكاشير
    op.add_column('pos_terminals', sa.Column(
        'business_type', sa.String(50), nullable=True, server_default='general'
    ))
    # allow_purchase — هل يسمح بالشراء من نقطة البيع (جوالات / قطع غيار)
    op.add_column('pos_terminals', sa.Column(
        'allow_purchase', sa.Boolean(), nullable=False, server_default='false'
    ))


def downgrade() -> None:
    op.drop_column('pos_terminals', 'allow_purchase')
    op.drop_column('pos_terminals', 'business_type')
