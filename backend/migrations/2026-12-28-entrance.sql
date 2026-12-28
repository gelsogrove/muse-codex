-- When the group got in; empty until it does.
ALTER TABLE bookings ADD COLUMN entered_at timestamptz;
