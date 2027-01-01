-- Reset PowerSync internal storage so a new source database can replicate cleanly.
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'powersync'
  AND pid <> pg_backend_pid();

DROP DATABASE IF EXISTS powersync;

SELECT 'CREATE DATABASE powersync'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'powersync')\gexec
