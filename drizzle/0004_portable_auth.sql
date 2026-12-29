CREATE TABLE app_auth_users (
 id text PRIMARY KEY NOT NULL,
 username text NOT NULL UNIQUE,
 name text NOT NULL,
 password_hash text NOT NULL,
 role text NOT NULL CHECK(role IN ('teacher','student')),
 created integer NOT NULL
);
CREATE TABLE app_auth_sessions (
 token_hash text PRIMARY KEY NOT NULL,
 user_id text NOT NULL REFERENCES app_auth_users(id),
 expires integer NOT NULL
);
CREATE INDEX app_auth_session_expiry ON app_auth_sessions(expires);
CREATE TABLE app_auth_limits (
 id text PRIMARY KEY NOT NULL,
 used integer NOT NULL,
 expires integer NOT NULL
);
