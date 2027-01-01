SELECT 'CREATE DATABASE powersync'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'powersync')\gexec

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'powersync') THEN
    CREATE PUBLICATION powersync FOR ALL TABLES;
  END IF;
END
$$;
