/**
 * Demo seed — upsert all demo users and sync passwords from SEED_* env.
 */
process.env.SEED_SYNC_PASSWORDS = "1"
await import("./seed")
export {}
