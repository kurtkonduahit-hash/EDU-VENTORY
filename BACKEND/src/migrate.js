import { migrate, seed, db } from './database.js'

try {
  await migrate()
  if (process.env.SEED_DEMO_DATA === 'true') await seed()
  console.log('EduCore PostgreSQL database is ready.')
} finally {
  await db.close()
}
