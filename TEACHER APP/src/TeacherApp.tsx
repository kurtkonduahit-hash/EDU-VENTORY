import { useEffect, useState } from 'react'
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  ClipboardList, Contact, Download, GraduationCap, LayoutDashboard, Library, Menu,
  Megaphone, MessageCircle, Plus, Search, ShieldCheck, Upload, UserRound,
  Users, X,
} from 'lucide-react'

type Page = 'Dashboard' | 'My Classes' | 'My Subjects' | 'Attendance' | 'Examinations & Results' | 'Assignments' | 'Learning Materials' | 'Timetable' | 'Communication' | 'Announcements' | 'Profile'
type AttendanceStatus = 'Present' | 'Absent' | 'Late'

type Student = { id: number; name: string; studentId: string; guardian: string; phone: string; email: string }
type AttendanceRow = { studentId: string; status: AttendanceStatus }
type Assignment = { id: string; title: string; subject: string; className: string; due: string; submissions: number; status: 'Open' | 'Closed' }
type Material = { id: string; name: string; subject: string; className: string; type: string }
type Message = { id: string; direction: 'incoming' | 'outgoing'; person: string; text: string; time: string }

const students: Student[] = [
  { id: 1, name: 'Abena Amankwah', studentId: 'NA-2025-041', guardian: 'Mrs. Rose Amankwah', phone: '+233 24 448 9210', email: 'rose.amankwah@example.com' },
  { id: 2, name: 'Adwoa Mensah', studentId: 'NA-2025-038', guardian: 'Mr. Kojo Mensah', phone: '+233 20 711 0934', email: 'kojo.mensah@example.com' },
  { id: 3, name: 'Ama Serwaa', studentId: 'NA-2025-126', guardian: 'Mrs. Linda Serwaa', phone: '+233 55 218 7741', email: 'linda.serwaa@example.com' },
  { id: 4, name: 'Daniel Kofi', studentId: 'NA-2025-084', guardian: 'Mr. Kofi Owusu', phone: '+233 24 634 1028', email: 'kofi.owusu@example.com' },
  { id: 5, name: 'Esi Boateng', studentId: 'NA-2025-052', guardian: 'Mrs. Grace Boateng', phone: '+233 27 190 3442', email: 'grace.boateng@example.com' },
  { id: 6, name: 'Kwame Asante', studentId: 'NA-2025-109', guardian: 'Mr. Samuel Asante', phone: '+233 20 538 7116', email: 'samuel.asante@example.com' },
]

const teacherClasses = ['Grade 7A', 'Grade 7B', 'Grade 8A']
const teacherSubjects = ['Mathematics', 'Integrated Science']
const API_BASE = 'http://127.0.0.1:4000'

async function teacherApi(path: string, options: RequestInit = {}) {
  let token = sessionStorage.getItem('educore-teacher-token')
  if (!token) {
    const login = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'teacher@n.edu', password: 'ChangeMe123!' }),
    })
    if (!login.ok) throw new Error('Unable to authenticate as teacher')
    const session = await login.json() as { token: string }
    token = session.token
    sessionStorage.setItem('educore-teacher-token', token)
  }
  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!response.ok) throw new Error(await response.text())
  return response.json()
}

function classApiId(className: string) {
  const match = className.match(/(\d+)/)
  return match ? `CLS-G${match[1]}` : 'CLS-G7'
}

function subjectApiId(subject: string) {
  if (subject === 'Mathematics') return 'SUB-MATH'
  if (subject === 'Integrated Science') return 'SUB-SCI'
  return 'SUB-ENG'
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch {
    return fallback
  }
}

