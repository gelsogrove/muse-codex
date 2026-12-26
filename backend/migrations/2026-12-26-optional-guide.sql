-- The guide is optional: without one there is no language of the visit either.
ALTER TABLE bookings
  ALTER COLUMN guide_id DROP NOT NULL,
  ALTER COLUMN language DROP NOT NULL,
  ADD CONSTRAINT bookings_guide_with_language CHECK ((guide_id IS NULL) = (language IS NULL));
