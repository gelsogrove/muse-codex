-- One group, at one visit, with one guide. A booking is never deleted: it can be cancelled.
CREATE TABLE bookings (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Chosen by the client: the same request sent again finds its booking.
  request_id uuid NOT NULL UNIQUE,
  day date NOT NULL,
  start_time text NOT NULL,
  language text NOT NULL CHECK (language IN ('it', 'en', 'es', 'fr', 'de')),
  guide_id integer NOT NULL REFERENCES guides,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text NOT NULL,
  -- Every tariff with its participants and the unit prices of the moment of the booking.
  lines jsonb NOT NULL,
  -- Euro cents.
  total integer NOT NULL CHECK (total >= 0),
  status text NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
  payment_status text NOT NULL CHECK (payment_status = 'paid')
);

-- A guide leads one group at a time.
CREATE UNIQUE INDEX bookings_one_group_per_guide ON bookings (day, start_time, guide_id) WHERE status = 'confirmed';
