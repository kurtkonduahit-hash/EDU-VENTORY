import { useEffect, useState } from 'react'
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ChevronRight, CircleHelp, ClipboardCheck,
  CreditCard, Download, GraduationCap, LayoutDashboard, Library, Menu, Megaphone,
  Search, UserRound, WalletCards, X,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { jsPDF } from 'jspdf'

type Page = 'Dashboard' | 'My timetable' | 'Results' | 'Fees' | 'Announcements' | 'Library' | 'Learning Hub' | 'Profile'

const schedule = [
  { time: '8:00 AM', subject: 'English Language', room: 'Block A · 12', tone: 'blue' },
  { time: '9:00 AM', subject: 'Mathematics', room: 'Block B · 07', tone: 'violet' },
  { time: '10:30 AM', subject: 'Integrated Science', room: 'Science Lab 2', tone: 'green' },
  { time: '12:00 PM', subject: 'Social Studies', room: 'Block A · 05', tone: 'amber' },
]

const resultsByPeriod: Record<string, { year: string; term: string; average: string; position: string; attendance: string; subjects: [string, number, string, string][] }> = {
  '2025/2026-Term 1': { year: '2025/2026', term: 'Term 1', average: '76.0%', position: '7th', attendance: '92%', subjects: [['Mathematics',78,'B3','Good'],['English Language',79,'B3','Good'],['Integrated Science',74,'B3','Good'],['Social Studies',72,'C4','Credit'],['ICT',80,'B2','Very good'],['French',73,'C4','Credit']] },
  '2025/2026-Term 2': { year: '2025/2026', term: 'Term 2', average: '84.0%', position: '4th', attendance: '96%', subjects: [['Mathematics',92,'A1','Excellent'],['English Language',86,'B2','Very good'],['Integrated Science',81,'B2','Very good'],['Social Studies',78,'B3','Good'],['ICT',89,'A1','Excellent'],['French',74,'B3','Good']] },
  '2025/2026-Term 3': { year: '2025/2026', term: 'Term 3', average: 'Not released', position: 'Pending', attendance: '96%', subjects: [['Mathematics',0,'-','Awaiting result'],['English Language',0,'-','Awaiting result'],['Integrated Science',0,'-','Awaiting result'],['Social Studies',0,'-','Awaiting result'],['ICT',0,'-','Awaiting result'],['French',0,'-','Awaiting result']] },
  '2024/2025-Term 1': { year: '2024/2025', term: 'Term 1', average: '71.5%', position: '9th', attendance: '89%', subjects: [['Mathematics',73,'C4','Credit'],['English Language',75,'B3','Good'],['Integrated Science',70,'C4','Credit'],['Social Studies',68,'C5','Credit'],['ICT',76,'B3','Good'],['French',67,'C5','Credit']] },
  '2024/2025-Term 2': { year: '2024/2025', term: 'Term 2', average: '74.8%', position: '8th', attendance: '91%', subjects: [['Mathematics',77,'B3','Good'],['English Language',78,'B3','Good'],['Integrated Science',73,'C4','Credit'],['Social Studies',71,'C4','Credit'],['ICT',79,'B3','Good'],['French',71,'C4','Credit']] },
  '2024/2025-Term 3': { year: '2024/2025', term: 'Term 3', average: '78.2%', position: '6th', attendance: '94%', subjects: [['Mathematics',82,'B2','Very good'],['English Language',81,'B2','Very good'],['Integrated Science',76,'B3','Good'],['Social Studies',75,'B3','Good'],['ICT',84,'A1','Excellent'],['French',72,'C4','Credit']] },
}

const progress = [
  { month: 'Term 1', score: 76 }, { month: 'Midterm', score: 80 }, { month: 'Term 2', score: 84 },
]

const API_BASE = 'http://127.0.0.1:4000'

async function studentApi(path: string) {
  let token = sessionStorage.getItem('educore-student-token')
  if (!token) {
    const login = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@n.edu', password: 'ChangeMe123!' }),
    })
    if (!login.ok) throw new Error('Unable to authenticate as student')
    const session = await login.json() as { token: string }
    token = session.token
    sessionStorage.setItem('educore-student-token', token)
  }
  const response = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new Error(await response.text())
  return response.json()
}

