# Initial database design

PostgreSQL is the transactional authority. Flyway V1 creates a transactional outbox table with a partial index on pending records. The initial version does not yet write or dispatch events. Both persistent stores remain available in the Compose profile and are monitored by baseline Actuator health.

MongoDB is reserved for the authoritative versioned Rule Registry. The local development bootstrap creates a database-scoped application account. No unverified Tử Vi rules are seeded. Future jobs will pin immutable, published versions and access snapshots outside persistence hot loops.

Accounts, profiles, consent, saved charts, search jobs and schedules have no tables in this milestone. No cross-database transaction is used.
