CREATE TABLE users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'operator'))
);

-- Only the hash of the session token is stored.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

-- Also holds usernames that do not exist, so it has no link to users.
CREATE TABLE login_attempts (
  username text PRIMARY KEY,
  attempts integer NOT NULL,
  first_at timestamptz NOT NULL
);