export default function TeacherApp() {
  const [page, setPage] = useState<Page>('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [assignments, setAssignments] = useState<Assignment[]>(()=>readStorage('teacher-assignments', [
    { id: 'A1', title: 'Fractions Exercise 4', subject: 'Mathematics', className: 'Grade 7A', due: '2026-03-16', submissions: 18, status: 'Open' },
    { id: 'A2', title: 'Circulatory System Report', subject: 'Integrated Science', className: 'Grade 7B', due: '2026-03-18', submissions: 12, status: 'Open' },
  ]))
  const [materials, setMaterials] = useState<Material[]>(()=>readStorage('teacher-materials', [
    { id: 'M1', name: 'Fractions and Decimals.pdf', subject: 'Mathematics', className: 'Grade 7A', type: 'PDF' },
    { id: 'M2', name: 'Photosynthesis Notes.docx', subject: 'Integrated Science', className: 'Grade 7B', type: 'Document' },
  ]))
  const [attendance, setAttendance] = useState<AttendanceRow[]>(()=>readStorage('teacher-attendance', students.map((student) => ({ studentId: student.studentId, status: 'Present' as AttendanceStatus }))))
  const [messages, setMessages] = useState<Message[]>(()=>readStorage('teacher-messages', [
    { id: 'M1', direction: 'incoming', person: 'Mrs. Rose Amankwah', text: 'Please notify me about the next Mathematics test.', time: '8:42 AM' },
    { id: 'M2', direction: 'outgoing', person: 'Mr. Kojo Mensah', text: 'Adwoa has improved in her classwork this week.', time: 'Yesterday' },
  ]))

  useEffect(() => {
    let cancelled = false
    teacherApi('/api/assignments')
      .then((records: Array<{ id: string; title: string; subject_id: string; class_id: string; deadline: string; status: string }>) => {
        if (cancelled || records.length === 0) return
        setAssignments(records.map((record) => ({
          id: record.id,
          title: record.title,
          subject: record.subject_id === 'SUB-MATH' ? 'Mathematics' : record.subject_id === 'SUB-SCI' ? 'Integrated Science' : 'English Language',
          className: record.class_id.replace('CLS-G', 'Grade ').replace('CLS-KG', 'KG '),
          due: record.deadline,
          submissions: 0,
          status: record.status === 'Closed' ? 'Closed' : 'Open',
        })))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(()=>{if(!notice)return;const timer=window.setTimeout(()=>setNotice(''),3000);return()=>window.clearTimeout(timer)},[notice])

  useEffect(()=>{
    let lastRevision=-1
    const reconcile=async()=>{try{const revision=await teacherApi('/api/sync/revision') as {revision:number};if(revision.revision===lastRevision)return;lastRevision=revision.revision;const [records,attendanceRecords]=await Promise.all([teacherApi('/api/assignments'),teacherApi('/api/attendance')]);setAssignments((records as Array<{id:string;title:string;subject_id:string;class_id:string;deadline:string;status:string}>).map((record)=>({id:record.id,title:record.title,subject:record.subject_id==='SUB-MATH'?'Mathematics':record.subject_id==='SUB-SCI'?'Integrated Science':'English Language',className:record.class_id.replace('CLS-G','Grade ').replace('CLS-KG','KG '),due:record.deadline,submissions:0,status:record.status==='Closed'?'Closed':'Open'})));setAttendance((attendanceRecords as Array<{student_id:string;status:AttendanceStatus}>).map((record)=>({studentId:record.student_id,status:record.status})))}catch{}}
    void reconcile();const timer=window.setInterval(reconcile,10000);return()=>window.clearInterval(timer)
  },[])

  const navigation: {label:Page;icon:typeof LayoutDashboard}[] = [
    {label:'Dashboard',icon:LayoutDashboard},{label:'My Classes',icon:Users},{label:'My Subjects',icon:BookOpen},
    {label:'Attendance',icon:ClipboardCheck},{label:'Examinations & Results',icon:GraduationCap},
    {label:'Assignments',icon:ClipboardList},{label:'Learning Materials',icon:Library},{label:'Timetable',icon:CalendarDays},
    {label:'Communication',icon:MessageCircle},{label:'Announcements',icon:Megaphone},{label:'Profile',icon:UserRound},
  ]

  function navigate(next: Page) { setPage(next); setMobileOpen(false) }

  return <div className="teacher-app">
    <aside className={`teacher-sidebar ${mobileOpen?'open':''}`}>
      <div className="teacher-brand"><div className="teacher-brand-mark"><GraduationCap size={25}/></div><div><strong>EduCore</strong><small>Teacher Portal</small></div></div>
      <button className="teacher-mobile-close" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}><X size={18}/></button>
      <div className="teacher-nav-label">TEACHER WORKSPACE</div>
      <nav className="teacher-nav">{navigation.map(({label,icon:Icon})=><button key={label} className={page===label?'active':''} onClick={()=>navigate(label)}><Icon size={18}/><span>{label}</span>{label==='Communication'&&<i>2</i>}</button>)}</nav>
      <div className="teacher-sidebar-bottom"><button onClick={()=>setNotice('Support request opened')}><CircleHelp size={17}/><span>Need help?</span></button><button onClick={()=>setNotice('Contact: +233 302 000 100')}><Contact size={17}/><span>Contact support</span></button></div>
    </aside>
    {mobileOpen&&<button className="teacher-sidebar-overlay" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}

    <main className="teacher-main">
      <header className="teacher-topbar"><button className="teacher-menu-button" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div className="teacher-search"><Search size={16}/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search students, classes or subjects..."/></div><div className="teacher-top-actions"><button className="teacher-notification" aria-label="Notifications" onClick={()=>navigate('Announcements')}><Bell size={19}/><i>4</i></button><button className="teacher-profile-button" onClick={()=>navigate('Profile')}><div>BM</div><span><strong>Benjamin Mensah</strong><small>Mathematics & Science</small></span><ChevronDown size={15}/></button></div></header>
      <div className="teacher-content">
        {page==='Dashboard'&&<Dashboard navigate={navigate}/>} 
        {page==='My Classes'&&<MyClasses query={query}/>} 
        {page==='My Subjects'&&<MySubjects/>} 
        {page==='Attendance'&&<Attendance attendance={attendance} setAttendance={setAttendance} onNotice={setNotice}/>} 
        {page==='Examinations & Results'&&<ResultsView onNotice={setNotice}/>} 
        {page==='Assignments'&&<Assignments assignments={assignments} setAssignments={setAssignments} onNotice={setNotice}/>} 
        {page==='Learning Materials'&&<Materials materials={materials} setMaterials={setMaterials} onNotice={setNotice}/>} 
        {page==='Timetable'&&<TimetableView/>} 
        {page==='Communication'&&<Communication messages={messages} setMessages={setMessages}/>} 
        {page==='Announcements'&&<AnnouncementsView/>} 
        {page==='Profile'&&<ProfileView onNotice={setNotice}/>} 
      </div>
    </main>
    {notice&&<div className="teacher-toast"><span><ShieldCheck size={15}/></span>{notice}<button aria-label="Dismiss" onClick={()=>setNotice('')}><X size={14}/></button></div>}
  </div>
}

function Heading({title,subtitle,action}:{title:string;subtitle:string;action?:React.ReactNode}){return <div className="teacher-page-heading"><div><div className="teacher-eyebrow"><span/> NORTHFIELD ACADEMY <b>/</b> 2025–2026</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>}
function Metric({icon,label,value,detail,tone}:{icon:React.ReactNode;label:string;value:string;detail:string;tone:string}){return <article className="teacher-metric"><div className={`teacher-metric-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>}

function Dashboard({navigate}:{navigate:(page:Page)=>void}){
  const attendance = students.length ? '96%' : '0%'
  return <><Heading title="Good morning, Mr. Mensah" subtitle="Thursday, 12 March · Term 2" action={<button className="teacher-secondary"><CalendarDays size={15}/> Academic year 2025/2026</button>}/><section className="teacher-metrics"><Metric icon={<Users size={21}/>} tone="blue" label="Assigned classes" value="3" detail="68 students in total"/><Metric icon={<UserRound size={21}/>} tone="green" label="Assigned students" value="68" detail="Across 3 classes"/><Metric icon={<BookOpen size={21}/>} tone="violet" label="Subjects teaching" value="2" detail="Mathematics & Science"/><Metric icon={<ClipboardCheck size={21}/>} tone="orange" label="Pending to grade" value="12" detail="Across 4 assignments"/></section>
  <section className="teacher-dashboard-grid"><div className="teacher-panel"><div className="panel-heading"><div><h2>Today's timetable</h2><p>Thursday, 12 March</p></div><button onClick={()=>navigate('Timetable')}>View week <ChevronRight size={14}/></button></div><div className="dashboard-schedule"><div><time>8:00 AM</time><i/><div><strong>Mathematics</strong><small>Grade 7A · Room B07</small></div></div><div><time>9:30 AM</time><i/><div><strong>Integrated Science</strong><small>Grade 7B · Science Lab 2</small></div></div><div><time>11:00 AM</time><i/><div><strong>Mathematics</strong><small>Grade 8A · Room B09</small></div></div></div></div>
  <div className="teacher-panel"><div className="panel-heading"><div><h2>Attendance summary</h2><p>Today across assigned classes</p></div></div><div className="attendance-summary"><div><strong>{attendance}</strong><span>present</span></div><div><i/><strong>2</strong><span>absent</span></div><div><i/><strong>1</strong><span>late</span></div></div></div>
  <div className="teacher-panel"><div className="panel-heading"><div><h2>Recent announcements</h2><p>School and administration</p></div><button onClick={()=>navigate('Announcements')}>View all <ChevronRight size={14}/></button></div><div className="teacher-announcement-list"><div><strong>Term 2 examination timetable</strong><small>Administration · 2 days ago</small></div><div><strong>Staff meeting rescheduled</strong><small>Administration · Yesterday</small></div></div></div></section>
  <section className="teacher-bottom-grid"><div className="teacher-panel"><div className="panel-heading"><div><h2>Upcoming examinations</h2><p>Next 14 days</p></div></div><div className="deadline-list"><div><span>18</span><div><strong>Grade 7 Mathematics</strong><small>Mid-term · 8:30 AM</small></div></div><div><span>21</span><div><strong>Grade 7B Science</strong><small>Continuous assessment · 10:00 AM</small></div></div></div></div><div className="teacher-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common teaching tasks</p></div></div><div className="teacher-quick-actions"><button onClick={()=>navigate('Attendance')}><ClipboardCheck size={18}/><span>Take attendance</span></button><button onClick={()=>navigate('Examinations & Results')}><GraduationCap size={18}/><span>Enter results</span></button><button onClick={()=>navigate('Assignments')}><ClipboardList size={18}/><span>Create assignment</span></button><button onClick={()=>navigate('Learning Materials')}><Upload size={18}/><span>Upload material</span></button></div></div></section></>
}

function MyClasses({query}:{query:string}){const [selected,setSelected]=useState('Grade 7A');const filtered=students.filter((student)=>student.name.toLowerCase().includes(query.toLowerCase()));return <><Heading title="My Classes" subtitle="View and manage only your assigned classes and students."/><section className="class-layout"><div className="class-list">{teacherClasses.map((name,index)=><button key={name} className={selected===name?'active':''} onClick={()=>setSelected(name)}><span>{name}</span><small>{selected===name?students.length:22-index*3} students</small><ChevronRight size={15}/></button>)}</div><div className="teacher-panel class-detail"><div className="class-detail-header"><div><h2>{selected}</h2><p>Subject teacher · {students.length} assigned students</p></div><button className="teacher-secondary">Export list</button></div><div className="table-wrap"><table className="teacher-table"><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>GUARDIAN</th><th>ATTENDANCE</th><th></th></tr></thead><tbody>{filtered.map((student)=><tr key={student.id}><td><strong>{student.name}</strong></td><td>{student.studentId}</td><td><strong>{student.guardian}</strong><small className="table-subtext">{student.phone}</small></td><td><span className="attendance-pill">96%</span></td><td><button className="row-more"><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div></div></section></>}

function MySubjects(){return <><Heading title="My Subjects" subtitle="Subjects and materials assigned to you."/><section className="subject-grid"><article className="teacher-panel subject-card"><div className="subject-icon blue"><BookOpen size={20}/></div><h2>Mathematics</h2><p>Grade 7A · Grade 7B · Grade 8A</p><div><span>3 classes</span><strong>68 students</strong></div><button className="teacher-secondary">View materials</button></article><article className="teacher-panel subject-card"><div className="subject-icon green"><BookOpen size={20}/></div><h2>Integrated Science</h2><p>Grade 7A · Grade 7B</p><div><span>2 classes</span><strong>48 students</strong></div><button className="teacher-secondary">View materials</button></article></section></>}

function Attendance({attendance,setAttendance,onNotice}:{attendance:AttendanceRow[];setAttendance:(value:AttendanceRow[])=>void;onNotice:(message:string)=>void}){const [date,setDate]=useState('2026-03-12');const [selectedClass,setSelectedClass]=useState('Grade 7A');function update(id:string,status:AttendanceStatus){setAttendance(attendance.map((row)=>row.studentId===id?{...row,status}:row))}function save(){const records=attendance.map((row)=>({studentId:row.studentId,status:row.status}));teacherApi('/api/attendance',{method:'POST',body:JSON.stringify({classId:classApiId(selectedClass),date,records})}).then(()=>onNotice(`Attendance saved for ${selectedClass} on ${date}`)).catch((error)=>onNotice(error instanceof Error?error.message:'Unable to save attendance'))}return <><Heading title="Attendance" subtitle="Record and review daily attendance." action={<button className="teacher-secondary"><Download size={15}/> Attendance report</button>}/><section className="attendance-toolbar"><label>Class<select value={selectedClass} onChange={(event)=>setSelectedClass(event.target.value)}>{teacherClasses.map((name)=><option key={name}>{name}</option>)}</select></label><label>Date<input type="date" value={date} onChange={(event)=>setDate(event.target.value)}/></label><button className="teacher-primary" onClick={save}><ShieldCheck size={15}/> Save attendance</button></section><section className="teacher-panel"><div className="table-wrap"><table className="teacher-table"><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>PRESENT</th><th>ABSENT</th><th>LATE</th></tr></thead><tbody>{students.map((student)=>{const row=attendance.find((entry)=>entry.studentId===student.studentId)??{status:'Present' as AttendanceStatus};return <tr key={student.id}><td><strong>{student.name}</strong></td><td>{student.studentId}</td><td><label className="attendance-radio"><input type="radio" checked={row.status==='Present'} onChange={()=>update(student.studentId,'Present')}/></label></td><td><label className="attendance-radio"><input type="radio" checked={row.status==='Absent'} onChange={()=>update(student.studentId,'Absent')}/></label></td><td><label className="attendance-radio"><input type="radio" checked={row.status==='Late'} onChange={()=>update(student.studentId,'Late')}/></label></td></tr>})}</tbody></table></div></section></>}

function ResultsView({onNotice}:{onNotice:(message:string)=>void}){const [selectedClass,setSelectedClass]=useState('Grade 7A');const [selectedSubject,setSelectedSubject]=useState('Mathematics');const [rows,setRows]=useState(students.map((student,index)=>({student,midterm:40+index*2,exam:43+index})));const [submitted,setSubmitted]=useState(false);return <><Heading title="Examinations & Results" subtitle="Enter marks and submit results for School Admin approval." action={<button className="teacher-primary" onClick={()=>{const submissions=rows.map((row)=>teacherApi('/api/results',{method:'POST',body:JSON.stringify({classId:classApiId(selectedClass),subjectId:subjectApiId(selectedSubject),studentId:row.student.studentId,academicYear:'2025/2026',term:'Term 2',continuousAssessment:row.midterm,examinationScore:row.exam,status:'Submitted'})}));Promise.all(submissions).then(()=>{setSubmitted(true);onNotice('Results submitted for School Admin approval')}).catch((error)=>onNotice(error instanceof Error?error.message:'Unable to submit results'))}}><ShieldCheck size={15}/> Submit for approval</button>}/><section className="grades-toolbar"><label>Class<select value={selectedClass} onChange={(event)=>setSelectedClass(event.target.value)}>{teacherClasses.map((name)=><option key={name}>{name}</option>)}</select></label><label>Subject<select value={selectedSubject} onChange={(event)=>setSelectedSubject(event.target.value)}>{teacherSubjects.map((name)=><option key={name}>{name}</option>)}</select></label><span className={`approval-status ${submitted?'submitted':'draft'}`}>{submitted?'Submitted · Awaiting approval':'Draft'}</span></section><section className="teacher-panel"><div className="table-wrap"><table className="grade-sheet"><thead><tr><th>STUDENT</th><th>MIDTERM /50</th><th>EXAM /50</th><th>TOTAL /100</th><th>GRADE</th><th>REMARK</th></tr></thead><tbody>{rows.map((row,index)=>{const total=row.midterm+row.exam;const grade=total>=80?'A1':total>=70?'B2':total>=60?'C4':total>=50?'D7':'F9';const remark=total>=80?'Excellent':total>=70?'Very good':total>=60?'Good':total>=50?'Credit':'Needs support';return <tr key={row.student.id}><td><strong>{row.student.name}</strong><small>{row.student.studentId}</small></td><td><input type="number" min="0" max="50" value={row.midterm} onChange={(event)=>setRows((current)=>current.map((entry,rowIndex)=>rowIndex===index?{...entry,midterm:Math.min(50,Number(event.target.value))}:entry))}/></td><td><input type="number" min="0" max="50" value={row.exam} onChange={(event)=>setRows((current)=>current.map((entry,rowIndex)=>rowIndex===index?{...entry,exam:Math.min(50,Number(event.target.value))}:entry))}/></td><td><strong>{total}</strong></td><td><span className="grade-pill">{grade}</span></td><td>{remark}</td></tr>})}</tbody></table></div></section></>}

function Assignments({assignments,setAssignments,onNotice}:{assignments:Assignment[];setAssignments:(value:Assignment[])=>void;onNotice:(message:string)=>void}){const [modal,setModal]=useState(false);const [title,setTitle]=useState('');const [subject,setSubject]=useState('Mathematics');const [className,setClassName]=useState('Grade 7A');const [due,setDue]=useState('2026-03-20');function create(){if(!title.trim()){onNotice('Enter an assignment title');return;}teacherApi('/api/assignments',{method:'POST',body:JSON.stringify({title:title.trim(),classId:classApiId(className),subjectId:subjectApiId(subject),deadline:due})}).then(()=>{setAssignments([{id:crypto.randomUUID(),title:title.trim(),subject,className,due,submissions:0,status:'Open'},...assignments]);setModal(false);setTitle('');onNotice('Assignment created')}).catch((error)=>onNotice(error instanceof Error?error.message:'Unable to create assignment'))}return <><Heading title="Assignments" subtitle="Create, receive, grade and return student assignments." action={<button className="teacher-primary" onClick={()=>setModal(true)}><Plus size={15}/> Create assignment</button>}/><section className="teacher-panel"><div className="table-wrap"><table className="teacher-table"><thead><tr><th>ASSIGNMENT</th><th>SUBJECT</th><th>CLASS</th><th>DUE</th><th>SUBMISSIONS</th><th>STATUS</th><th></th></tr></thead><tbody>{assignments.map((item)=><tr key={item.id}><td><strong>{item.title}</strong></td><td>{item.subject}</td><td>{item.className}</td><td>{item.due}</td><td>{item.submissions}/30</td><td><span className={`assignment-status ${item.status.toLowerCase()}`}>{item.status}</span></td><td><button className="row-more"><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div></section>{modal&&<div className="teacher-modal-backdrop"><section className="teacher-modal"><div className="teacher-modal-header"><h2>Create assignment</h2><button aria-label="Close" onClick={()=>setModal(false)}><X size={18}/></button></div><div className="teacher-modal-body"><label>Title<input value={title} onChange={(event)=>setTitle(event.target.value)} placeholder="Assignment title"/></label><label>Subject<select value={subject} onChange={(event)=>setSubject(event.target.value)}>{teacherSubjects.map((name)=><option key={name}>{name}</option>)}</select></label><label>Class<select value={className} onChange={(event)=>setClassName(event.target.value)}>{teacherClasses.map((name)=><option key={name}>{name}</option>)}</select></label><label>Deadline<input type="date" value={due} onChange={(event)=>setDue(event.target.value)}/></label><label>Materials<input type="file"/></label></div><div className="teacher-modal-footer"><button className="teacher-secondary" onClick={()=>setModal(false)}>Cancel</button><button className="teacher-primary" onClick={create}>Create assignment</button></div></section></div>}</>}

function Materials({materials,setMaterials,onNotice}:{materials:Material[];setMaterials:(value:Material[])=>void;onNotice:(message:string)=>void}){const [subject,setSubject]=useState('Mathematics');const [className,setClassName]=useState('Grade 7A');function upload(event:React.ChangeEvent<HTMLInputElement>){const file=event.target.files?.[0];if(!file)return;setMaterials([{id:crypto.randomUUID(),name:file.name,subject,className,type:file.type.includes('pdf')?'PDF':file.type.includes('image')?'Image':'Document'},...materials]);onNotice(`${file.name} shared with ${className}`)}return <><Heading title="Learning Materials" subtitle="Upload and organize resources for assigned classes."/><section className="grades-toolbar"><label>Subject<select value={subject} onChange={(event)=>setSubject(event.target.value)}>{teacherSubjects.map((name)=><option key={name}>{name}</option>)}</select></label><label>Class<select value={className} onChange={(event)=>setClassName(event.target.value)}>{teacherClasses.map((name)=><option key={name}>{name}</option>)}</select></label><label className="upload-button"><Upload size={15}/> Upload material<input type="file" onChange={upload}/></label></section><section className="teacher-panel"><div className="table-wrap"><table className="teacher-table"><thead><tr><th>MATERIAL</th><th>SUBJECT</th><th>CLASS</th><th>TYPE</th><th></th></tr></thead><tbody>{materials.map((item)=><tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.subject}</td><td>{item.className}</td><td>{item.type}</td><td><button className="row-more"><ChevronRight size={16}/></button></td></tr>)}</tbody></table></div></section></>}

function TimetableView(){const schedule=[['8:00','Mathematics','Grade 7A','B07'],['9:30','Integrated Science','Grade 7B','Lab 2'],['11:00','Mathematics','Grade 8A','B09'],['13:00','Staff meeting','Administration','Conference']];return <><Heading title="Timetable" subtitle="Weekly teaching and examination schedule."/><section className="teacher-panel timetable-panel"><div className="timetable-days"><div>Time</div>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map((day)=><div key={day}>{day}</div>)}</div><div className="teacher-timetable-grid"><div className="time-column">{'8:00 AM\n9:30 AM\n11:00 AM\n1:00 PM'.split('\n').map((time)=><span key={time}>{time}</span>)}</div>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map((day)=><div className="day-column" key={day}>{schedule.map((item,row)=><div className="timetable-cell" key={`${day}-${row}`}><strong>{row===3?'Staff meeting':item[1]}</strong><small>{row===3?'Administration':`${item[2]} · ${item[3]}`}</small></div>)}</div>)}</div></section></>}

function Communication({messages,setMessages}:{messages:Message[];setMessages:(value:Message[])=>void}){const [recipient,setRecipient]=useState(students[0].guardian);const [text,setText]=useState('');function send(){if(!text.trim())return;setMessages([...messages,{id:crypto.randomUUID(),direction:'outgoing',person:recipient,text:text.trim(),time:'Just now'}]);setText('')}return <><Heading title="Communication" subtitle="Send messages to parents and guardians where authorized."/><section className="communication-layout"><div className="teacher-panel message-list"><div className="message-header"><strong>Conversations</strong></div>{messages.map((message)=><div className="message-row" key={message.id}><div>{message.person.split(' ').map((part)=>part[0]).join('').slice(0,2)}</div><div><strong>{message.person}</strong><small>{message.text}</small></div><time>{message.time}</time></div>)}</div><div className="teacher-panel compose-panel"><div className="message-header"><strong>New message</strong></div><label>Guardian<select value={recipient} onChange={(event)=>setRecipient(event.target.value)}>{students.map((student)=><option key={student.id} value={student.guardian}>{student.guardian} · {student.name}</option>)}</select></label><textarea value={text} onChange={(event)=>setText(event.target.value)} placeholder="Write a message to the parent or guardian..."/><button className="teacher-primary" onClick={send}>Send message</button></div></section></>}

function AnnouncementsView(){const items=[['Term 2 examination timetable','Examinations begin on Monday, 17 March','Administration','Today'],['Staff meeting rescheduled','The meeting has moved to Friday at 2:00 PM','Administration','Yesterday'],['Learning resources update','New Grade 7 materials have been shared','Academic Office','10 Mar']];return <><Heading title="Announcements" subtitle="School notices relevant to you."/><section className="teacher-announcements">{items.map(([title,text,source,time])=><article className="teacher-panel" key={title}><div className="announcement-icon"><Megaphone size={18}/></div><div><span>{source} · {time}</span><h2>{title}</h2><p>{text}</p></div><ChevronRight size={16}/></article>)}</section></>}

function ProfileView({onNotice}:{onNotice:(message:string)=>void}){const [password,setPassword]=useState('');return <><Heading title="My Profile" subtitle="Employment details and permitted personal information."/><section className="profile-grid"><div className="teacher-panel profile-card"><div className="teacher-avatar">BM</div><h2>Benjamin Mensah</h2><p>Mathematics & Integrated Science</p><span>Active teacher</span></div><div className="teacher-panel profile-details"><h2>Employment information</h2><div><span>Staff ID</span><strong>NA-STF-028</strong></div><div><span>Department</span><strong>Mathematics & Science</strong></div><div><span>Assigned classes</span><strong>Grade 7A, 7B, 8A</strong></div><div><span>Phone</span><strong>+233 20 678 4421</strong></div><label>Change password<input type="password" value={password} onChange={(event)=>setPassword(event.target.value)} placeholder="Enter a new password"/></label><button className="teacher-primary" onClick={()=>onNotice(password?'Password updated':'Enter a new password')}>Update password</button></div></section></>}

