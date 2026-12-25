-- A guide is read and written as a whole, and is never deleted.
CREATE TABLE guides (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  -- Empty when missing.
  phone text NOT NULL,
  email text NOT NULL,
  languages text[] NOT NULL CHECK (cardinality(languages) > 0 AND languages <@ ARRAY['it', 'en', 'es', 'fr', 'de']),
  active boolean NOT NULL DEFAULT true,
  availability jsonb NOT NULL DEFAULT '[]',
  absences jsonb NOT NULL DEFAULT '[]'
);
