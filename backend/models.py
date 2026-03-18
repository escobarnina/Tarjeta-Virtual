from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, text
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(120), unique=True, nullable=False)
    password = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))


class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    account_number = Column(String(20), unique=True, nullable=False)
    balance = Column(Numeric(12, 2), default=0.00)
    currency = Column(String(10), default="BS")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    sender_wallet_id = Column(Integer, ForeignKey("wallets.id"))
    receiver_wallet_id = Column(Integer, ForeignKey("wallets.id"))
    amount = Column(Numeric(12, 2), nullable=False)
    exchange_rate = Column(Numeric(12, 2), default=1.00)
    fee = Column(Numeric(12, 2), default=0.00)
    status = Column(String(20), default="COMPLETADO")
    reference_number = Column(String(50))
    created_at = Column(DateTime, server_default=text("CURRENT_TIMESTAMP"))
