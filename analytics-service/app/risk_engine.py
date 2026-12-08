import numpy as np
import pandas as pd
from typing import Dict, List


def evaluate_transaction_risk(event: Dict) -> Dict:
    amount = float(event["amount"])
    history = np.array(event.get("historical_amounts") or [1500.0, 2000.0, 2500.0], dtype=float)
    velocity_10m = int(event.get("recent_tx_count_10m", 0))
    hour = int(event.get("hour_of_day", 12))
    is_new_ben = bool(event.get("is_new_beneficiary", False))

    mean_amt = float(np.mean(history))
    std_amt = float(np.std(history)) if float(np.std(history)) > 0 else 1.0
    z_score = round((amount - mean_amt) / std_amt, 2)

    score = 0
    rules: List[str] = []

    # 1. Statistical Z-Score Outlier Detection
    if z_score >= 4.0:
        score += 45
        rules.append(f"EXTREME_AMOUNT_OUTLIER (Z-score={z_score})")
    elif z_score >= 2.5:
        score += 25
        rules.append(f"MODERATE_AMOUNT_OUTLIER (Z-score={z_score})")

    # 2. High-Frequency Velocity Spike
    if velocity_10m >= 5:
        score += 35
        rules.append(f"VELOCITY_BURST ({velocity_10m} tx in 10m)")
    elif velocity_10m >= 3:
        score += 18
        rules.append(f"ELEVATED_VELOCITY ({velocity_10m} tx in 10m)")

    # 3. New Beneficiary High-Value Transfer
    if is_new_ben and amount >= 20000:
        score += 25
        rules.append("HIGH_VALUE_NEW_BENEFICIARY")
    elif is_new_ben:
        score += 10
        rules.append("NEW_BENEFICIARY_TRANSFER")

    # 4. Odd-Hours Activity Window (1 AM - 4 AM)
    if 1 <= hour <= 4 and amount >= 10000:
        score += 15
        rules.append(f"ODD_HOUR_HIGH_VALUE (Hour={hour}:00)")

    score = min(score, 100)

    if score >= 80:
        tier = "CRITICAL"
        decision = "HOLD_FOR_COMPLIANCE"
    elif score >= 65:
        tier = "HIGH"
        decision = "HOLD_FOR_COMPLIANCE"
    elif score >= 35:
        tier = "MEDIUM"
        decision = "STEP_UP_MFA"
    else:
        tier = "LOW"
        decision = "ALLOW"

    return {
        "transaction_id": event["transaction_id"],
        "account_id": event["account_id"],
        "risk_score": score,
        "risk_tier": tier,
        "decision": decision,
        "z_score": z_score,
        "triggered_rules": rules if rules else ["BASELINE_NORMAL"],
    }


def generate_synthetic_risk_report(sample_size: int = 200) -> Dict:
    rng = np.random.default_rng(seed=42)

    # 92% normal baseline transactions + 8% injected synthetic fraud/velocity spikes
    normal_count = int(sample_size * 0.92)
    anomaly_count = sample_size - normal_count

    normal_amounts = rng.normal(loc=2400.0, scale=650.0, size=normal_count).clip(200.0, 6000.0)
    anomaly_amounts = rng.uniform(low=28000.0, high=95000.0, size=anomaly_count)
    all_amounts = np.concatenate([normal_amounts, anomaly_amounts])

    df = pd.DataFrame({
        "transaction_id": [f"TX-SYN-{1000 + i}" for i in range(sample_size)],
        "account_id": ["acc_982104"] * sample_size,
        "amount": np.round(all_amounts, 2),
        "hour_of_day": np.concatenate([
            rng.integers(9, 22, size=normal_count),
            rng.integers(1, 4, size=anomaly_count),
        ]),
        "is_new_beneficiary": np.concatenate([
            np.zeros(normal_count, dtype=bool),
            np.ones(anomaly_count, dtype=bool),
        ]),
        "recent_tx_count_10m": np.concatenate([
            rng.integers(0, 2, size=normal_count),
            rng.integers(4, 8, size=anomaly_count),
        ]),
    })

    baseline_history = normal_amounts[:30].tolist()
    results = []
    for row in df.to_dict(orient="records"):
        row["historical_amounts"] = baseline_history
        results.append(evaluate_transaction_risk(row))

    flagged = [r for r in results if r["risk_tier"] in ("HIGH", "CRITICAL")]
    flagged.sort(key=lambda x: x["risk_score"], reverse=True)

    return {
        "total_simulated_transactions": sample_size,
        "flagged_anomalies_count": len(flagged),
        "anomaly_rate_percent": round((len(flagged) / sample_size) * 100, 2),
        "mean_amount": round(float(df["amount"].mean()), 2),
        "std_dev_amount": round(float(df["amount"].std()), 2),
        "top_flagged_samples": flagged[:5],
    }