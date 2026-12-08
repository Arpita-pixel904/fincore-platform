-- 1. Enforce positive amounts and non-negative balances
ALTER TABLE "Account"
  ADD CONSTRAINT chk_account_available_non_negative CHECK ("availableBalance" >= 0),
  ADD CONSTRAINT chk_account_held_non_negative CHECK ("heldBalance" >= 0);

ALTER TABLE "LedgerEntry"
  ADD CONSTRAINT chk_ledger_entry_positive_amount CHECK ("amount" > 0);

ALTER TABLE "Hold"
  ADD CONSTRAINT chk_hold_positive_amount CHECK ("amount" > 0);

-- 2. Trigger function to block UPDATE and DELETE on immutable tables
CREATE OR REPLACE FUNCTION prevent_immutable_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only and immutable. % operations are forbidden.', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

-- 3. Attach immutability triggers to LedgerEntry and AuditLog
DROP TRIGGER IF EXISTS trg_immutable_ledger_entry ON "LedgerEntry";
CREATE TRIGGER trg_immutable_ledger_entry
BEFORE UPDATE OR DELETE ON "LedgerEntry"
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_modification();

DROP TRIGGER IF EXISTS trg_immutable_audit_log ON "AuditLog";
CREATE TRIGGER trg_immutable_audit_log
BEFORE UPDATE OR DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION prevent_immutable_modification();