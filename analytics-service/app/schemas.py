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

class TransactionEvent(BaseModel):
    transaction_id: str
    account_id: str
    amount: float = Field(..., gt=0)
    hour_of_day: int = Field(..., ge=0, le=23)
    is_new_beneficiary: bool = False
    recent_tx_count_10m: int = Field(default=0, ge=0)
    historical_amounts: List[float] = Field(
        default_factory=lambda: [1200.0, 2500.0, 1800.0, 3200.0, 1500.0, 2900.0, 2100.0]
    )


class RiskScoreResponse(BaseModel):
    transaction_id: str
    account_id: str
    risk_score: int
    risk_tier: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    decision: Literal["ALLOW", "STEP_UP_MFA", "HOLD_FOR_COMPLIANCE"]
    z_score: float
    triggered_rules: List[str]


class SyntheticBatchReport(BaseModel):
    total_simulated_transactions: int
    flagged_anomalies_count: int
    anomaly_rate_percent: float
    mean_amount: float
    std_dev_amount: float
    top_flagged_samples: List[RiskScoreResponse]