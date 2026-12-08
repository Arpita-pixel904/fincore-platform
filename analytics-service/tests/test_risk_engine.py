from app.risk_engine import evaluate_transaction_risk, generate_synthetic_risk_report


def test_normal_transaction_low_risk():
    res = evaluate_transaction_risk({
        "transaction_id": "TX-101",
        "account_id": "acc_982104",
        "amount": 2200.0,
        "hour_of_day": 14,
        "is_new_beneficiary": False,
        "recent_tx_count_10m": 1,
        "historical_amounts": [1800.0, 2100.0, 2400.0, 2000.0, 2300.0],
    })
    assert res["risk_tier"] == "LOW"
    assert res["decision"] == "ALLOW"


def test_velocity_and_outlier_triggers_compliance_hold():
    res = evaluate_transaction_risk({
        "transaction_id": "TX-999",
        "account_id": "acc_982104",
        "amount": 75000.0,
        "hour_of_day": 2,
        "is_new_beneficiary": True,
        "recent_tx_count_10m": 6,
        "historical_amounts": [1800.0, 2100.0, 2400.0, 2000.0, 2300.0],
    })
    assert res["risk_tier"] in ("HIGH", "CRITICAL")
    assert res["decision"] == "HOLD_FOR_COMPLIANCE"
    assert res["risk_score"] >= 80


def test_synthetic_batch_report_detects_anomalies():
    report = generate_synthetic_risk_report(sample_size=100)
    assert report["total_simulated_transactions"] == 100
    assert report["flagged_anomalies_count"] >= 5