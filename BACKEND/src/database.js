import Database from 'better-sqlite3'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashPassword } from './auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, '..', 'educore.sqlite')
export const db = new Database(dbPath)
db.pragma('foreign_keys = ON')
db.pragma('journal_mode = WAL')

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schools (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, region TEXT NOT NULL, school_type TEXT NOT NULL DEFAULT 'Private',
      registration_number TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'Pending', plan TEXT NOT NULL DEFAULT 'Starter',
      admin_name TEXT, admin_email TEXT, phone TEXT, address TEXT, student_limit INTEGER DEFAULT 300,
      subscription_end TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      phone TEXT, password_hash TEXT NOT NULL, role TEXT NOT NULL, active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(school_id) REFERENCES schools(id)
    );
    CREATE TABLE IF NOT EXISTS user_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, role TEXT NOT NULL,
      permissions TEXT NOT NULL DEFAULT '[]', FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, name TEXT NOT NULL, level TEXT NOT NULL,
      homeroom_teacher_id INTEGER, capacity INTEGER DEFAULT 40, FOREIGN KEY(school_id) REFERENCES schools(id)
    );
    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, name TEXT NOT NULL, code TEXT,
      FOREIGN KEY(school_id) REFERENCES schools(id)
    );
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, name TEXT NOT NULL, class_id TEXT,
      gender TEXT, date_of_birth TEXT, nationality TEXT DEFAULT 'Ghanaian', blood_group TEXT,
      allergies TEXT, medical_conditions TEXT, medications TEXT, address TEXT,
      status TEXT DEFAULT 'Active', FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id)
    );
    CREATE TABLE IF NOT EXISTS student_guardians (
      id INTEGER PRIMARY KEY AUTOINCREMENT, student_id TEXT NOT NULL, guardian_name TEXT NOT NULL,
      relationship TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, type TEXT NOT NULL DEFAULT 'Primary',
      emergency INTEGER DEFAULT 0, FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS teacher_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL, school_id TEXT NOT NULL,
      class_id TEXT NOT NULL, subject_id TEXT NOT NULL,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id), FOREIGN KEY(subject_id) REFERENCES subjects(id)
    );
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL, class_id TEXT NOT NULL,
      student_id TEXT NOT NULL, date TEXT NOT NULL, status TEXT NOT NULL, recorded_by INTEGER,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id), FOREIGN KEY(student_id) REFERENCES students(id), FOREIGN KEY(recorded_by) REFERENCES users(id),
      UNIQUE(class_id, student_id, date)
    );
    CREATE TABLE IF NOT EXISTS examination_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL, class_id TEXT NOT NULL,
      subject_id TEXT NOT NULL, student_id TEXT NOT NULL, academic_year TEXT NOT NULL, term TEXT NOT NULL,
      continuous_assessment REAL DEFAULT 0, examination_score REAL DEFAULT 0, total REAL DEFAULT 0,
      grade TEXT, remark TEXT, status TEXT DEFAULT 'Draft', submitted_by INTEGER,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id), FOREIGN KEY(subject_id) REFERENCES subjects(id), FOREIGN KEY(student_id) REFERENCES students(id), FOREIGN KEY(submitted_by) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, class_id TEXT NOT NULL, subject_id TEXT NOT NULL,
      title TEXT NOT NULL, description TEXT, deadline TEXT, created_by INTEGER, status TEXT DEFAULT 'Open',
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id), FOREIGN KEY(subject_id) REFERENCES subjects(id), FOREIGN KEY(created_by) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, assignment_id TEXT NOT NULL, student_id TEXT NOT NULL,
      file_url TEXT, submitted_at TEXT, score REAL, feedback TEXT, status TEXT DEFAULT 'Submitted',
      FOREIGN KEY(assignment_id) REFERENCES assignments(id), FOREIGN KEY(student_id) REFERENCES students(id)
    );
    CREATE TABLE IF NOT EXISTS learning_materials (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, class_id TEXT NOT NULL, subject_id TEXT NOT NULL,
      title TEXT NOT NULL, file_url TEXT, uploaded_by INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(class_id) REFERENCES classes(id), FOREIGN KEY(subject_id) REFERENCES subjects(id)
    );
    CREATE TABLE IF NOT EXISTS fees (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT NOT NULL, student_id TEXT NOT NULL,
      description TEXT NOT NULL, amount REAL NOT NULL, academic_year TEXT, term TEXT, due_date TEXT,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(student_id) REFERENCES students(id)
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY, school_id TEXT NOT NULL, student_id TEXT NOT NULL, amount REAL NOT NULL,
      method TEXT NOT NULL, provider_reference TEXT, status TEXT NOT NULL DEFAULT 'Pending', paid_at TEXT,
      FOREIGN KEY(school_id) REFERENCES schools(id), FOREIGN KEY(student_id) REFERENCES students(id)
    );
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT UNIQUE NOT NULL, plan TEXT NOT NULL,
      status TEXT DEFAULT 'Trial', start_date TEXT, end_date TEXT, amount REAL,
      FOREIGN KEY(school_id) REFERENCES schools(id)
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY, school_id TEXT, audience TEXT NOT NULL, title TEXT NOT NULL,
      message TEXT NOT NULL, channel TEXT NOT NULL DEFAULT 'In-app', created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY, school_id TEXT, requester_id INTEGER, subject TEXT NOT NULL,
      message TEXT NOT NULL, priority TEXT DEFAULT 'Medium', status TEXT DEFAULT 'Open', assigned_to INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, school_id TEXT, user_id INTEGER, action TEXT NOT NULL,
      target TEXT, ip_address TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `)

  const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name)
  if (!userColumns.includes('department')) db.exec('ALTER TABLE users ADD COLUMN department TEXT')
  if (!userColumns.includes('access_level')) db.exec("ALTER TABLE users ADD COLUMN access_level TEXT DEFAULT 'Standard access'")
}

export function seed() {
  const seedPasswordHash = hashPassword('ChangeMe123!')
  const schoolCount = db.prepare('SELECT COUNT(*) AS count FROM schools').get().count
  if (schoolCount === 0) {
    db.prepare(`INSERT INTO schools (id,name,region,school_type,status,plan,admin_name,admin_email,phone,address,student_limit,subscription_end)
      VALUES ('SCH-001','Northfield Academy','Greater Accra','Private','Active','Enterprise','Akosua Mensah','admin@northfield.edu','+233 24 111 2345','13 Liberation Road, Accra',3000,'2027-03-31')`).run()

    const insertUser = db.prepare('INSERT INTO users (school_id,name,email,phone,password_hash,role) VALUES (?,?,?,?,?,?)')
    const users = [
      ['SCH-001','Akosua Mensah','school@n.edu','+233 24 111 2345',seedPasswordHash,'SCHOOL_ADMIN'],
      ['SCH-001','Benjamin Mensah','teacher@n.edu','+233 20 678 4421',seedPasswordHash,'TEACHER'],
      ['SCH-001','Abena Amankwah','student@n.edu','+233 24 448 9210',seedPasswordHash,'STUDENT'],
      ['SCH-001','Rose Amankwah','parent@n.edu','+233 24 448 9210',seedPasswordHash,'PARENT'],
    ]
    users.forEach((user) => insertUser.run(...user))

    db.prepare("INSERT INTO users (school_id,name,email,phone,password_hash,role) VALUES (NULL,'Platform Super Admin','super@n.edu','+233 30 000 0000',?,'SUPER_ADMIN')").run(seedPasswordHash)
  }

  const repairSeedUser = db.prepare('UPDATE users SET password_hash=?,active=1 WHERE email=?')
  ;['school@n.edu','teacher@n.edu','student@n.edu','parent@n.edu','super@n.edu'].forEach((email) => repairSeedUser.run(seedPasswordHash, email))

  const insertClass = db.prepare('INSERT OR IGNORE INTO classes (id,school_id,name,level,capacity) VALUES (?,?,?,?,?)')
  const insertSubject = db.prepare('INSERT OR IGNORE INTO subjects (id,school_id,name,code) VALUES (?,?,?,?)')
  for (let grade = 1; grade <= 9; grade++) insertClass.run(`CLS-G${grade}`, 'SCH-001', `Grade ${grade}`, `Grade ${grade}`, 40)
  insertClass.run('CLS-KG2', 'SCH-001', 'KG 2', 'KG 2', 30)
  insertSubject.run('SUB-MATH', 'SCH-001', 'Mathematics', 'MATH')
  insertSubject.run('SUB-SCI', 'SCH-001', 'Integrated Science', 'SCI')
  insertSubject.run('SUB-ENG', 'SCH-001', 'English Language', 'ENG')

  const insertStudent = db.prepare(`INSERT OR IGNORE INTO students
    (id,school_id,name,class_id,gender,nationality,blood_group,allergies,medical_conditions,medications,address,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
  const students = [
    ['NA-2025-041','Abena Amankwah','CLS-G7','Female','O+','Peanuts','Mild asthma','Reliever inhaler'],
    ['NA-2025-038','Adwoa Mensah','CLS-G6','Female','A+','','',''],
    ['NA-2025-126','Ama Serwaa','CLS-G3','Female','B+','','',''],
    ['NA-2025-084','Daniel Kofi','CLS-G5','Male','O+','','',''],
    ['NA-2025-052','Esi Boateng','CLS-G2','Female','AB+','','',''],
    ['NA-2025-109','Kwame Asante','CLS-G8','Male','A+','','',''],
    ['NA-2025-063','Linda Darko','CLS-G4','Female','B+','','',''],
    ['NA-2025-117','Nana Osei','CLS-G9','Male','O-','','',''],
    ['NA-2025-071','Richmond Tetteh','CLS-G1','Male','A+','','',''],
    ['NA-2025-033','Zita Addo','CLS-KG2','Female','O+','','',''],
  ]
  students.forEach((student) => insertStudent.run(student[0], 'SCH-001', student[1], student[2], student[3], 'Ghanaian', student[4], student[5], student[6], student[7], '13 Liberation Road, Accra', 'Active'))

  const insertGuardian = db.prepare(`INSERT OR IGNORE INTO student_guardians
    (student_id,guardian_name,relationship,phone,email,type,emergency)
    VALUES (?,?,?,?,?,?,?)`)
  insertGuardian.run('NA-2025-041','Mrs. Rose Amankwah','Guardian','+233 24 448 9210','rose.amankwah@example.com','Primary',1)
  insertGuardian.run('NA-2025-041','Mr. Daniel Amankwah','Father','+233 20 508 7312','daniel.amankwah@example.com','Secondary',1)

  const deleteSeedFees = db.prepare("DELETE FROM fees WHERE school_id=? AND description='Term 2 School Fees'")
  deleteSeedFees.run('SCH-001')
  const insertFee = db.prepare(`INSERT INTO fees
    (school_id,student_id,description,amount,academic_year,term,due_date)
    VALUES (?,?,?,?,?,?,?)`)
  students.forEach((student) => insertFee.run('SCH-001', student[0], 'Term 2 School Fees', 4000, '2025/2026', 'Term 2', '2026-03-31'))

  const insertAssignment = db.prepare(`INSERT OR IGNORE INTO assignments
    (id,school_id,class_id,subject_id,title,description,deadline,status,created_by)
    VALUES (?,?,?,?,?,?,?,?,?)`)
  insertAssignment.run('A1', 'SCH-001', 'CLS-G7', 'SUB-MATH', 'Fractions Exercise 4', 'Complete exercises 1-20.', '2026-03-16', 'Open', 2)
  insertAssignment.run('A2', 'SCH-001', 'CLS-G7', 'SUB-SCI', 'Circulatory System Report', 'Submit a short report.', '2026-03-18', 'Open', 2)
}
