"""add users and map ownership

Revision ID: 002
Revises: 001
Create Date: 2026-07-17 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "002"
down_revision: str | Sequence[str] | None = "001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "user",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("hashed_password", sa.String(length=1024), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("is_superuser", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_user_email"), "user", ["email"], unique=True)

    op.execute(sa.text("DELETE FROM maps"))

    op.add_column("maps", sa.Column("user_id", sa.Uuid(), nullable=False))
    op.create_index(op.f("ix_maps_user_id"), "maps", ["user_id"], unique=False)
    op.create_foreign_key(
        "fk_maps_user_id_user",
        "maps",
        "user",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    op.drop_constraint("fk_maps_user_id_user", "maps", type_="foreignkey")
    op.drop_index(op.f("ix_maps_user_id"), table_name="maps")
    op.drop_column("maps", "user_id")
    op.drop_index(op.f("ix_user_email"), table_name="user")
    op.drop_table("user")
