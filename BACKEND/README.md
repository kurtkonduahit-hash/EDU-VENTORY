# Backend PostgreSQL setup

1. Create a PostgreSQL database with a provider such as Neon and copy its connection string.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to the connection string and replace `JWT_SECRET` with a long random value. Keep `.env` private and out of version control.
3. From this directory, run `npm run migrate` to create the PostgreSQL schema, then `npm run dev` to start the API.

`SEED_DEMO_DATA=true` creates the sample school and demo accounts for local development. Set it to `false` for a production database. The sample accounts use the password `ChangeMe123!`; change these credentials before using demo accounts outside local development.

The previous SQLite database is not automatically copied. The migration command creates the PostgreSQL schema and optionally seeds demo data; it does not import existing SQLite records.
