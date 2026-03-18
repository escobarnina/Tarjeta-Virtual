from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class UserCreate(BaseModel):
    full_name: str
    email: str = Field(min_length=5, max_length=120, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=6, max_length=255)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    created_at: Optional[datetime] = None


class WalletCreate(BaseModel):
    user_id: int
    account_number: str
    balance: Decimal = Decimal("0.00")
    currency: str = "BS"


class WalletOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    account_number: str
    balance: Decimal
    currency: str


class TransactionCreate(BaseModel):
    sender_wallet_id: int
    receiver_wallet_id: int
    amount: Decimal = Field(gt=0)
    exchange_rate: Decimal = Decimal("1.00")
    fee: Decimal = Decimal("0.00")
    status: str = "COMPLETADO"
    reference_number: Optional[str] = None


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_wallet_id: int
    receiver_wallet_id: int
    amount: Decimal
    exchange_rate: Decimal
    fee: Decimal
    status: str
    reference_number: Optional[str] = None
    created_at: Optional[datetime] = None


class TransferCreate(BaseModel):
    sender_wallet_id: int
    receiver_wallet_id: int
    amount: Decimal = Field(gt=0)
    currency: str = "BS"
    fee: Decimal = Decimal("0.00")
    reference_number: Optional[str] = None


class ReceiptOut(BaseModel):
    transaction_id: int
    reference_number: str
    status: str
    created_at: Optional[datetime] = None

    sender_wallet_id: int
    sender_account_number: str

    receiver_wallet_id: int
    receiver_account_number: str

    amount: Decimal
    fee: Decimal
    total_debited: Decimal
    currency: str
