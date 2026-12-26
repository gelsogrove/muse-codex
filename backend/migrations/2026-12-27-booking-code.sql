-- The code of the QR code: random, different for every booking, cancelled ones included.
ALTER TABLE bookings ADD COLUMN code text;

-- The bookings already made: 12 symbols from the random bytes of a UUID, in three groups of four.
UPDATE bookings SET code = made.code
FROM (
  SELECT id, string_agg(
    substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(random, place) % 32 + 1, 1)
      || CASE WHEN place IN (3, 8) THEN '-' ELSE '' END, '' ORDER BY place) AS code
  FROM (SELECT id, uuid_send(gen_random_uuid()) AS random FROM bookings) AS seeds
  -- Byte 6 of a UUID v4 is not all random.
  CROSS JOIN unnest(ARRAY[0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]) AS place
  GROUP BY id
) AS made
WHERE made.id = bookings.id;

ALTER TABLE bookings ALTER COLUMN code SET NOT NULL, ADD CONSTRAINT bookings_code_key UNIQUE (code);
