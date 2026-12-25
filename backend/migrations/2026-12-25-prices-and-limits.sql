-- Prices and limits, always read and written as a whole. One row at most.
CREATE TABLE prices_and_limits (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  configuration jsonb NOT NULL
);
