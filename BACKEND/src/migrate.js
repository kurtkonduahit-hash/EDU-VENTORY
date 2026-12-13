import { migrate, seed, db } from './database.js'

migrate()
seed()
console.log(`EduCore database ready at ${db.name}`)
