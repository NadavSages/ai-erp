-- AI-ERP: invoice production queue (Postgres).
-- Why Postgres and not Airtable: the worker polls every 10 seconds — free on Postgres,
-- but would burn the Airtable monthly API quota in hours.

-- 1) The queue: one row per invoice request. The app (WF13) inserts, the worker (WF14) consumes.
CREATE TABLE IF NOT EXISTS invoice_queue (
  id              BIGSERIAL PRIMARY KEY,
  airtable_id     TEXT        NOT NULL UNIQUE,          -- the draft invoice record in Airtable
  payload         JSONB       NOT NULL,                 -- CustomerId, Items, IssueDate, DocType, OrderId...
  status          TEXT        NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  attempts        INT         NOT NULL DEFAULT 0,
  invoice_number  INT,                                  -- assigned once; a retry never takes a new number
  error           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at      TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS invoice_queue_pending ON invoice_queue (id) WHERE status IN ('pending', 'processing');

-- 2) The counter: single row. Sequential numbers + "no going back in time" are enforced
--    by ONE atomic UPDATE, so two invoices can never get the same number.
CREATE TABLE IF NOT EXISTS invoice_counter (
  id               INT  PRIMARY KEY CHECK (id = 1),
  last_number      INT  NOT NULL,
  last_issue_date  DATE NOT NULL
);
-- Seed: INV-00001..00003 were issued before the queue existed (06/12/2026).
INSERT INTO invoice_counter (id, last_number, last_issue_date) VALUES (1, 3, DATE '2026-12-06')
ON CONFLICT (id) DO NOTHING;

SELECT (SELECT count(*) FROM invoice_queue) AS queued, last_number, last_issue_date FROM invoice_counter;
