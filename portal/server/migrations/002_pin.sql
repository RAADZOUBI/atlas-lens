-- Sign-in is by name and a four-digit PIN (Raed, 24 Dec 2026). It replaces the passwords.
-- Any password set before is dropped and every open session ends; the server then gives each demo
-- login the starting PIN of server/seed/story.json.
update person set password_hash = null, password_set_at = null, session_version = session_version + 1;
comment on column person.password_hash is 'the PIN, only as a scrypt hash';
comment on column person.password_set_at is 'when the PIN was last changed; empty = still the starting PIN';
