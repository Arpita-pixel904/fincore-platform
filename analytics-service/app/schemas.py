from pydantic import BaseModel, Field
from typing import Literal, List


class FeeRequest(BaseModel):
    amount: str = Field(..., description="Exact decimal string, e.g., '25000.00'")
    transfer_rail: Literal["IMPS", "NEFT", "RTGS", "INTERNAL"] = "IMPS"


class FeeResponse(BaseModel):
    principal_amount: str
    transfer_rail: str
    platform_fee: str
    gst_amount: str
    total_fee: str
    net_debit_amount: str
    rounding_mode: str = "ROUND_HALF_EVEN"


class InterestRequest(BaseModel):
    principal: str = Field(..., description="Principal amount in INR")
    annual_rate_percent: str = Field(..., description="Annual interest rate, e.g., '7.25'")
    days: int = Field(..., gt=0, le=3650)
    compounding: Literal["SIMPLE", "DAILY", "MONTHLY"] = "DAILY"


class InterestResponse(BaseModel):
    principal: str
    annual_rate_percent: str
    days: int
    compounding: str
    interest_earned: str
    maturity_amount: str


class EmiRequest(BaseModel):
    principal: str = Field(..., description="Loan principal amount")
    annual_rate_percent: str = Field(..., description="Annual interest rate")
    tenure_months: int = Field(..., gt=0, le=360)


class AmortizationRow(BaseModel):
    month: int
    emi: str
    principal_component: str
    interest_component: str
    remaining_balance: str


class EmiResponse(BaseModel):
    principal: str
    annual_rate_percent: str
    tenure_months: int
    monthly_emi: str
    total_interest_payable: str
    total_payment: str
    schedule: List[AmortizationRow]