-- Periods and special closures, always read and written as a whole. One row at most.
CREATE TABLE calendar_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  settings jsonb NOT NULL
);

-- Only the days opened or closed by hand.
CREATE TABLE calendar_days (
  day date PRIMARY KEY,
  open boolean NOT NULL
);