function App() {
  const [page, setPage] = useState<Page>('Dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [studentName, setStudentName] = useState('Abena Amankwah')
  const [liveSummary, setLiveSummary] = useState({ attendance: '96%', feeBalance: 800, average: 84 })

  useEffect(() => {
    let cancelled = false
    Promise.all([
      studentApi('/api/me'),
      studentApi('/api/results'),
      studentApi('/api/attendance'),
      studentApi('/api/fees'),
      studentApi('/api/payments'),
    ]).then(([me, results, attendance, fees, payments]: [
      { name: string },
      Array<{ student_id: string; total: number; status: string }>,
      Array<{ student_id: string; status: string }>,
      Array<{ student_id: string; amount: number }>,
      Array<{ student_id: string; amount: number }>,
    ]) => {
      if (cancelled) return
      setStudentName(me.name)
      const studentResults = results.filter((result) => result.student_id === 'NA-2025-041' && result.status === 'Published')
      const average = studentResults.length ? studentResults.reduce((sum, result) => sum + result.total, 0) / studentResults.length : 84
      const studentAttendance = attendance.filter((record) => record.student_id === 'NA-2025-041')
      const present = studentAttendance.filter((record) => record.status === 'Present').length
      const attendanceRate = studentAttendance.length ? `${Math.round((present / studentAttendance.length) * 100)}%` : '96%' 
      const fee = fees.find((item) => item.student_id === 'NA-2025-041')
      const paid = (payments as Array<{ student_id: string; amount: number; status: string }>).filter((item) => item.student_id === 'NA-2025-041' && item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0)
      setLiveSummary({ attendance: attendanceRate, feeBalance: Math.max(0, (fee?.amount ?? 4000) - paid), average })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let lastRevision = -1
    const reconcile = async () => {
      try {
        const revision = await studentApi('/api/sync/revision') as { revision: number }
        if (revision.revision === lastRevision) return
        lastRevision = revision.revision
        const [results, attendance, fees, payments] = await Promise.all([
          studentApi('/api/results'), studentApi('/api/attendance'), studentApi('/api/fees'), studentApi('/api/payments'),
        ])
        const studentResults = (results as Array<{ student_id: string; total: number; status: string }>).filter((row) => row.student_id === 'NA-2025-041' && row.status === 'Published')
        const average = studentResults.length ? studentResults.reduce((sum, row) => sum + row.total, 0) / studentResults.length : 84
        const studentAttendance = attendance as Array<{ student_id: string; status: string }>
        const records = studentAttendance.filter((row) => row.student_id === 'NA-2025-041')
        const present = records.filter((row) => row.status === 'Present').length
        const attendanceRate = records.length ? `${Math.round((present / records.length) * 100)}%` : '96%'
        const fee = (fees as Array<{ student_id: string; amount: number }>).find((row) => row.student_id === 'NA-2025-041')
        const paid = (payments as Array<{ student_id: string; amount: number; status: string }>).filter((row) => row.student_id === 'NA-2025-041' && row.status === 'Paid').reduce((sum, row) => sum + row.amount, 0)
        setLiveSummary({ attendance: attendanceRate, feeBalance: Math.max(0, (fee?.amount ?? 4000) - paid), average })
      } catch {}
    }
    void reconcile()
    const timer = window.setInterval(reconcile, 10000)
    return () => window.clearInterval(timer)
  }, [])

  const navigation: { label: Page; icon: typeof LayoutDashboard }[] = [
    { label: 'Dashboard', icon: LayoutDashboard }, { label: 'My timetable', icon: CalendarDays },
    { label: 'Results', icon: ClipboardCheck }, { label: 'Fees', icon: WalletCards },
    { label: 'Announcements', icon: Megaphone }, { label: 'Library', icon: Library },
    { label: 'Learning Hub', icon: BookOpen },
    { label: 'Profile', icon: UserRound },
  ]

  function navigate(nextPage: Page) {
    setPage(nextPage)
    setMobileOpen(false)
  }

  return (
    <div className="student-app">
      <aside className={`student-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="student-brand"><div className="student-brand-mark"><GraduationCap size={24}/></div><div><strong>SCOLVIX</strong><small>Student Portal</small></div></div>
        <button className="student-mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18}/></button>
        <div className="student-nav-label">MY SCHOOL</div>
        <nav className="student-nav" aria-label="Student navigation">
          {navigation.map(({ label, icon: Icon }) => <button key={label} className={page === label ? 'active' : ''} onClick={() => navigate(label)}><Icon size={18}/><span>{label}</span>{label === 'Announcements' && <i>3</i>}</button>)}
        </nav>
        <div className="student-sidebar-bottom"><button onClick={() => setNotice('Support request opened')}><CircleHelp size={17}/><span>Need help?</span></button><button onClick={() => setNotice('Contact: +233 302 000 100')}><Bell size={17}/><span>Contact support</span></button></div>
      </aside>
      {mobileOpen && <button className="student-sidebar-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>} 

      <main className="student-main">
        <header className="student-topbar">
          <button className="student-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
          <div className="student-search"><Search size={16}/><input placeholder="Search classes, results or announcements..."/></div>
          <div className="student-top-actions"><button className="student-notification" aria-label="Notifications" onClick={() => navigate('Announcements')}><Bell size={19}/><i>3</i></button><button className="student-profile-button" onClick={() => navigate('Profile')}><div>{studentName.split(' ').map((part) => part[0]).join('').slice(0,2)}</div><span><strong>{studentName}</strong><small>Grade 7 · NA-2025-041</small></span><ChevronDown size={15}/></button></div>
        </header>

        <div className="student-content">
          {page === 'Dashboard' && <Dashboard navigate={navigate} summary={liveSummary} />}
          {page === 'My timetable' && <Timetable />}
          {page === 'Results' && <Results />}
          {page === 'Fees' && <Fees />}
          {page === 'Announcements' && <Announcements />}
          {page === 'Library' && <LibraryView />}
          {page === 'Learning Hub' && <LearningHub />}
          {page === 'Profile' && <Profile />}
        </div>
      </main>
      {notice && <div className="student-toast"><span><ClipboardCheck size={15}/></span>{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}><X size={14}/></button></div>}
    </div>
  )
}

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="student-page-heading"><div><div className="student-eyebrow"><span/> NORTHFIELD ACADEMY <b>/</b> 2025–2026</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}

function Dashboard({ navigate, summary }: { navigate: (page: Page) => void; summary: { attendance: string; feeBalance: number; average: number } }) {
  return <>
    <PageHeading title="Good morning, Abena" subtitle="Thursday, 12 March · Term 2" action={<button className="student-secondary"><CalendarDays size={15}/> Academic year 2025/2026</button>}/>
    <section className="student-metrics">
      <Metric label="Class position" value="4th" detail="Out of 30 students" tone="blue" icon={<TrophyIcon/>}/>
      <Metric label="Average score" value={`${summary.average.toFixed(1)}%`} detail="Live published result" tone="green" icon={<ClipboardCheck size={20}/>}/>
      <Metric label="Attendance" value={summary.attendance} detail="Live attendance record" tone="violet" icon={<CalendarDays size={20}/>}/>
      <Metric label="Fee balance" value={`GH¢${summary.feeBalance}`} detail="Due 31 March" tone="amber" icon={<WalletCards size={20}/>}/>
    </section>

    <section className="student-dashboard-grid">
      <div className="student-panel progress-panel"><div className="student-panel-heading"><div><h2>Academic progress</h2><p>Your performance across the term</p></div><button onClick={() => navigate('Results')}>View results <ChevronRight size={14}/></button></div><div className="student-progress-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={progress} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><defs><linearGradient id="studentProgress" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f7865" stopOpacity=".18"/><stop offset="1" stopColor="#2f7865" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#edf1f6" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:'#8794a6',fontSize:9 }}/><YAxis domain={[60,100]} axisLine={false} tickLine={false} tick={{ fill:'#8794a6',fontSize:9 }}/><Tooltip/><Area type="monotone" dataKey="score" stroke="#2f7865" strokeWidth={2.5} fill="url(#studentProgress)"/></AreaChart></ResponsiveContainer></div></div>

      <div className="student-panel today-panel"><div className="student-panel-heading"><div><h2>Today's classes</h2><p>Thursday, 12 March</p></div><button onClick={() => navigate('My timetable')}>Full timetable <ChevronRight size={14}/></button></div><div className="today-list">{schedule.map((item)=><div className="today-row" key={item.time}><time>{item.time}</time><i className={item.tone}/><div><strong>{item.subject}</strong><small>{item.room}</small></div></div>)}</div></div>
    </section>

    <section className="student-bottom-grid"><div className="student-panel next-class"><div className="student-panel-heading"><div><h2>Next class</h2><p>In 28 minutes</p></div></div><div className="next-class-body"><div className="subject-icon"><BookOpen size={22}/></div><div><span>Mathematics</span><strong>Mr. B. Mensah</strong><small>Block B · Room 07 · 9:00 AM</small></div><button onClick={() => navigate('My timetable')}>View <ChevronRight size={14}/></button></div></div>
      <div className="student-panel announcement-preview"><div className="student-panel-heading"><div><h2>Latest announcement</h2><p>From your school</p></div><button onClick={() => navigate('Announcements')}>View all <ChevronRight size={14}/></button></div><div className="announcement-preview-body"><div className="announcement-bell"><Megaphone size={18}/></div><div><strong>PTA meeting this Friday</strong><p>Parents are invited to the term 2 stakeholder meeting at 10:00 AM.</p><small>Today · Administration</small></div></div></div>
    </section>
  </>
}

function Metric({ label, value, detail, tone, icon }: { label:string; value:string; detail:string; tone:string; icon:React.ReactNode }) {
  return <article className="student-metric"><div className={`student-metric-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>
}
function TrophyIcon(){return <span className="trophy-symbol">★</span>}

function Timetable(){
  const days=['Monday','Tuesday','Wednesday','Thursday','Friday']
  const subjects=['English','Mathematics','Science','Social Studies','French','Library']
  return <><PageHeading title="My timetable" subtitle="Your class schedule for Term 2." action={<button className="student-secondary"><Download size={15}/> Download timetable</button>}/><section className="student-panel timetable-panel"><div className="week-header"><button>‹</button><strong>10–14 March 2026</strong><button>›</button></div><div className="student-timetable"><div className="timetable-head">Time</div>{days.map(day=><div className="timetable-head" key={day}>{day}</div>)}{['8:00','9:00','10:00','11:00','12:00','1:00'].map((time,row)=><div className="timetable-row" key={time}><div className="time-cell">{time}</div>{subjects.slice(row,row+5).map((subject,index)=><div className="timetable-slot" key={`${time}-${subject}`}><strong>{time==='11:00'?'Break':subject}</strong>{time==='11:00'?null:<small>{['A12','B07','Lab 2','A05','F02'][index]}</small>}</div>)}</div>)}</div></section></>
}

function Results(){
  const [selectedYear, setSelectedYear] = useState('2025/2026')
  const [selectedTerm, setSelectedTerm] = useState('Term 2')
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false)
  const periodKey = `${selectedYear}-${selectedTerm}`
  const report = resultsByPeriod[periodKey]
  const periodResults = report.subjects

  function addReportPage(pdf: jsPDF, reportData: typeof report) {
    pdf.setFillColor(16, 37, 76)
    pdf.rect(0, 0, 210, 34, 'F')
    pdf.setTextColor(255, 255, 255)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(18)
    pdf.text('NORTHFIELD ACADEMY', 105, 15, { align: 'center' })
    pdf.setFontSize(11)
    pdf.text(`${reportData.term} Student Report Card`, 105, 24, { align: 'center' })

    pdf.setTextColor(28, 48, 79)
    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Student Information', 16, 46)
    pdf.setFont('helvetica', 'normal')
    pdf.text('Name: Abena Amankwah', 16, 54)
    pdf.text('Student ID: NA-2025-041', 16, 61)
    pdf.text('Class: Grade 7', 16, 68)
    pdf.text(`Academic year: ${reportData.year}`, 16, 75)

    pdf.setFillColor(237, 244, 255)
    pdf.roundedRect(118, 48, 76, 31, 3, 3, 'F')
    pdf.setFont('helvetica', 'bold')
    pdf.text('OVERALL PERFORMANCE', 156, 56, { align: 'center' })
    pdf.setFontSize(15)
    pdf.text(reportData.average, 156, 66, { align: 'center' })
    pdf.setFontSize(9)
    pdf.text(`Position: ${reportData.position}  |  Attendance: ${reportData.attendance}`, 156, 74, { align: 'center' })

    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Subject Results', 16, 91)
    pdf.setFillColor(16, 37, 76)
    pdf.rect(16, 96, 178, 9, 'F')
    pdf.setTextColor(255, 255, 255)
    pdf.text('Subject', 19, 102)
    pdf.text('Score', 119, 102)
    pdf.text('Grade', 142, 102)
    pdf.text('Remark', 165, 102)

    pdf.setTextColor(42, 61, 86)
    pdf.setFont('helvetica', 'normal')
    let y = 112
    reportData.subjects.forEach(([subject, score, grade, remark]) => {
      pdf.text(String(subject), 19, y)
      pdf.text(score === 0 ? '-' : `${score}%`, 119, y)
      pdf.text(String(grade), 142, y)
      pdf.text(String(remark), 165, y)
      pdf.setDrawColor(225, 232, 241)
      pdf.line(16, y + 3, 194, y + 3)
      y += 12
    })

    pdf.setFillColor(244, 248, 252)
    pdf.roundedRect(16, 188, 178, 25, 3, 3, 'F')
    pdf.setTextColor(28, 48, 79)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Class teacher remark', 20, 196)
    pdf.setFont('helvetica', 'normal')
    pdf.text('Abena is performing consistently and shows excellent commitment to learning.', 20, 204)
  }

  function downloadReportCard(mode: 'current' | 'all') {
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

    if (mode === 'current') {
      addReportPage(pdf, report)
      pdf.save(`Abena-Amankwah-${report.year.replace('/', '-')}-${report.term.replace(' ', '-')}-Report-Card.pdf`)
      setDownloadMenuOpen(false)
      return
    }

    const publishedReports = Object.entries(resultsByPeriod)
      .map(([, reportData]) => reportData)
      .filter((reportData) => !(reportData.year === '2025/2026' && reportData.term === 'Term 3'))

    publishedReports.forEach((reportData, index) => {
      if (index > 0) pdf.addPage()
      addReportPage(pdf, reportData)
    })

    pdf.save('Abena-Amankwah-All-Published-Reports.pdf')
    setDownloadMenuOpen(false)
  }

  const highest = periodResults.filter((entry) => Number(entry[1]) > 0).sort((a, b) => Number(b[1]) - Number(a[1]))[0]

  return <>
    <PageHeading title="Results" subtitle="View current and previous academic report cards." action={<div className="report-download-wrap"><button className="student-primary" onClick={() => setDownloadMenuOpen((open) => !open)} aria-expanded={downloadMenuOpen}><Download size={15}/> Download report card</button>{downloadMenuOpen && <div className="report-download-menu"><button onClick={() => downloadReportCard('current')}><span className="download-option-icon"><Download size={16}/></span><span><strong>Download current report</strong><small>{report.year} · {report.term}</small></span></button><button onClick={() => downloadReportCard('all')}><span className="download-option-icon"><ClipboardCheck size={16}/></span><span><strong>Download all reports</strong><small>Published academic reports</small></span></button></div>}</div>}/>
    <section className="results-period-bar">
      <label>Academic year<select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)}><option>2025/2026</option><option>2024/2025</option></select></label>
      <label>Term<select value={selectedTerm} onChange={(event) => setSelectedTerm(event.target.value)}><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label>
      <div className="period-status"><span>Report status</span><strong>{selectedTerm === 'Term 3' && selectedYear === '2025/2026' ? 'Awaiting release' : 'Published'}</strong></div>
    </section>
    <section className="student-panel results-panel">
      <div className="result-summary"><div><span>Overall average</span><strong>{report.average}</strong><small>Class position: {report.position}</small></div><div><span>Highest score</span><strong>{highest ? `${highest[1]}%` : '-'}</strong><small>{highest ? String(highest[0]) : 'No result'}</small></div><div><span>Attendance</span><strong>{report.attendance}</strong><small>{report.attendance === '96%' ? 'Excellent' : 'Recorded'}</small></div></div>
      <div className="table-wrap"><table className="student-table"><thead><tr><th>SUBJECT</th><th>SCORE</th><th>GRADE</th><th>REMARK</th><th>TEACHER</th></tr></thead><tbody>{periodResults.map(([subject,score,grade,remark])=><tr key={String(subject)}><td><strong>{subject}</strong></td><td><div className="score-cell"><strong>{score === 0 ? '-' : `${score}%`}</strong>{score > 0 && <span><i style={{width:`${score}%`}}/></span>}</div></td><td><span className="grade-pill">{grade}</span></td><td>{remark}</td><td>{subject==='Mathematics'?'Mr. B. Mensah':subject==='English Language'?'Mrs. A. Owusu':'Class Teacher'}</td></tr>)}</tbody></table></div>
    </section>
  </>
}

function Fees(){
  return <><PageHeading title="Fees & Payments" subtitle="View balances and payment history." action={<button className="student-primary"><CreditCard size={15}/> Make payment</button>}/><section className="fee-overview"><div><span>Amount paid</span><strong>GH¢3,200</strong><small>80% of annual fees</small></div><div><span>Outstanding balance</span><strong className="fee-warning">GH¢800</strong><small>Due 31 March 2026</small></div></section><section className="student-panel payment-history"><div className="student-panel-heading"><div><h2>Payment history</h2><p>Recent transactions</p></div></div><div className="history-list"><div><span>12 Mar 2026</span><strong>GH¢1,600</strong><small>Mobile money · Receipt EC-2041</small></div><div><span>18 Sep 2025</span><strong>GH¢1,600</strong><small>Cash · Receipt EC-1882</small></div></div></section></>
}

function Announcements(){
  const notices=[['PTA meeting this Friday','Parents and guardians are invited to the term 2 stakeholder meeting at 10:00 AM.','Today','Administration'],['Inter-house sports update','Sports registration closes on Wednesday. Visit the sports office to register.','10 Mar','Sports Department'],['Mid-term break notice','Students return to school on Monday, 23 March.','08 Mar','Administration']]
  return <><PageHeading title="Announcements" subtitle="Important notices from your school and teachers."/><section className="student-announcements">{notices.map(([title,text,time,source])=><article className="student-panel" key={title}><div className="notice-icon"><Megaphone size={18}/></div><div><span>{source} · {time}</span><h2>{title}</h2><p>{text}</p></div><ChevronRight size={16}/></article>)}</section></>
}

function LibraryView(){
  const books=[['Mathematics for Junior High','Textbook','Available'],['Integrated Science Practice','Revision guide','Available'],['Modern English Grammar','Course book','On loan']]
  return <><PageHeading title="Library" subtitle="Search books and track borrowed resources."/><section className="student-panel library-panel"><div className="management-toolbar"><strong>6 resources assigned</strong><div className="student-inline-search"><Search size={14}/><input placeholder="Search library"/></div></div><div className="library-list">{books.map(([title,type,status])=><div key={title}><div className="book-icon"><BookOpen size={18}/></div><div><strong>{title}</strong><small>{type}</small></div><span className={status==='Available'?'available':'loaned'}>{status}</span></div>)}</div></section></>
}

function LearningHub(){
  const [subject, setSubject] = useState('All subjects')

  const subjectTopics: Record<string, { title: string; detail: string; tone: string; progress: number; minutes: number; lesson: string[]; quiz: { question: string; options: string[]; answer: number }[] }[]> = {
    'Mathematics': [
      { title: 'Fractions and decimals', detail: 'Convert, compare and calculate with fractions and decimals.', tone: 'blue', progress: 75, minutes: 18, lesson: ['A fraction shows a part of a whole. The top number is the numerator and the bottom number is the denominator.', 'To convert a fraction to a decimal, divide the numerator by the denominator.', 'Example: 1/2 = 1 ÷ 2 = 0.5.'], quiz: [{ question: 'What is 1/2 as a decimal?', options: ['0.2','0.5','0.25','1.2'], answer: 1 },{ question: 'Which fraction is equivalent to 2/4?', options: ['1/4','1/2','3/4','2/3'], answer: 1 },{ question: 'Which fraction is largest?', options: ['1/4','1/2','1/8','1/10'], answer: 1 }] },
      { title: 'Linear equations', detail: 'Solve simple equations using inverse operations.', tone: 'blue', progress: 45, minutes: 20, lesson: ['An equation has an equal sign and can contain an unknown value.', 'Use inverse operations to isolate the unknown. Addition is undone by subtraction and multiplication by division.', 'Example: x + 4 = 10, therefore x = 6.'], quiz: [{ question: 'Solve x + 5 = 12.', options: ['5','6','7','17'], answer: 2 },{ question: 'Solve 3x = 15.', options: ['3','5','12','18'], answer: 1 },{ question: 'Solve x - 4 = 9.', options: ['5','13','14','36'], answer: 1 }] },
      { title: 'Angles and shapes', detail: 'Identify angle types and properties of plane shapes.', tone: 'blue', progress: 30, minutes: 16, lesson: ['An angle is formed where two lines meet.', 'Angles on a straight line add up to 180 degrees.', 'The angles in a triangle add up to 180 degrees.'], quiz: [{ question: 'Angles on a straight line add to:', options: ['90°','180°','270°','360°'], answer: 1 },{ question: 'A right angle measures:', options: ['45°','60°','90°','180°'], answer: 2 },{ question: 'Angles in a triangle add to:', options: ['90°','180°','270°','360°'], answer: 1 }] },
    ],
    'English Language': [
      { title: 'Comprehension techniques', detail: 'Identify main ideas and supporting details.', tone: 'violet', progress: 60, minutes: 14, lesson: ['Comprehension means understanding and explaining a written passage.', 'The main idea is the central point of a paragraph.', 'Supporting details explain, describe or prove the main idea.'], quiz: [{ question: 'Which is the main idea of a passage?', options: ['A minor detail','The central point','The final word','The writer’s name'], answer: 1 },{ question: 'Supporting details usually:', options: ['Explain the main idea','Change the topic','End the story','Rename the author'], answer: 0 },{ question: 'A word with a similar meaning is a:', options: ['Antonym','Synonym','Prefix','Suffix'], answer: 1 }] },
      { title: 'Parts of speech', detail: 'Recognise nouns, verbs, adjectives and adverbs.', tone: 'violet', progress: 55, minutes: 12, lesson: ['A noun names a person, place, animal or thing.', 'A verb shows action or a state of being.', 'An adjective describes a noun and an adverb gives more information about a verb.'], quiz: [{ question: 'Which word is a noun in: “Ama reads a book”?', options: ['reads','Ama','a','The sentence has no noun'], answer: 1 },{ question: 'Which word is a verb in: “The boys run quickly”?', options: ['boys','run','quickly','The'], answer: 1 },{ question: 'Which word is an adjective in: “A red apple”?', options: ['apple','red','a','both'], answer: 1 }] },
      { title: 'Essay writing', detail: 'Plan and write clear paragraphs and compositions.', tone: 'violet', progress: 35, minutes: 25, lesson: ['Good writing begins with a clear plan.', 'An essay has an introduction, body paragraphs and a conclusion.', 'Use complete sentences and transition words to connect ideas.'], quiz: [{ question: 'The opening section of an essay is the:', options: ['Conclusion','Introduction','Title','Reference'], answer: 1 },{ question: 'A useful transition word is:', options: ['Therefore','Blue','Quickly','Behind'], answer: 0 },{ question: 'A paragraph should focus on:', options: ['Every topic','One main idea','Only pictures','No sentence'], answer: 1 }] },
    ],
    'Integrated Science': [
      { title: 'The circulatory system', detail: 'Explore the heart, blood vessels and blood.', tone: 'green', progress: 40, minutes: 22, lesson: ['The circulatory system transports oxygen, nutrients and wastes.', 'The heart pumps blood through arteries, veins and capillaries.', 'Red blood cells carry oxygen and white blood cells help fight disease.'], quiz: [{ question: 'What pumps blood around the body?', options: ['Lungs','Heart','Liver','Kidney'], answer: 1 },{ question: 'Which vessels carry blood away from the heart?', options: ['Veins','Arteries','Capillaries','Tendons'], answer: 1 },{ question: 'Red blood cells mainly carry:', options: ['Food','Oxygen','Carbon','Water only'], answer: 1 }] },
      { title: 'Photosynthesis', detail: 'Learn how green plants make their own food.', tone: 'green', progress: 35, minutes: 18, lesson: ['Photosynthesis occurs mainly in the leaves of green plants.', 'Plants use sunlight, water and carbon dioxide.', 'Glucose and oxygen are produced during photosynthesis.'], quiz: [{ question: 'Photosynthesis mainly occurs in:', options: ['Roots','Flowers','Leaves','Seeds'], answer: 2 },{ question: 'Plants need sunlight, water and:', options: ['Carbon dioxide','Salt','Sand','Nitrogen gas'], answer: 0 },{ question: 'A product of photosynthesis is:', options: ['Oxygen','Smoke','Ash','Mercury'], answer: 0 }] },
      { title: 'Living and non-living things', detail: 'Compare the characteristics of living things.', tone: 'green', progress: 65, minutes: 15, lesson: ['Living things grow, reproduce and respond to changes.', 'They need food, water and air.', 'Non-living things do not carry out life processes.'], quiz: [{ question: 'Which is a life process?', options: ['Growth','Rusting','Melting','Breaking'], answer: 0 },{ question: 'Living things can:', options: ['Reproduce','Never change','Only sleep','Avoid energy'], answer: 0 },{ question: 'A stone is:', options: ['Living','Non-living','A plant','An animal'], answer: 1 }] },
    ],
    'Social Studies': [
      { title: 'Ghanaian institutions', detail: 'Understand civic responsibilities and institutions.', tone: 'amber', progress: 25, minutes: 16, lesson: ['Institutions are organised groups or systems that serve communities.', 'The government, judiciary and parliament support national life.', 'Citizens have rights and responsibilities.'], quiz: [{ question: 'Which institution makes laws?', options: ['Police','Parliament','Courts','Market'], answer: 1 },{ question: 'The judiciary mainly:', options: ['Enforces shopping','Interprets laws','Plants crops','Sells medicine'], answer: 1 },{ question: 'Civic responsibility includes:', options: ['Obeying laws','Damaging property','Ignoring safety','Avoiding duty'], answer: 0 }] },
      { title: 'Mapping Ghana', detail: 'Use maps, directions and scale symbols.', tone: 'amber', progress: 50, minutes: 14, lesson: ['Maps are drawings that represent places.', 'A map key explains symbols and colours.', 'The compass rose shows cardinal directions.'], quiz: [{ question: 'A map key explains:', options: ['Symbols','Weather only','Time','Population only'], answer: 0 },{ question: 'The four main directions are cardinal:', options: ['North, south, east, west','Up, down, left, right','Hot, cold, wet, dry','Red, blue, green, yellow'], answer: 0 },{ question: 'A map represents:', options: ['Places','Only people','Only animals','Only food'], answer: 0 }] },
      { title: 'Environmental stewardship', detail: 'Protect land, water and community resources.', tone: 'amber', progress: 20, minutes: 17, lesson: ['Environmental stewardship means caring for natural resources.', 'Reduce, reuse and recycle waste.', 'Planting trees helps prevent erosion and provides shade.'], quiz: [{ question: 'Which action protects the environment?', options: ['Littering','Planting trees','Wasting water','Burning waste'], answer: 1 },{ question: 'Reduce, reuse and:', options: ['Repeat','Recycle','Remove','Return'], answer: 1 },{ question: 'Trees help prevent:', options: ['Rain','Erosion','Wind','Clouds'], answer: 1 }] },
    ],
  }

  const [selectedTopic, setSelectedTopicState] = useState(subjectTopics['Mathematics'][0])
  const [quizOpen, setQuizOpen] = useState(false)
  const [lessonOpen, setLessonOpen] = useState(false)
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1])
  const [submitted, setSubmitted] = useState(false)

  const topics = subject === 'All subjects' ? Object.entries(subjectTopics).flatMap(([subjectName, items]) => items.map((item) => ({ ...item, subjectName }))) : subjectTopics[subject].map((item) => ({ ...item, subjectName: subject }))
  const questions = selectedTopic.quiz
  const score = answers.reduce((total, answer, index) => total + (answer === questions[index].answer ? 1 : 0), 0)

  function openTopic(topic: typeof selectedTopic & { subjectName?: string }) {
    setSelectedTopicState(topic)
    setAnswers([-1, -1, -1])
    setSubmitted(false)
  }
  function openQuiz() { setAnswers([-1, -1, -1]); setSubmitted(false); setQuizOpen(true) }

  return <>
    <PageHeading title="Learning Hub" subtitle="Grade 7 subjects, topics, lessons and quizzes." action={<button className="student-primary" onClick={openQuiz}><ClipboardCheck size={15}/> Start selected quiz</button>}/>
    <section className="learning-summary"><div><span>Lessons completed</span><strong>8</strong><small>of 24 Grade 7 lessons</small></div><div><span>Average quiz score</span><strong>82%</strong><small>Across 6 attempts</small></div><div><span>Learning streak</span><strong>5 days</strong><small>Keep it going</small></div></section>
    <section className="learning-toolbar"><div className="learning-tabs">{['All subjects','Mathematics','English Language','Integrated Science','Social Studies'].map((name)=><button key={name} className={subject===name?'active':''} onClick={()=>setSubject(name)}>{name}</button>)}</div></section>
    <section className="learning-grid">{topics.map((topic)=><article className="student-panel lesson-card" key={`${topic.subjectName}-${topic.title}`}><div className={`lesson-icon ${topic.tone}`}><BookOpen size={19}/></div><span className="lesson-subject">{topic.subjectName}</span><h2>{topic.title}</h2><p>{topic.detail}</p><div className="lesson-meta"><span>{topic.minutes} min lesson · {topic.quiz.length} quiz questions</span><strong>{topic.progress}%</strong></div><div className="lesson-progress"><i style={{width:`${topic.progress}%`}}/></div><div className="lesson-card-actions"><button className="student-secondary" onClick={()=>{openTopic(topic);setLessonOpen(true)}}>Open lesson</button><button className="student-primary" onClick={()=>{openTopic(topic);openQuiz()}}>Take quiz</button></div></article>)}</section>

    {lessonOpen && <div className="learning-modal-backdrop" onMouseDown={(event)=>{if(event.target===event.currentTarget)setLessonOpen(false)}}><section className="learning-modal lesson-modal"><div className="learning-modal-header"><div><span><BookOpen size={18}/></span><div><h2>{selectedTopic.title}</h2><p>{selectedTopic.minutes} minute lesson · Grade 7</p></div></div><button aria-label="Close lesson" onClick={()=>setLessonOpen(false)}><X size={18}/></button></div><div className="lesson-content"><p>{selectedTopic.detail}</p>{selectedTopic.lesson.map((paragraph)=><p key={paragraph}>{paragraph}</p>)}</div><div className="learning-modal-footer"><span>Topic: {selectedTopic.title}</span><button className="student-secondary" onClick={()=>setLessonOpen(false)}>Close</button><button className="student-primary" onClick={()=>{setLessonOpen(false);openQuiz()}}>Take topic quiz</button></div></section></div>}

    {quizOpen && <div className="learning-modal-backdrop" onMouseDown={(event)=>{if(event.target===event.currentTarget)setQuizOpen(false)}}><section className="learning-modal"><div className="learning-modal-header"><div><span><ClipboardCheck size={18}/></span><div><h2>{selectedTopic.title} Quiz</h2><p>{questions.length} questions · 5 minutes</p></div></div><button aria-label="Close quiz" onClick={()=>setQuizOpen(false)}><X size={18}/></button></div><div className="quiz-body">{questions.map((item,index)=><div className="quiz-question" key={item.question}><strong>{index+1}. {item.question}</strong><div className="quiz-options">{item.options.map((option,optionIndex)=><button key={option} className={answers[index]===optionIndex?'selected':''} onClick={()=>{if(!submitted)setAnswers((current)=>current.map((answer,answerIndex)=>answerIndex===index?optionIndex:answer))}}>{option}</button>)}</div>{submitted && <small className={answers[index]===item.answer?'correct':'incorrect'}>{answers[index]===item.answer?'Correct':'Review this topic'}</small>}</div>)}</div><div className="learning-modal-footer">{submitted ? <strong className="quiz-score">Score: {score}/{questions.length}</strong> : <span>Select one answer for each question</span>}<button className="student-secondary" onClick={()=>setQuizOpen(false)}>Close</button><button className="student-primary" onClick={()=>submitted?setSubmitted(false):setSubmitted(true)}>{submitted?'Try again':'Submit quiz'}</button></div></section></div>}
  </>
}

function Profile(){
  return <><PageHeading title="My profile" subtitle="Personal, academic and guardian information."/><section className="profile-grid"><div className="student-panel profile-card"><div className="large-avatar">AA</div><h2>Abena Amankwah</h2><p>Grade 7 · NA-2025-041</p><span className="active-student">Active student</span></div><div className="student-panel profile-details"><h2>Student information</h2><div><span>Date of birth</span><strong>18 June 2014</strong></div><div><span>Gender</span><strong>Female</strong></div><div><span>Guardian</span><strong>Mrs. Rose Amankwah</strong></div><div><span>Guardian phone</span><strong>+233 24 448 9210</strong></div><div><span>Home address</span><strong>13 Liberation Road, Accra</strong></div></div></section></>
}

export default App
