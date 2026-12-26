-- When the booking was paid: with the simulated payment, the moment it is saved.
-- Unknown for the bookings already made: no date is invented for them.
ALTER TABLE bookings ADD COLUMN paid_at timestamptz;
-- A statement of its own: given with the column, the default would fill the rows already there.
ALTER TABLE bookings ALTER COLUMN paid_at SET DEFAULT now();
