import { useEffect, useRef, useState } from 'react'
import {
  BarChart3, Bell, ChevronRight, Copy, CreditCard, IndianRupee, Languages,
  LayoutDashboard, Mic, Plus, ReceiptText, Search, Settings as SettingsIcon, Store,
  UserRound, Users, Volume2, X, Check, Clock3, Send, Smartphone,
  TrendingUp, ArrowLeft, CircleUserRound
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import './App.css'

type View = 'landing' | 'signin' | 'onboarding' | 'dashboard' | 'customers' | 'dues' | 'transactions' | 'analytics' | 'settings'
type Language = 'EN' | 'हिंदी' | 'मराठी'
type Status = 'PAID' | 'DUE'

interface ActiveRecording {
  stream: MediaStream
  context: AudioContext
  source: MediaStreamAudioSourceNode
  processor: ScriptProcessorNode
  mute: GainNode
  chunks: Float32Array[]
  sampleRate: number
  timeout?: number
}

interface Customer {
  id: number
  name: string
  mobile: string
  balance: number
  dueDate: string
}

interface Transaction {
  id: number
  customerId: number
  customer: string
  items: string
  amount: number
  status: Status
  date: string
  time: string
  dueDate?: string
}

interface ShopProfile {
  ownerName: string
  mobile: string
  shopName: string
  voicePreference: 'Female' | 'Male'
}

const emptyProfile: ShopProfile = {
  ownerName: '',
  mobile: '',
  shopName: '',
  voicePreference: 'Female',
}

function normalizeIndianMobile(value: string) {
  return value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
}

function validateShopProfile(profile: Pick<ShopProfile, 'ownerName' | 'mobile' | 'shopName'>) {
  if (profile.ownerName.trim().length < 2) return 'Enter your name (at least 2 characters).'
  if (!/^[6-9]\d{9}$/.test(normalizeIndianMobile(profile.mobile))) return 'Enter a valid 10-digit Indian mobile number.'
  if (profile.shopName.trim().length < 2) return 'Enter your shop name (at least 2 characters).'
  return ''
}

const seedCustomers: Customer[] = [
  { id: 1, name: 'Rajesh Singh', mobile: '98765 43210', balance: 390, dueDate: '28 Nov' },
  { id: 2, name: 'Amit Sharma', mobile: '98220 11568', balance: 110, dueDate: '26 Nov' },
  { id: 3, name: 'Ramesh Patel', mobile: '97654 32109', balance: 450, dueDate: '27 Nov' },
  { id: 4, name: 'Suresh Kumar', mobile: '98111 22445', balance: 220, dueDate: '26 Nov' },
  { id: 5, name: 'Priya Deshmukh', mobile: '90040 33221', balance: 180, dueDate: '30 Nov' },
  { id: 6, name: 'Sunita Verma', mobile: '98900 11223', balance: 90, dueDate: '29 Nov' },
  { id: 7, name: 'Rahul Gupta', mobile: '98777 66554', balance: 320, dueDate: '2 Dec' },
  { id: 8, name: 'Mahesh Yadav', mobile: '97001 22334', balance: 75, dueDate: '26 Nov' },
  { id: 9, name: 'Anil Shah', mobile: '99220 77881', balance: 640, dueDate: '4 Dec' },
  { id: 10, name: 'Kavita Joshi', mobile: '98881 44556', balance: 0, dueDate: '' },
]

const seedTransactions: Transaction[] = [
  { id: 101, customerId: 1, customer: 'Rajesh Singh', items: '1 kg Rice + 2 kg Sugar', amount: 180, status: 'DUE', date: '26 Nov', time: '11:48 AM', dueDate: '28 Nov' },
  { id: 102, customerId: 2, customer: 'Amit Sharma', items: '2 kg Wheat flour', amount: 110, status: 'PAID', date: '26 Nov', time: '11:32 AM' },
  { id: 103, customerId: 3, customer: 'Ramesh Patel', items: '5 kg Rice', amount: 450, status: 'DUE', date: '26 Nov', time: '10:54 AM', dueDate: '27 Nov' },
  { id: 104, customerId: 4, customer: 'Suresh Kumar', items: '1 litre Oil + 1 kg Dal', amount: 220, status: 'DUE', date: '26 Nov', time: '10:18 AM', dueDate: '26 Nov' },
  { id: 105, customerId: 5, customer: 'Priya Deshmukh', items: '1 litre Milk + Biscuits', amount: 180, status: 'PAID', date: '26 Nov', time: '9:42 AM' },
]

const translations: Record<Language, Record<string, string>> = {
  EN: {
    dashboard: 'Dashboard', customers: 'Customers', dues: 'Pending Udhaar', transactions: 'Transactions',
    analytics: 'Analytics', settings: 'Settings', sales: "Today's Sales", collected: 'Collected',
    pending: 'Pending Udhaar', duesCustomers: 'Customers with Dues', recent: 'Recent Khata Entries',
    assistant: 'Your Shop Assistant', all: 'All', paid: 'Paid', due: 'Due', today: 'Today',
  },
  'हिंदी': {
    dashboard: 'डैशबोर्ड', customers: 'ग्राहक', dues: 'बाकी उधार', transactions: 'लेन-देन',
    analytics: 'एनालिटिक्स', settings: 'सेटिंग्स', sales: 'आज की बिक्री', collected: 'प्राप्त भुगतान',
    pending: 'बाकी उधार', duesCustomers: 'उधार वाले ग्राहक', recent: 'हाल की एंट्री',
    assistant: 'आपका दुकान सहायक', all: 'सभी', paid: 'भुगतान हो गया', due: 'बाकी है', today: 'आज',
  },
  'मराठी': {
    dashboard: 'डॅशबोर्ड', customers: 'ग्राहक', dues: 'बाकी उधार', transactions: 'व्यवहार',
    analytics: 'विश्लेषण', settings: 'सेटिंग्ज', sales: 'आजची विक्री', collected: 'जमा रक्कम',
    pending: 'बाकी उधार', duesCustomers: 'उधारीचे ग्राहक', recent: 'अलीकडच्या नोंदी',
    assistant: 'तुमचा दुकान सहायक', all: 'सर्व', paid: 'भरलेले', due: 'बाकी', today: 'आज',
  },
}

const dateLocales: Record<Language, string> = { EN: 'en-IN', 'हिंदी': 'hi-IN', 'मराठी': 'mr-IN' }
const appDate = new Date()

function formatDate(date: Date, language: Language, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(dateLocales[language], options).format(date)
}

function formatToday(language: Language, options: Intl.DateTimeFormatOptions) {
  return formatDate(appDate, language, options)
}

function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date)
}

function dateInputValue(daysFromToday = 0) {
  const date = new Date(appDate)
  date.setDate(date.getDate() + daysFromToday)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatDateInput(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return formatShortDate(new Date(year, month - 1, day))
}

function getDueDateOffset(value: string) {
  const match = value.match(/^(\d{1,2})\s+([A-Za-z]{3})$/)
  if (!match) return null
  const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(match[2].toLowerCase())
  const day = Number(match[1])
  if (month < 0 || day < 1 || day > 31) return null

  const today = appDate
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  let year = today.getFullYear()
  let dueUtc = Date.UTC(year, month, day)
  const difference = dueUtc - todayUtc
  if (difference < -183 * 86400000) year++
  else if (difference > 183 * 86400000) year--
  dueUtc = Date.UTC(year, month, day)

  const dueDate = new Date(dueUtc)
  if (dueDate.getUTCMonth() !== month || dueDate.getUTCDate() !== day) return null
  return Math.round((dueUtc - todayUtc) / 86400000)
}

function usePersistent<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) as T : initial
    } catch {
      return initial
    }
  })
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)) }, [key, value])
  return [value, setValue] as const
}

function App() {
  const [view, setView] = useState<View>('landing')
  const [language, setLanguage] = usePersistent<Language>('ds-language', 'EN')
  const [customers, setCustomers] = usePersistent<Customer[]>('ds-customers', seedCustomers)
  const [transactions, setTransactions] = usePersistent<Transaction[]>('ds-transactions', seedTransactions)
  const [profile, setProfile] = usePersistent<ShopProfile>('ds-profile', emptyProfile)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [modal, setModal] = useState<'add' | 'payment' | 'reminder' | 'upi' | 'confirm' | null>(null)
  const [toast, setToast] = useState('')
  const t = translations[language]

  const navigate = (next: View) => { setView(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }

  const addTransaction = (transaction: Omit<Transaction, 'id'>) => {
    setTransactions(prev => [{ ...transaction, id: Date.now() }, ...prev])
  }

  const clearDues = (customer: Customer) => {
    setCustomers(prev => prev.map(c => c.id === customer.id ? { ...c, balance: 0, dueDate: '' } : c))
    setTransactions(prev => prev.map(tx => tx.customerId === customer.id && tx.status === 'DUE' ? { ...tx, status: 'PAID' as Status } : tx))
    notify(`${customer.name} का पूरा उधार चुका दिया गया`)
  }

  if (view === 'landing') return <Landing language={language} setLanguage={setLanguage} navigate={navigate} />
  if (view === 'signin') return <SignIn profile={profile} navigate={navigate} onVerified={(nextProfile) => { setProfile(nextProfile); navigate('onboarding') }} />
  if (view === 'onboarding') return <Onboarding initialShopName={profile.shopName} initialVoicePreference={profile.voicePreference} onFinish={(shopName, voicePreference) => { setProfile(current => ({ ...current, shopName, voicePreference })); navigate('dashboard') }} language={language} setLanguage={setLanguage} />

  return (
    <div className="app-shell">
      <Sidebar view={view} navigate={navigate} t={t} ownerName={profile.ownerName} />
      <main className="main-area">
        <Topbar shopName={profile.shopName || 'Your Shop'} language={language} setLanguage={setLanguage} navigate={navigate} />
        <div className="page-content">
          {view === 'dashboard' && (
            <Dashboard
              t={t} language={language} transactions={transactions} customers={customers}
              setSelectedCustomer={(c) => { setSelectedCustomer(c); setView('customers') }}
              openModal={setModal} navigate={navigate}
              addTransaction={addTransaction} setTransactions={setTransactions}
              setCustomers={setCustomers} notify={notify}
            />
          )}
          {view === 'customers' && <Customers t={t} customers={customers} transactions={transactions} selected={selectedCustomer} setSelected={setSelectedCustomer} openModal={setModal} />}
          {view === 'dues' && <Dues t={t} language={language} customers={customers} setSelected={(c) => { setSelectedCustomer(c); setView('customers') }} openReminder={(c) => { setSelectedCustomer(c); setModal('reminder') }} openUpi={(c) => { setSelectedCustomer(c); setModal('upi') }} />}
          {view === 'transactions' && <Transactions t={t} transactions={transactions} navigateCustomer={(id) => { setSelectedCustomer(customers.find(c => c.id === id) ?? null); setView('customers') }} />}
          {view === 'analytics' && <Analytics />}
          {view === 'settings' && <Settings profile={profile} setProfile={setProfile} language={language} setLanguage={setLanguage} onSave={(nextProfile) => { setProfile(nextProfile); notify('Shop profile saved') }} reset={() => { setCustomers(seedCustomers); setTransactions(seedTransactions); notify('Demo data restored') }} />}
        </div>
      </main>
      <MobileNav view={view} navigate={navigate} t={t} />
      {toast && <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="toast"><Check size={18} />{toast}</motion.div>}
      <AnimatePresence>
        {modal === 'add' && <QuickAdd onClose={() => setModal(null)} customers={customers} setCustomers={setCustomers} addTransaction={addTransaction} notify={notify} />}
        {modal === 'reminder' && selectedCustomer && <Reminder customer={selectedCustomer} onClose={() => setModal(null)} notify={notify} />}
        {modal === 'upi' && selectedCustomer && <Upi customer={selectedCustomer} onClose={() => setModal(null)} clearDues={clearDues} />}
        {modal === 'confirm' && selectedCustomer && <ConfirmClear customer={selectedCustomer} onClose={() => setModal(null)} clearDues={(c) => { clearDues(c); setModal(null) }} />}
        {modal === 'payment' && selectedCustomer && <Upi customer={selectedCustomer} onClose={() => setModal(null)} clearDues={clearDues} />}
      </AnimatePresence>
    </div>
  )
}

function Landing({ language, setLanguage, navigate }: { language: Language; setLanguage: (v: Language) => void; navigate: (v: View) => void }) {
  return <RedesignedLanding language={language} setLanguage={setLanguage} navigate={navigate} />
}

function RedesignedLanding({ language, setLanguage, navigate }: { language: Language; setLanguage: (v: Language) => void; navigate: (v: View) => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [activeTab, setActiveTab] = useState('Voice Khata')
  const [demoLanguage, setDemoLanguage] = useState<Language>('हिंदी')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollTo = (id: string) => {
    setMobileMenu(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const tabs = ['Voice Khata', 'Customer Ledger', 'Smart Dues', 'Payment Reminders']

  return (
    <div className="landing redesigned-landing">
      <header className={`landing-header ${scrolled ? 'is-scrolled' : ''}`}>
        <nav className="landing-nav" aria-label="Main navigation">
          <button className="brand" onClick={() => scrollTo('top')}><span className="brand-mark"><Store size={21} /></span>DukaanSaathi</button>
          <div className="nav-links">
            <button onClick={() => scrollTo('how')}>How it works</button>
            <button onClick={() => scrollTo('features')}>Features</button>
            <button onClick={() => scrollTo('languages')}>Languages</button>
            <button onClick={() => scrollTo('about')}>About</button>
          </div>
          <div className="nav-actions">
            <button className="language-button" onClick={() => setLanguage(language === 'EN' ? 'हिंदी' : 'EN')}><Languages size={16} /> {language}</button>
            <button className="text-button" onClick={() => navigate('signin')}>Sign in</button>
            <button className="primary-button small" onClick={() => navigate('signin')}>Get Started</button>
            <button className="mobile-menu-button" onClick={() => setMobileMenu(v => !v)} aria-label="Toggle navigation" aria-expanded={mobileMenu}>{mobileMenu ? <X size={20} /> : <LayoutDashboard size={20} />}</button>
          </div>
        </nav>
        <AnimatePresence>
          {mobileMenu && <motion.div className="mobile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            {[['how','How it works'],['features','Features'],['languages','Languages'],['about','About']].map(([id,label]) => <button key={id} onClick={() => scrollTo(id)}>{label}<ChevronRight size={16}/></button>)}
            <button onClick={() => navigate('signin')}>Sign in<ChevronRight size={16}/></button>
          </motion.div>}
        </AnimatePresence>
      </header>

      <main id="top">
        <section className="hero-section">
          <motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }}>
            <div className="eyebrow"><span>BUILT FOR INDIA'S KIRANA STORES</span></div>
            <h1>Ab Khata Likho Nahi.<br /><em>Bas Bol Do.</em></h1>
            <p>Your shop runs on trust. Your khata should run on your voice. Record sales, manage udhaar and track payments without putting down what you're doing.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => navigate('signin')}>Start for Free <ChevronRight size={18} /></button>
              <button className="secondary-button" onClick={() => scrollTo('hero-demo')}>Experience the Demo</button>
            </div>
            <div className="trust-row"><span><Check size={14} /> Simple enough for every shopkeeper</span></div>
          </motion.div>
          <HeroPreview />
        </section>

        <section className="voice-demo-section" id="hero-demo">
          <InteractiveVoiceDemo />
        </section>

        <section className="problem-section" id="how">
          <div className="section-heading"><span>THE EVERYDAY REALITY</span><h2>Running a shop is hard enough.<br />Remembering every udhaar shouldn't be.</h2></div>
          <div className="problem-grid">
            {[
              { n:'01', title:'The forgotten entry.', copy:'A purchase happens, but the notebook entry gets missed.', type:'receipt', Icon:ReceiptText },
              { n:'02', title:'The forgotten promise.', copy:'Customers promise to pay tomorrow, but every date is hard to remember.', type:'clock', Icon:Clock3 },
              { n:'03', title:'The lost time.', copy:'Shopkeepers spend precious time writing instead of serving customers.', type:'calendar', Icon:Store },
            ].map(item => <motion.article className="problem-card" key={item.n} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount:.25 }} whileHover={{y:-4}}>
              <div className={`problem-art ${item.type}`}><item.Icon size={52} strokeWidth={1.5}/><span className="problem-ink">Rajesh · ₹180</span></div>
              <span className="problem-number">{item.n}</span><h3>{item.title}</h3><p>{item.copy}</p>
            </motion.article>)}
          </div>
        </section>

        <section className="transformation-section" id="about">
          <div className="section-heading"><span>A FAMILIAR CHANGE</span><h2>From paper promises to a khata that remembers.</h2></div>
          <div className="transformation-grid">
            <motion.div className="paper-khata" initial={{ opacity:0,x:-20 }} whileInView={{opacity:1,x:0}} viewport={{once:true}}>
              <div className="notebook-binding"><span/><span/><span/><span/></div>
              <div className="paper-heading"><strong>Hamare Dukaan</strong><span>26 November</span></div>
              {[['Rajesh','180'],['Amit','110'],['Ramesh','450']].map(([name,amount]) => <div className="hand-row" key={name}><span>{name}</span><b>₹{amount}</b></div>)}
              <div className="paper-due">Ramesh—kal denge</div><span className="paper-label">Traditional paper khata</span>
            </motion.div>
            <div className="transform-arrow"><span/><ChevronRight size={22}/></div>
            <motion.div className="digital-khata" initial={{opacity:0,x:20}} whileInView={{opacity:1,x:0}} viewport={{once:true}}>
              <div className="digital-top"><span><Store size={14}/> Sharma Store</span><b>Today</b></div>
              <div className="digital-total"><span>Pending udhaar</span><strong>₹740</strong></div>
              {[['RS','Rajesh Singh','₹180','Due'],['AP','Amit Patel','₹110','Paid'],['RK','Ramesh Kumar','₹450','Due']].map(([initials,name,amount,status]) => <div className="digital-row" key={name}><i>{initials}</i><div><strong>{name}</strong><span>{status === 'Due' ? 'Due 4 Dec' : 'Payment received'}</span></div><b>{amount}</b><em className={status.toLowerCase()}>{status}</em></div>)}
              <span className="digital-label">DukaanSaathi digital khata</span>
            </motion.div>
          </div>
        </section>

        <section className="solution-section" id="features">
          <div className="section-heading light"><span>HOW IT WORKS</span><h2>Three steps. Zero typing.</h2></div>
          <div className="steps-row">
            {[
              { n:'01', title:'SPEAK', copy:'Simply tell your assistant what the customer purchased.', Icon:Mic },
              { n:'02', title:'RECORD', copy:'Your purchase, amount and payment status are recorded instantly.', Icon:ReceiptText },
              { n:'03', title:'TRACK', copy:'Know who paid, who owes and when they promised to pay.', Icon:TrendingUp },
            ].map(step => <motion.div className="step" key={step.n} initial={{opacity:0,y:16}} whileInView={{opacity:1,y:0}} viewport={{once:true}}><div className="step-icon"><step.Icon size={25}/></div><div><span>STEP {step.n}</span><h3>{step.title}</h3><p>{step.copy}</p></div></motion.div>)}
          </div>
        </section>

        <section className="showcase-section">
          <div className="showcase-heading"><span>ONE ASSISTANT. EVERYDAY WORK.</span><h2>Meet the new way to manage your dukaan.</h2></div>
          <div className="showcase-tabs" role="tablist" aria-label="Product features">{tabs.map(tab => <button role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'active' : ''} key={tab} onClick={() => setActiveTab(tab)}>{tab}</button>)}</div>
          <div className="showcase-panel">
            <AnimatePresence mode="wait">
              <motion.div className="showcase-copy" key={activeTab} initial={{opacity:0,x:-12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:12}}>
                <span>{activeTab === 'Voice Khata' ? 'SAY IT. SAVE IT.' : activeTab === 'Customer Ledger' ? 'EVERY CUSTOMER, ONE PLACE.' : activeTab === 'Smart Dues' ? 'NO MORE FORGOTTEN PROMISES' : 'COLLECT WITH EASE'}</span>
                <div className="showcase-icon">{activeTab === 'Voice Khata' ? <Mic/> : activeTab === 'Customer Ledger' ? <Users/> : activeTab === 'Smart Dues' ? <Clock3/> : <Send/>}</div>
                <h3>{activeTab === 'Voice Khata' ? 'Every entry starts with a sentence.' : activeTab === 'Customer Ledger' ? 'The whole relationship in one view.' : activeTab === 'Smart Dues' ? 'Know what is due, before it is overdue.' : 'A gentle reminder, ready to send.'}</h3>
                <p>{activeTab === 'Voice Khata' ? 'Purchase, payment or clearing of dues—your assistant understands the shop context.' : activeTab === 'Customer Ledger' ? 'See purchase history, paid amounts and current balance without searching pages.' : activeTab === 'Smart Dues' ? 'View dues by customer, due date and status in a clear daily list.' : 'Prepare a WhatsApp reminder or share a UPI payment request in a few taps.'}</p>
              </motion.div>
            </AnimatePresence>
            <AnimatePresence mode="wait">
              <motion.div className="showcase-ui" key={activeTab} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}}>
                {activeTab === 'Voice Khata' && <VoiceKhataPreview />}
                {activeTab === 'Customer Ledger' && <LedgerPreview />}
                {activeTab === 'Smart Dues' && <DuesPreview />}
                {activeTab === 'Payment Reminders' && <ReminderPreview />}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <section className="language-section" id="languages">
          <div className="language-copy"><span>YOUR LANGUAGE. YOUR COMFORT.</span><h2>Your language.<br />Your shop. Your comfort.</h2><p>Designed for India's linguistic diversity, from the first spoken entry to the final reminder.</p></div>
          <div className="language-demo">
            <div className="language-options" role="radiogroup" aria-label="Demo language">{(['EN','हिंदी','मराठी'] as Language[]).map(option => <button role="radio" aria-checked={demoLanguage === option} className={demoLanguage === option ? 'active' : ''} key={option} onClick={() => setDemoLanguage(option)}>{option === 'EN' ? 'English' : option}</button>)}</div>
            <div className="conversation-preview">
              <div className="conversation-line assistant-line"><span>DS</span><p>{demoLanguage === 'EN' ? "Rajesh's payment has been recorded." : demoLanguage === 'हिंदी' ? 'राजेश जी का भुगतान दर्ज कर दिया गया है।' : 'राजेशजींचे पैसे जमा झाले आहेत.'}</p></div>
              <div className="conversation-line user-line"><p>{demoLanguage === 'EN' ? 'Payment of 250 received' : demoLanguage === 'हिंदी' ? 'राजेश जी ने 250 दिए' : 'राजेशजींनी 250 दिले'}</p><span>R</span></div>
              <div className="language-result"><Check size={16}/><div><span>Ramesh Patel</span><strong>₹250 received</strong></div><em>PAID</em></div>
            </div>
          </div>
        </section>

        <section className="impact-section">
          <div><span className="impact-kicker">ILLUSTRATIVE DEMO METRICS</span><h2>Less time on khata.<br />More time for your customers.</h2></div>
          <div className="impact-stats">{[['10','seconds to record a purchase'],['3','languages in the demo'],['24/7','access to digital records'],['1','voice assistant for daily work']].map(([value,label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
        </section>

        <section className="final-cta">
          <div className="cta-wave" aria-hidden="true">{[18,28,44,62,36,52,24,48,66,40,28,20].map((h,i)=><i key={i} style={{height:h}}/>)}</div>
          <div><span>YOUR DIGITAL KHATA STARTS HERE</span><h2>Your dukaan has always run on trust.<br />Now let your khata run on your voice.</h2><p>Start managing your customers, purchases and payments the simpler way.</p></div>
          <button className="cta-button" onClick={() => navigate('signin')}>Start Your Digital Khata <ChevronRight size={19}/></button>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-brand"><div className="brand"><span className="brand-mark"><Store size={20}/></span>DukaanSaathi</div><p>Aapki Dukaan. Aapki Bhasha. Aapki Awaaz.</p></div>
        <div className="footer-links"><div><strong>Explore</strong><button onClick={() => scrollTo('how')}>How it works</button><button onClick={() => scrollTo('features')}>Features</button><button onClick={() => scrollTo('languages')}>Languages</button></div><div><strong>Account</strong><button onClick={() => navigate('signin')}>Sign in</button><button onClick={() => navigate('signin')}>Get started</button></div></div>
      </footer>
    </div>
  )
}

function InteractiveVoiceDemo() {
  const commands = [
    { text:'Mr Singh bought 1 kg rice, payment due on 4 December.', customer:'Mr Singh', amount:'₹60', pending:'₹390', confirmation:"Done! Mr Singh's ₹60 purchase has been added to his khata. Payment due on 4 December." },
    { text:'Ramesh paid ₹250.', customer:'Ramesh', amount:'₹250 received', pending:'₹200', confirmation:'Done! Ramesh paid ₹250. His pending balance is now ₹200.' },
    { text:'Singh ji ka udhaar poora clear ho gaya.', customer:'Singh ji', amount:'Dues cleared', pending:'₹0', confirmation:'Done! Singh ji’s udhaar is cleared. The ledger is updated.' },
  ]
  const [selected, setSelected] = useState<number | null>(null)
  const [stage, setStage] = useState<'idle'|'listening'|'transcribing'|'understanding'|'done'>('idle')
  const timers = useRef<number[]>([])

  const reset = () => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setSelected(null)
    setStage('idle')
  }

  useEffect(() => {
    window.addEventListener('ds-reset-demo', reset)
    return () => window.removeEventListener('ds-reset-demo', reset)
  }, [])

  const runDemo = (index: number) => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    setSelected(index)
    setStage('listening')
    timers.current.push(window.setTimeout(() => setStage('transcribing'), 850))
    timers.current.push(window.setTimeout(() => setStage('understanding'), 2500))
    timers.current.push(window.setTimeout(() => setStage('done'), 3400))
  }

  const current = selected === null ? null : commands[selected]
  return (
    <div className="voice-demo">
      <div className="demo-heading">
        <div><span>TRY A SCRIPTED DEMO</span><h2>Try speaking to your shop assistant</h2></div>
        <button className="demo-reset" onClick={reset}>Replay</button>
      </div>
      <div className="demo-grid">
        <div className="demo-commands">
          <span>Choose a voice command</span>
          {commands.map((command,index) => <button className={selected === index ? 'active' : ''} key={command.text} onClick={() => runDemo(index)}><i>{index+1}</i><p>{command.text}</p></button>)}
        </div>
        <div className={`demo-assistant stage-${stage}`}>
          <div className="demo-assistant-top"><span><i/> DUKAANSAATHI ASSISTANT</span><b>{stage === 'idle' ? 'Ready' : stage === 'done' ? 'Complete' : 'Listening'}</b></div>
          <div className="demo-mic-row">
            <div className="demo-mic"><Mic size={25}/></div>
            <div className="demo-wave" aria-label={stage === 'idle' ? 'Microphone idle' : 'Voice activity'}>{[10,18,30,22,36,28,42,24,34,16,26,12].map((h,i)=><i key={i} style={{height:h}}/>)}</div>
          </div>
          <div className="demo-transcript">
            <span>{stage === 'idle' ? 'Waiting for a command' : stage === 'listening' ? 'Listening…' : 'Live transcript'}</span>
            <p>{current ? (stage === 'listening' ? '' : current.text) : 'Select a command to begin the demonstration.'}</p>
          </div>
          <AnimatePresence mode="wait">
            {stage !== 'idle' && <motion.div className="demo-status" key={stage} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
              {stage === 'done' ? <><Check size={16}/><p>{current?.confirmation}</p></> : <><span className="status-pulse"/><p>{stage === 'understanding' ? 'Understanding the transaction…' : stage === 'transcribing' ? 'Transcribing your words…' : 'Listening for the shopkeeper…'}</p></>}
            </motion.div>}
          </AnimatePresence>
        </div>
        <motion.div className={`demo-result ${stage === 'done' ? 'is-visible' : ''}`} animate={{y: stage === 'done' ? 0 : 8}}>
          <div className="demo-result-head"><span>Transaction preview</span><em>{stage === 'done' ? 'Recorded' : 'Preview'}</em></div>
          <div className="demo-customer"><i>{current ? current.customer[0] : 'RS'}</i><div><strong>{current?.customer || 'Mr Singh'}</strong><span>Customer ledger</span></div></div>
          <div className="demo-amount"><span>{current?.amount || '₹60'}</span><b>Pending {current?.pending || '₹390'}</b></div>
          <div className="demo-due"><Clock3 size={14}/><span>Due date</span><strong>{selected === 1 ? 'Updated now' : '4 December'}</strong></div>
        </motion.div>
      </div>
    </div>
  )
}

function VoiceKhataPreview() {
  return <div className="voice-khata-preview"><div className="preview-mic"><Mic size={32}/></div><div className="preview-transcript"><span>LIVE TRANSCRIPT</span><p>“Rajesh bought 1 kg rice. Payment due on 4 December.”</p></div><div className="preview-detected"><Check size={14}/><span><strong>Purchase</strong>1 kg rice · ₹60</span><em>DUE 4 DEC</em></div></div>
}

function LedgerPreview() {
  return <div className="ledger-preview"><div className="ledger-preview-head"><i>RS</i><div><strong>Mr Singh</strong><span>98765 43210</span></div><b>₹390 pending</b></div>{[['2 Dec','Rice · 1 kg','₹60','DUE'],['28 Nov','Sugar · 2 kg','₹180','PAID'],['20 Nov','Oil · 1 litre','₹150','PAID']].map(row => <div className="ledger-line" key={row[0]}><span>{row[0]}</span><strong>{row[1]}</strong><b>{row[2]}</b><em className={row[3].toLowerCase()}>{row[3]}</em></div>)}</div>
}

function DuesPreview() {
  return <div className="dues-preview"><div className="dues-days"><b>Today</b><div><span>Ramesh</span><strong>₹450</strong></div><div><span>Suresh</span><strong>₹220</strong></div></div><div className="dues-days upcoming"><b>Upcoming</b><div><span>Rajesh</span><strong>₹390</strong></div><div><span>Priya</span><strong>₹180</strong></div></div></div>
}

function ReminderPreview() {
  return <div className="reminder-preview"><div className="reminder-phone"><div className="phone-head"><span>RS</span><div><strong>Rajesh Singh</strong><small>online</small></div></div><div className="bubble">Namaste Rajesh ji, your pending udhaar is ₹390. Please pay by 4 December.</div></div><div className="reminder-upi"><span>UPI PAYMENT</span><strong>₹390</strong><div>dukaan@upi</div><button><CreditCard size={14}/> Share payment link</button></div></div>
}

function HeroPreview() {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }} className="hero-preview">
      <div className="preview-top"><div className="preview-brand"><Store size={15} /> Sharma Store</div><div className="preview-avatar">RS</div></div>
      <div className="preview-stats"><div><span>Today's sales</span><strong>₹8,450</strong></div><div><span>Collected</span><strong>₹5,200</strong></div><div><span>Pending</span><strong>₹3,250</strong></div></div>
      <div className="preview-grid">
        <div className="preview-transactions"><h4>Recent entries</h4>{[['Rajesh Singh', '₹180', 'Due'], ['Amit Sharma', '₹110', 'Paid'], ['Ramesh Patel', '₹450', 'Due']].map(x => <div className="preview-entry" key={x[0]}><div className="mini-avatar">{x[0][0]}</div><div><strong>{x[0]}</strong><span>Grocery purchase</span></div><b>{x[1]}</b><em className={x[2].toLowerCase()}>{x[2]}</em></div>)}</div>
        <div className="preview-voice"><div className="voice-orb"><Mic size={28} /></div><strong>Listening...</strong><div className="waveform">{[14,24,38,20,32,44,18,28,40,22].map((h,i)=><i style={{height:h}} key={i}/>)}</div><p>“Mr Singh bought 1 kg rice...”</p></div>
      </div>
    </motion.div>
  )
}

function SignIn({ navigate, profile, onVerified }: { navigate: (v: View) => void; profile: ShopProfile; onVerified: (profile: ShopProfile) => void }) {
  const [sent, setSent] = useState(false)
  const [ownerName, setOwnerName] = useState(profile.ownerName)
  const [mobile, setMobile] = useState(profile.mobile.replace(/^\+91\s*/, ''))
  const [shopName, setShopName] = useState(profile.shopName)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const requestOtp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validationError = validateShopProfile({ ownerName, mobile, shopName })
    if (validationError) { setError(validationError); return }
    setError('')
    setMobile(normalizeIndianMobile(mobile))
    setSent(true)
  }
  const verifyOtp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!/^\d{4}$/.test(otp)) { setError('Enter any 4-digit demo OTP to continue.'); return }
    setError('')
    onVerified({ ownerName: ownerName.trim(), mobile: `+91 ${mobile}`, shopName: shopName.trim(), voicePreference: profile.voicePreference })
  }
  return (
    <div className="auth-page">
      <div className="auth-art"><button className="brand auth-brand" onClick={() => navigate('landing')}><span className="brand-mark"><Store size={22} /></span>DukaanSaathi</button><div className="auth-quote"><span>✦</span><h2>Har hisaab.<br />Bas ek awaaz door.</h2><p>DukaanSaathi is already remembering<br />for you.</p></div></div>
      <div className="auth-form-wrap">
        <button className="back-button" onClick={() => navigate('landing')}><ArrowLeft size={18} /> Back</button>
        <form className="auth-form" onSubmit={sent ? verifyOtp : requestOtp} noValidate>
          <div className="auth-icon"><Store size={26} /></div>
          <h1>{sent ? 'Demo verification' : 'Welcome to DukaanSaathi'}</h1>
          <p>{sent ? `Demo only — enter any 4 digits for +91 ${mobile}.` : 'Register your shop to personalize your digital khata.'}</p>
          {!sent ? <>
            <label>Shopkeeper name<div className="input-wrap"><CircleUserRound size={18} /><input autoComplete="name" value={ownerName} onChange={event=>setOwnerName(event.target.value)} placeholder="Your full name" maxLength={80}/></div></label>
            <label>Mobile number<div className="input-wrap"><Smartphone size={18} /><span>+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" value={mobile} onChange={event=>setMobile(event.target.value)} placeholder="10-digit mobile number" maxLength={14}/></div></label>
            <label>Shop name<div className="input-wrap"><Store size={18} /><input autoComplete="organization" value={shopName} onChange={event=>setShopName(event.target.value)} placeholder="Your shop name" maxLength={100}/></div></label>
            {error&&<p className="form-error" role="alert">{error}</p>}
            <button className="primary-button full" type="submit">Continue <ChevronRight size={18} /></button>
            <small className="demo-note">Frontend demo only — no real OTP or account service</small>
          </> : <>
            <label>One-time password<div className="input-wrap otp-input-wrap"><input aria-label="Four digit demo OTP" type="password" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={event=>setOtp(event.target.value.replace(/\D/g,'').slice(0,4))} placeholder="Enter 4 digits" maxLength={4}/></div></label>
            {error&&<p className="form-error" role="alert">{error}</p>}
            <button className="primary-button full" type="submit">Verify & continue <ChevronRight size={18} /></button>
            <button className="text-button centered" type="button" onClick={()=>{setSent(false);setOtp('');setError('')}}>Change registration details</button>
          </>}
        </form>
      </div>
    </div>
  )
}

function Onboarding({ initialShopName, initialVoicePreference, onFinish, language, setLanguage }: { initialShopName: string; initialVoicePreference: 'Female'|'Male'; onFinish: (shopName: string, voicePreference: 'Female'|'Male') => void; language: Language; setLanguage: (v: Language) => void }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState(initialShopName)
  const [voice, setVoice] = useState<'Female' | 'Male'>(initialVoicePreference)
  const [error, setError] = useState('')
  const steps = ['Welcome', 'Shop details', 'Language', 'Voice', 'Ready']
  return (
    <div className="onboarding-page"><div className="onboarding-card">
      <div className="onboarding-progress">{steps.map((s,i)=><div className={i <= step ? 'active' : ''} key={s}><span>{i+1}</span><small>{s}</small></div>)}</div>
      {step === 0 && <div className="onboard-content"><div className="onboard-icon"><Store size={42} /></div><h1>Welcome to DukaanSaathi</h1><p>Your shop's voice-first digital khata is ready.</p></div>}
      {step === 1 && <div className="onboard-content"><h1>What is your shop name?</h1><p>This will appear across your dashboard.</p><label className="wide-label">Shop name<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} /></label>{error&&<p className="form-error" role="alert">{error}</p>}</div>}
      {step === 2 && <div className="onboard-content"><h1>Choose your language</h1><p>आप अपनी पसंद की भाषा चुनें।</p><div className="choice-grid">{(['EN','हिंदी','मराठी'] as Language[]).map(l => <button className={language===l?'selected':''} onClick={()=>setLanguage(l)} key={l}><span>{l==='EN'?'A':l==='हिंदी'?'अ':'म'}</span><strong>{l==='EN'?'English':l==='हिंदी'?'हिंदी':'मराठी'}</strong></button>)}</div></div>}
      {step === 3 && <div className="onboard-content"><h1>Choose your assistant voice</h1><p>A warm voice for your everyday khata.</p><div className="choice-grid voice-grid">{(['Female','Male'] as const).map(v => <button className={voice===v?'selected':''} onClick={()=>setVoice(v)} key={v}><Volume2 size={30}/><strong>{v}</strong></button>)}</div></div>}
      {step === 4 && <div className="onboard-content"><h1>You are ready!</h1><p>Try one quick voice entry to get started.</p><div className="tutorial-list"><div><b>1</b><span>Tap the microphone</span></div><div><b>2</b><span>Speak a transaction</span></div><div><b>3</b><span>Watch your khata update</span></div></div></div>}
      <div className="onboard-actions">{step>0&&<button className="secondary-button" onClick={()=>{setError('');setStep(step-1)}}>Back</button>}<button className="primary-button" onClick={()=>{if(step===1&&!name.trim()){setError('Enter your shop name to continue.');return}if(step<4)setStep(step+1);else onFinish(name.trim(),voice)}}>{step===4?'Enter My Shop':'Continue'}<ChevronRight size={18}/></button></div>
    </div></div>
  )
}

function Sidebar({ view, navigate, t, ownerName }: { view: View; navigate: (v: View) => void; t: Record<string, string>; ownerName: string }) {
  const items: {id: View; icon: typeof LayoutDashboard; label: string}[] = [
    { id:'dashboard', icon: LayoutDashboard, label:t.dashboard },
    { id:'customers', icon: Users, label:t.customers },
    { id:'dues', icon: CreditCard, label:t.dues },
    { id:'transactions', icon: ReceiptText, label:t.transactions },
    { id:'analytics', icon: BarChart3, label:t.analytics },
  ]
  const displayName=ownerName||'Shopkeeper'
  const initials=displayName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0].toUpperCase()).join('')
  return <aside className="sidebar"><button className="brand app-brand" onClick={()=>navigate('dashboard')}><span className="brand-mark"><Store size={21}/></span><span>DukaanSaathi</span></button><nav>{items.map(item=>{const I=item.icon;return <button className={view===item.id?'active':''} onClick={()=>navigate(item.id)} key={item.id}><I size={20}/><span>{item.label}</span></button>})}</nav><button className={view==='settings'?'active settings-link':'settings-link'} onClick={()=>navigate('settings')}><SettingsIcon size={20}/><span>{t.settings}</span></button><div className="sidebar-user"><div className="user-avatar">{initials}</div><div><strong>{displayName}</strong><span>Shopkeeper</span></div></div></aside>
}

function Topbar({ shopName, language, setLanguage, navigate }: { shopName:string; language:Language; setLanguage:(v:Language)=>void; navigate:(v:View)=>void }) {
  return <header className="topbar"><div className="shop-heading"><strong>{shopName}</strong><span><i/> {formatToday(language,{weekday:'long',day:'numeric',month:'short'})}</span></div><div className="topbar-actions"><div className="lang-switch">{(['EN','हिंदी','मराठी'] as Language[]).map(l=><button className={language===l?'active':''} onClick={()=>setLanguage(l)} key={l}>{l}</button>)}</div><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><button className="icon-button profile-button" aria-label="Shop profile settings" onClick={()=>navigate('settings')}><CircleUserRound size={20}/></button></div></header>
}

function MobileNav({ view, navigate, t }: { view:View; navigate:(v:View)=>void; t:Record<string,string> }) {
  const items:[View, typeof LayoutDashboard, string][]=[['dashboard',LayoutDashboard,t.dashboard],['customers',Users,t.customers],['dues',CreditCard,t.dues],['analytics',BarChart3,t.analytics],['settings',SettingsIcon,t.settings]]
  return <nav className="mobile-nav">{items.map(([id,I,label])=><button className={view===id?'active':''} onClick={()=>navigate(id)} key={id}><I size={20}/><span>{label}</span></button>)}</nav>
}

interface DashboardProps {
  t:Record<string,string>; language:Language; transactions:Transaction[]; customers:Customer[];
  setSelectedCustomer:(c:Customer)=>void; openModal:(v:'add'|'payment'|'reminder'|'upi'|'confirm')=>void;
  navigate:(v:View)=>void; addTransaction:(tx:Omit<Transaction,'id'>)=>void;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>; notify:(m:string)=>void
}

const hindiCustomerAliases:Record<string,string[]> = {
  'rajesh singh':['राजेश सिंह','राजेश'],
  'amit sharma':['अमित शर्मा','अमित'],
  'ramesh patel':['रमेश पटेल','रमेश'],
  'suresh kumar':['सुरेश कुमार','सुरेश'],
  'priya deshmukh':['प्रिया देशमुख','प्रिया'],
  'sunita verma':['सुनीता वर्मा','सुनीता'],
  'rahul gupta':['राहुल गुप्ता','राहुल'],
  'mahesh yadav':['महेश यादव','महेश'],
  'anil shah':['अनिल शाह','अनिल'],
  'kavita joshi':['कविता जोशी','कविता'],
  varad:['वरद','वराड'],
}

function extractCustomerName(command:string,customers:Customer[]) {
  const lower=command.toLowerCase()
  const known=customers.find(c=>lower.includes(c.name.toLowerCase()))
  if(known)return known.name
  for(const customer of customers){
    const aliases=hindiCustomerAliases[customer.name.toLowerCase()]??hindiCustomerAliases[customer.name.split(' ')[0].toLowerCase()]??[]
    if(aliases.some(alias=>command.includes(alias)))return customer.name
  }
  const surnameMatch=customers.filter(c=>{
    const surname=c.name.split(' ').pop()?.toLowerCase()
    return surname&&new RegExp(`\\b(?:mr\\.?\\s+|mrs\\.?\\s+|ms\\.?\\s+)?${surname}\\b`).test(lower)
  })
  if(surnameMatch.length===1)return surnameMatch[0].name
  const match=command.match(/^\s*(?:hey\s+|please\s+)?(?:(?:mr|mrs|ms|miss)\.?\s+)?([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){0,2}?)(?:'s)?\s+(?:bought|buys|purchased|got|took|ne\b|liya\b|li\b|kharida\b|payment\b|khata\b|udhaar\b)/i)
  if(match)return match[1].trim().replace(/\b\w/g,char=>char.toUpperCase())
  const hindiMatch=command.match(/^\s*([\p{Script=Devanagari}]+)(?:\s+जी)?\s+(?:ने|का|की|के|को)\b/u)
  return hindiMatch?.[1]??''
}

function findCustomer(name:string,customers:Customer[]) {
  const normalized=name.toLowerCase().trim()
  if(!normalized)return undefined
  const exact=customers.find(customer=>customer.name.toLowerCase()===normalized)
  if(exact)return exact
  const matches=customers.filter(customer=>customer.name.toLowerCase().split(/\s+/).includes(normalized))
  return matches.length===1?matches[0]:undefined
}

function parseProduct(command:string) {
  const lower=command.toLowerCase()
  const products=[
    {name:'Rice',terms:['rice','chawal','चावल'],unit:'kg',unitPrice:60},
    {name:'Wheat',terms:['wheat','gehun','gehu','wheat flour','atta','aata','गेहूं','गेंहू','आटा'],unit:'kg',unitPrice:55},
    {name:'Sugar',terms:['sugar','cheeni','चीनी'],unit:'kg',unitPrice:50},
    {name:'Cooking oil',terms:['cooking oil','oil','tel','तेल'],unit:'litre',unitPrice:150},
    {name:'Milk',terms:['milk','doodh','दूध'],unit:'litre',unitPrice:60},
    {name:'Tea',terms:['tea','chai','चाय'],unit:'pack',unitPrice:40},
    {name:'Dal',terms:['dal','lentils','दाल'],unit:'kg',unitPrice:120},
    {name:'Salt',terms:['salt','namak','नमक'],unit:'kg',unitPrice:20},
    {name:'Biscuits',terms:['biscuits','biscuit','बिस्कुट'],unit:'pack',unitPrice:30},
  ]
  const product=products.find(item=>item.terms.some(term=>lower.includes(term)))
  if(!product)return null
  const numberWords:Record<string,number>={a:1,an:1,one:1,ek:1,do:2,two:2,teen:3,three:3,char:4,four:4,paanch:5,five:5,'एक':1,'दो':2,'तीन':3,'चार':4,'पांच':5,'पाँच':5}
  const quantityMatch=lower.match(/\b(\d+(?:\.\d+)?|one|a|an|ek|do|two|teen|three|char|four|paanch|five)\s*(?:kg|kilo|kilogram|litres?|liters?|l|pack|packs|packet|packets)?\b/)||lower.match(/(एक|दो|तीन|चार|पांच|पाँच)\s*(?:किलो|किलोग्राम|लीटर|पैकेट)?/u)
  const rawQuantity=quantityMatch?.[1]
  const quantity=rawQuantity?(Number(rawQuantity)||numberWords[rawQuantity]||1):1
  return {...product,quantity}
}

function parseAmount(command:string) {
  const match=command.match(/(?:₹|rs\.?|rupees?)\s*(\d+(?:,\d{3})*(?:\.\d+)?)/i)
  return match?Number(match[1].replace(/,/g,'')):undefined
}

function parseDueDate(command:string) {
  const match=command.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i)
  if(match)return `${Number(match[1])} ${match[2].slice(0,3).replace(/^./,char=>char.toUpperCase())}`
  const hindiMatch=command.match(/(\d{1,2}|एक|दो|तीन|चार|पांच|पाँच)\s*(जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर)/u)
  if(!hindiMatch)return undefined
  const day=Number(hindiMatch[1])||({एक:1,दो:2,तीन:3,चार:4,पांच:5,'पाँच':5} as Record<string,number>)[hindiMatch[1]]
  const monthMap:Record<string,string>={जनवरी:'Jan',फरवरी:'Feb',मार्च:'Mar',अप्रैल:'Apr',मई:'May',जून:'Jun',जुलाई:'Jul',अगस्त:'Aug',सितंबर:'Sep',अक्टूबर:'Oct',नवंबर:'Nov',दिसंबर:'Dec'}
  return day?`${day} ${monthMap[hindiMatch[2]]}`:undefined
}

function encodeWav(chunks:Float32Array[],sourceRate:number) {
  const sourceLength=chunks.reduce((total,chunk)=>total+chunk.length,0)
  const source=new Float32Array(sourceLength)
  let offset=0
  for(const chunk of chunks){source.set(chunk,offset);offset+=chunk.length}
  const targetRate=16000
  const ratio=sourceRate/targetRate
  const samples=new Int16Array(Math.floor(source.length/ratio))
  for(let i=0;i<samples.length;i++){
    const start=Math.floor(i*ratio)
    const end=Math.min(Math.floor((i+1)*ratio),source.length)
    let total=0
    for(let j=start;j<end;j++)total+=source[j]
    const value=end>start?total/(end-start):0
    samples[i]=Math.max(-1,Math.min(1,value))* (value<0?32768:32767)
  }
  const buffer=new ArrayBuffer(44+samples.length*2)
  const view=new DataView(buffer)
  const writeText=(position:number,text:string)=>{for(let i=0;i<text.length;i++)view.setUint8(position+i,text.charCodeAt(i))}
  writeText(0,'RIFF')
  view.setUint32(4,36+samples.length*2,true)
  writeText(8,'WAVE')
  writeText(12,'fmt ')
  view.setUint32(16,16,true)
  view.setUint16(20,1,true)
  view.setUint16(22,1,true)
  view.setUint32(24,targetRate,true)
  view.setUint32(28,targetRate*2,true)
  view.setUint16(32,2,true)
  view.setUint16(34,16,true)
  writeText(36,'data')
  view.setUint32(40,samples.length*2,true)
  for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,samples[i],true)
  return new Blob([buffer],{type:'audio/wav'})
}

function Dashboard(props:DashboardProps) {
  const [filter,setFilter]=useState<'All'|'Paid'|'Due'|'Today'>('All')
  const [voiceStatus,setVoiceStatus]=useState('Ready to listen')
  const [transcript,setTranscript]=useState('')
  const [response,setResponse]=useState('')
  const [listening,setListening]=useState(false)
  const [pendingNewCustomerReview,setPendingNewCustomerReview]=useState(false)
  const [pendingClearOptions,setPendingClearOptions]=useState<Customer[]>([])
  const recordingRef=useRef<ActiveRecording|null>(null)
  const [history,setHistory]=useState(['Mr Singh ka payment complete ho gaya','Show today’s dues'])
  const filtered=props.transactions.filter(tx=>filter==='All'||(filter==='Paid'&&tx.status==='PAID')||(filter==='Due'&&tx.status==='DUE')||(filter==='Today'&&tx.date===formatShortDate(appDate)))
  const execute=(command:string,confirmNewCustomer=false)=>{
    setListening(false); setTranscript(command); setHistory(h=>[command,...h].slice(0,3)); setVoiceStatus('Understanding...');setPendingNewCustomerReview(false);setPendingClearOptions([])
    setResponse('')
    window.setTimeout(()=>{
      const lower=command.toLowerCase()
      const customerName=extractCustomerName(command,props.customers)
      const customer=findCustomer(customerName,props.customers)
      setVoiceStatus('Updating your khata...')
      const product=parseProduct(command)
      const clearIntent=/payment\s+(?:is\s+)?(?:due\s+)?(?:complete|completed|done|received|cleared)|(?:all|the)\s+dues?\s+(?:paid|cleared)|paid\s+(?:all\s+)?dues?|udhaar\s+(?:poora\s+)?clear|पूरा\s+उधार|उधार\s+चुका|भुगतान\s+(?:हो गया|पूरा|मिल गया)|पैसे\s+(?:दे दिए|मिल गए)|सगळे\s+पैसे\s+भरले/i.test(command)
      if(clearIntent&&!product){
        if(!customer){
          const candidates=props.customers.filter(c=>c.balance>0)
          if(!candidates.length){setResponse('There are no pending customer balances to clear.');setVoiceStatus('Khata is up to date');return}
          setPendingClearOptions(candidates)
          setResponse(`I heard “${customerName||'an unclear customer name'}”. Choose the customer whose payment is complete.`)
          setVoiceStatus('Please confirm the customer')
          return
        }
        if(customer.balance===0){setResponse(`${customer.name} has no pending balance.`);setVoiceStatus('Khata is up to date');return}
        props.setSelectedCustomer(customer)
        props.openModal('confirm')
        setResponse(`Confirm marking ${customer.name}'s ₹${customer.balance} balance as paid.`)
        setVoiceStatus('Confirm payment')
        return
      }
      if(lower.includes("show")&&(lower.includes('khata')||lower.includes('ledger'))){
        if(customer){props.setSelectedCustomer(customer);setResponse(`${customer.name} का खाता खोला जा रहा है।`);setVoiceStatus('Ledger opened')}
        else{setResponse('Please say the customer’s full name.');setVoiceStatus('Please try again')}
        return
      }
      if(lower.includes('dues')||lower.includes('udhaar')||lower.includes('बाकी भुगतान')||lower.includes('बाकी उधार')||lower.includes('उधार दिखाओ')){
        props.navigate('dues');setResponse(`There are ${props.customers.filter(c=>c.balance>0).length} customers with pending payments.`);setVoiceStatus('Dues updated')
        return
      }
      if(lower.includes('remind')||lower.includes('reminder')||lower.includes('yaad dilao')){
        if(!customer){setResponse('Please say the customer’s full name for the reminder.');setVoiceStatus('Please try again');return}
        props.setSelectedCustomer(customer);props.openModal('reminder');setResponse(`Opening reminder for ${customer.name}.`);setVoiceStatus('Reminder ready')
        return
      }
      if(!customerName||!product){setResponse('I could not understand the customer or item. Try “Varad bought 1 kg rice, payment complete.”');setVoiceStatus('Please try again');return}
      const paid=/payment\s+(?:is\s+)?(?:complete|completed|done|received|paid)|\bpaid\b|cash|ho gaye|ho gaya|bhar diye|bhar diya|payment ho gaya|payment ho gaye|पैसे हो गए|पैसे दे दिए|भुगतान हो गया|भुगतान पूरा|नकद|चुका दिया/i.test(command)
      const due=/\bdue\b|unpaid|pay later|udhaar|credit|baad mein|बाकी|उधार|बाद में|उधार में|खाते में|देना बाकी|बाद में देंगे|तारीख को देंगे/i.test(command)
      if(!paid&&!due){setResponse('Was this paid or should I add it as udhaar? Please say “payment complete” or “payment due.”');setVoiceStatus('Need payment status');return}
      const existing=customer
      if(!existing&&!confirmNewCustomer){
        setPendingNewCustomerReview(true)
        setResponse(`I heard “${customerName}”. Check the transcript below—correct the name if needed, then confirm the entry.`)
        setVoiceStatus('Please confirm new customer')
        return
      }
      setPendingNewCustomerReview(false)
      const target=existing??{id:Date.now(),name:customerName,mobile:'Not added',balance:0,dueDate:''}
      if(!existing)props.setCustomers(prev=>[target,...prev])
      const dueDate=due&&!paid?parseDueDate(command):undefined
      const amount=parseAmount(command)??product.quantity*product.unitPrice
      const tx:Omit<Transaction,'id'>={customerId:target.id,customer:target.name,items:`${product.quantity} ${product.unit} ${product.name}`,amount,status:paid?'PAID':'DUE',date:formatShortDate(new Date()),time:'Now',dueDate}
      props.addTransaction(tx)
      if(due&&!paid)props.setCustomers(prev=>prev.map(c=>c.id===target.id?{...c,balance:c.balance+amount,dueDate:dueDate??c.dueDate}:c))
      setResponse(paid?`Done! ₹${amount} recorded as paid for ${target.name} — ${tx.items}.`:`Done! ₹${amount} added to ${target.name}'s khata${dueDate?`. Payment due on ${dueDate}`:''}.`)
      props.notify(`${tx.customer}: ${paid?'payment recorded':'udhaar entry recorded'}`)
      setVoiceStatus('Entry recorded successfully!')
    },350)
  }
  const stopListening=async()=>{
    const active=recordingRef.current
    if(!active)return
    recordingRef.current=null
    window.clearTimeout(active.timeout)
    setListening(false)
    setVoiceStatus('Sending recording to Gnani Prisma...')
    active.processor.onaudioprocess=null
    active.source.disconnect()
    active.processor.disconnect()
    active.mute.disconnect()
    active.stream.getTracks().forEach(track=>track.stop())
    await active.context.close()
    const audio=encodeWav(active.chunks,active.sampleRate)
    if(audio.size<1000){setVoiceStatus('No speech captured. Please try again.');return}
    const form=new FormData()
    form.append('audio',audio,'voice.wav')
    form.append('language_code',props.language==='हिंदी'?'hi-IN':props.language==='मराठी'?'mr-IN':'en-IN')
    form.append('customer_names',JSON.stringify(props.customers.map(customer=>customer.name)))
    setVoiceStatus('Transcribing with Gnani Prisma v2.5...')
    try{
      const result=await fetch('/api/voice/transcribe',{method:'POST',body:form})
      const body=await result.json() as {transcript?:string;error?:string}
      if(!result.ok)throw new Error(body.error||`Gnani request failed (${result.status})`)
      const recognized=body.transcript?.trim()
      if(!recognized){setVoiceStatus('No speech recognized. Try speaking closer to the microphone.');return}
      setTranscript(recognized)
      execute(recognized)
    }catch(error){
      const message=error instanceof Error?error.message:'Unknown transcription error'
      setResponse(message)
      setVoiceStatus('Gnani transcription failed')
    }
  }
  const startListening=async()=>{
    if(!navigator.mediaDevices?.getUserMedia){setVoiceStatus('Microphone access requires localhost or HTTPS');return}
    setTranscript('')
    setResponse('')
    setVoiceStatus('Requesting microphone access...')
    let stream:MediaStream|undefined
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
      const context=new AudioContext()
      const source=context.createMediaStreamSource(stream)
      const processor=context.createScriptProcessor(4096,1,1)
      const mute=context.createGain()
      const chunks:Float32Array[]=[]
      mute.gain.value=0
      processor.onaudioprocess=event=>chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)))
      source.connect(processor)
      processor.connect(mute)
      mute.connect(context.destination)
      recordingRef.current={stream,context,source,processor,mute,chunks,sampleRate:context.sampleRate}
      setListening(true)
      setVoiceStatus('Listening... tap the mic again to finish')
      recordingRef.current.timeout=window.setTimeout(()=>{if(recordingRef.current)void stopListening()},25000)
    }catch(error){
      stream?.getTracks().forEach(track=>track.stop())
      const message=error instanceof Error?error.message:'Microphone permission failed'
      setVoiceStatus('Could not start microphone')
      props.notify(message)
    }
  }
  const toggleListening=()=>{if(listening)void stopListening();else void startListening()}
  const confirmClearCustomer=(id:number)=>{
    const customer=pendingClearOptions.find(option=>option.id===id)
    if(!customer)return
    setPendingClearOptions([])
    props.setSelectedCustomer(customer)
    props.openModal('confirm')
    setResponse(`Confirm marking ${customer.name}'s ₹${customer.balance} balance as paid.`)
    setVoiceStatus('Confirm payment')
  }
  const pending=props.customers.reduce((sum,c)=>sum+c.balance,0)
  const dueCount=props.customers.filter(c=>c.balance>0).length
  const overdueCount=props.customers.filter(c=>c.balance>0&&(getDueDateOffset(c.dueDate)??0)<0).length
  const demoSales=seedTransactions.reduce((sum,tx)=>sum+tx.amount,0)
  const demoCollected=seedTransactions.filter(tx=>tx.status==='PAID').reduce((sum,tx)=>sum+tx.amount,0)
  const todaySales=8450+props.transactions.reduce((sum,tx)=>sum+tx.amount,0)-demoSales
  const collected=5200+props.transactions.filter(tx=>tx.status==='PAID').reduce((sum,tx)=>sum+tx.amount,0)-demoCollected
  return <div className="dashboard-layout">
    <div className="shop-column">
      <div className="page-title-row"><div><span className="page-kicker">{formatToday(props.language,{day:'2-digit',month:'long',year:'numeric'}).toLocaleUpperCase(dateLocales[props.language])}</span><h1>{props.t.dashboard}</h1></div><button className="primary-button add-button" onClick={()=>props.openModal('add')}><Plus size={18}/> Quick entry</button></div>
      <div className="summary-grid">
        <SummaryCard icon={IndianRupee} label={props.t.sales} value={`₹${todaySales.toLocaleString('en-IN')}`} trend="+12%" tone="green"/>
        <SummaryCard icon={Check} label={props.t.collected} value={`₹${collected.toLocaleString('en-IN')}`} trend="+8%" tone="mint"/>
        <SummaryCard icon={Clock3} label={props.t.pending} value={`₹${pending.toLocaleString('en-IN')}`} trend="12 entries" tone="saffron"/>
        <SummaryCard icon={Users} label={props.t.duesCustomers} value={String(dueCount)} trend={`${overdueCount} overdue`} tone="red"/>
      </div>
      <QuickActions openModal={props.openModal} navigate={props.navigate}/>
      <section className="transactions-section"><div className="section-title"><div><h2>{props.t.recent}</h2><span>{props.transactions.length} entries today</span></div><div className="filter-tabs">{(['All','Paid','Due','Today'] as const).map(f=><button className={filter===f?'active':''} onClick={()=>setFilter(f)} key={f}>{props.t[f.toLowerCase()]||f}</button>)}</div></div>
      <div className="transaction-list">
        {filtered.map(tx => {
          const c = props.customers.find(customer => customer.id === tx.customerId)
          const statusLabel = tx.status === 'PAID'
            ? (props.language === 'हिंदी' ? 'भुगतान हो गया' : 'PAID')
            : (props.language === 'हिंदी' ? 'बाकी है' : 'DUE')
          return (
            <motion.button layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="transaction-card" key={tx.id} onClick={() => c && props.setSelectedCustomer(c)}>
              <div className="customer-avatar">{tx.customer.split(' ').map(x => x[0]).slice(0, 2).join('')}</div>
              <div className="transaction-main"><strong>{tx.customer}</strong><span>{tx.items}</span></div>
              <div className="transaction-meta"><b>₹{tx.amount}</b><span><i className={tx.status === 'PAID' ? 'status paid' : 'status due'}>{statusLabel}</i></span></div>
              <div className="transaction-time"><span>{tx.time}</span>{tx.dueDate && <small>Due {tx.dueDate}</small>}</div>
              <ChevronRight className="row-chevron" size={18}/>
            </motion.button>
          )
        })}
      </div>
      </section>
    </div>
    <VoicePanel status={voiceStatus} transcript={transcript} response={response} listening={listening} toggleListening={toggleListening} execute={execute} history={history} pendingNewCustomerReview={pendingNewCustomerReview} setTranscript={setTranscript} confirmNewCustomer={()=>execute(transcript,true)} pendingClearOptions={pendingClearOptions} confirmClearCustomer={confirmClearCustomer}/>
  </div>
}

function SummaryCard({ icon:Icon,label,value,trend,tone}:{icon:typeof Mic;label:string;value:string;trend:string;tone:string}) {
  return <motion.div whileHover={{y:-3}} className={`summary-card ${tone}`}><div className="summary-icon"><Icon size={21}/></div><span>{label}</span><strong>{value}</strong><small>{trend}</small></motion.div>
}

function QuickActions({openModal,navigate}:{openModal:(v:'add'|'payment'|'reminder'|'upi'|'confirm')=>void;navigate:(v:View)=>void}) {
  const actions:[typeof UserRound,string,'add'|'payment'|'dues'][]=[[UserRound,'Add customer','add'],[ReceiptText,'Add credit','add'],[CreditCard,'Record payment','payment'],[Clock3,'View dues','dues']]
  return <div className="quick-actions">{actions.map(([Icon,label,action])=>{const done=()=>action==='dues'?navigate('dues'):openModal(action);return <button onClick={done} key={label}><span><Icon size={19}/></span>{label}</button>})}</div>
}

function VoicePanel({status,transcript,response,listening,toggleListening,execute,history,pendingNewCustomerReview,setTranscript,confirmNewCustomer,pendingClearOptions,confirmClearCustomer}:{status:string;transcript:string;response:string;listening:boolean;toggleListening:()=>void;execute:(c:string)=>void;history:string[];pendingNewCustomerReview:boolean;setTranscript:(text:string)=>void;confirmNewCustomer:()=>void;pendingClearOptions:Customer[];confirmClearCustomer:(id:number)=>void}) {
  const examples=[
    'Varad bought 1 kg rice, payment due on 5 December.',
    "Varad's payment complete.",
    'Ramesh ne do kilo chawal liya, payment complete.',
    'राजेश ने एक किलो चावल खरीदा और भुगतान हो गया।',
    'राजेश का उधार चुका दो।',
    "Show Rajesh Singh's khata.",
    "Show today's dues.",
    'Remind Mr Singh to pay.'
  ]
  const [open,setOpen]=useState(false)
  const [selectedClearId,setSelectedClearId]=useState('')
  const activeClearId=pendingClearOptions.some(customer=>String(customer.id)===selectedClearId)
    ?selectedClearId
    :String(pendingClearOptions[0]?.id??'')
  return <aside className="voice-column"><div className={`voice-card ${listening?'listening':''}`}><div className="voice-card-head"><div><span className="live-dot"/><small>GNANI PRISMA V2.5 · STT</small></div><Volume2 size={18}/></div><h2>Your Shop Assistant</h2><p>Just speak. I'll manage your khata.</p><div className="mic-stage"><AnimatePresence>{listening&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="sound-rings"><i/><i/><i/></motion.div>}</AnimatePresence><button className="mic-button" onClick={toggleListening} aria-label={listening?'Stop recording and transcribe':'Start recording'}><Mic size={34}/></button></div><div className="voice-status"><i className={listening?'pulse':''}/>{listening?'Listening... tap the mic again to finish':status}</div><div className="waveform small">{[10,18,26,14,32,21,28,12,22,16,30,20].map((h,i)=><i style={{height:h}} key={i}/>)}</div>
    <div className="live-copy"><label>LIVE TRANSCRIPT {pendingNewCustomerReview?'· CHECK CUSTOMER NAME':''}</label>{pendingNewCustomerReview?<textarea aria-label="Review recognized voice command" value={transcript} onChange={event=>setTranscript(event.target.value)}/>:<p>{transcript||'Try a voice command below'}</p>}</div>
    {response&&<motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="assistant-response"><span><Check size={14}/></span><p>{response}</p></motion.div>}
    {pendingNewCustomerReview&&<button className="primary-button full confirm-voice-entry" onClick={confirmNewCustomer}><Check size={16}/> Confirm & record entry</button>}
    {pendingClearOptions.length>0&&<div className="voice-clear-picker"><label htmlFor="voice-clear-customer">Select customer</label><select id="voice-clear-customer" value={activeClearId} onChange={event=>setSelectedClearId(event.target.value)}>{pendingClearOptions.map(customer=><option key={customer.id} value={customer.id}>{customer.name} · ₹{customer.balance} due</option>)}</select><button className="primary-button full confirm-voice-entry" disabled={!activeClearId} onClick={()=>confirmClearCustomer(Number(activeClearId))}><Check size={16}/> Review payment</button></div>}
  </div>
  <button className="command-picker" onClick={()=>setOpen(!open)}><Mic size={16}/> Demo commands <ChevronRight size={16}/></button>
  {open&&<div className="command-menu">{examples.map(e=><button onClick={()=>{execute(e);setOpen(false)}} key={e}>{e}</button>)}</div>}
  <div className="voice-history"><div className="history-title"><span>RECENT VOICE COMMANDS</span></div>{history.map((h,i)=><button onClick={()=>execute(h)} key={i}><Clock3 size={13}/><span>{h}</span></button>)}</div>
  </aside>
}

function Customers({t,customers,transactions,selected,setSelected,openModal}:{t:Record<string,string>;customers:Customer[];transactions:Transaction[];selected:Customer|null;setSelected:(c:Customer|null)=>void;openModal:(v:'add'|'payment'|'reminder'|'upi'|'confirm')=>void}) {
  const [query,setQuery]=useState('')
  const list=customers.filter(c=>c.name.toLowerCase().includes(query.toLowerCase()))
  if(selected) {
    const history=transactions.filter(tx=>tx.customerId===selected.id)
    return <div className="ledger-page"><button className="back-button" onClick={()=>setSelected(null)}><ArrowLeft size={18}/> All customers</button><div className="ledger-header"><div className="ledger-person"><div className="large-avatar">{selected.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</div><div><span>CUSTOMER LEDGER</span><h1>{selected.name}</h1><p>{selected.mobile}</p></div></div><button className="secondary-button" onClick={()=>openModal('reminder')}><Send size={17}/> Send reminder</button></div>
      <div className="ledger-summary"><div><span>Outstanding balance</span><strong>₹{selected.balance}</strong></div><div><span>Total paid</span><strong>₹160</strong></div><div><span>Next due date</span><strong>{selected.dueDate||'Cleared'}</strong></div><div><span>Last transaction</span><strong>26 Nov</strong></div></div>
      <div className="ledger-actions"><button onClick={()=>openModal('add')}><Plus size={18}/> Add purchase</button><button onClick={()=>openModal('payment')}><IndianRupee size={18}/> Record payment</button><button onClick={()=>openModal('upi')}><CreditCard size={18}/> UPI payment</button>{selected.balance>0&&<button className="danger-action" onClick={()=>openModal('confirm')}><Check size={18}/> Mark all dues paid</button>}</div>
      <section className="history-section"><div className="section-title"><h2>Transaction history</h2><span>{history.length||3} entries</span></div><div className="timeline">{(history.length?history:[{id:1,customer:selected.name,customerId:selected.id,items:'Wheat flour – 5 kg',amount:250,status:'DUE',date:'25 Nov',time:'',dueDate:''},{id:2,customer:selected.name,customerId:selected.id,items:'Sugar – 2 kg',amount:100,status:'PAID',date:'22 Nov',time:''},{id:3,customer:selected.name,customerId:selected.id,items:'Rice – 1 kg',amount:60,status:'PAID',date:'20 Nov',time:''}] as Transaction[]).map(tx=><div className="timeline-row" key={tx.id}><div className="timeline-date"><b>{tx.date.split(' ')[0]}</b><span>{tx.date.split(' ')[1]} 2025</span></div><div className="timeline-dot"/><div className="timeline-card"><div><strong>{tx.items}</strong><span>{tx.time||tx.date}</span></div><b>₹{tx.amount}</b><i className={tx.status==='PAID'?'status paid':'status due'}>{tx.status}</i></div></div>)}</div></section>
    </div>
  }
  return (
    <div className="customers-page">
      <div className="page-title-row"><div><span className="page-kicker">10 ACTIVE CUSTOMERS</span><h1>{t.customers}</h1></div><button className="primary-button" onClick={() => openModal('add')}><Plus size={18}/> Add customer</button></div>
      <div className="search-bar"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search customer..."/></div>
      <div className="customer-grid">
        {list.map(c => {
          const txCount = transactions.filter(tx => tx.customerId === c.id).length || 3
          return (
            <motion.button whileHover={{ y: -3 }} className="customer-card" key={c.id} onClick={() => setSelected(c)}>
              <div className="customer-card-head"><div className="large-avatar">{c.name.split(' ').map(x => x[0]).join('').slice(0,2)}</div><span className={c.balance ? 'due-dot' : 'paid-dot'}>{c.balance ? 'DUE' : 'CLEAR'}</span></div>
              <h3>{c.name}</h3><p>{c.mobile}</p>
              <div className="customer-card-foot"><div><span>Outstanding</span><strong>₹{c.balance}</strong></div><div><span>Transactions</span><strong>{txCount}</strong></div></div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

function Dues({t,language,customers,setSelected,openReminder,openUpi}:{t:Record<string,string>;language:Language;customers:Customer[];setSelected:(c:Customer)=>void;openReminder:(c:Customer)=>void;openUpi:(c:Customer)=>void}) {
  const [view,setView]=useState<'day'|'month'>('day')
  const [filter,setFilter]=useState('All pending')
  const pending=customers.filter(c=>c.balance>0)
  const cleared=customers.filter(c=>c.balance<=0)
  const total=pending.reduce((s,c)=>s+c.balance,0)
  const dueToday=pending.filter(c=>getDueDateOffset(c.dueDate)===0)
  const dueTomorrow=pending.filter(c=>getDueDateOffset(c.dueDate)===1)
  const overdue=pending.filter(c=>(getDueDateOffset(c.dueDate)??0)<0)
  const upcoming=pending.filter(c=>{const offset=getDueDateOffset(c.dueDate);return offset===null||offset>0})
  const filteredCustomers=filter==='Due today'?dueToday:filter==='Upcoming'?upcoming:filter==='Overdue'?overdue:filter==='Cleared'?cleared:pending
  const localizedToday=formatToday(language,{day:'numeric',month:'long'}).toLocaleUpperCase(dateLocales[language])
  const tomorrow=new Date(appDate)
  tomorrow.setDate(tomorrow.getDate()+1)
  const tomorrowLabel=`TOMORROW · ${formatDate(tomorrow,language,{day:'numeric',month:'long'}).toLocaleUpperCase(dateLocales[language])}`
  const groups:[string,Customer[]][] = view==='day'&&filter==='All pending'
    ? [['OVERDUE',overdue],[`TODAY · ${localizedToday}`,dueToday],[tomorrowLabel,dueTomorrow],['UPCOMING',upcoming.filter(c=>getDueDateOffset(c.dueDate)!==1)]]
    : view==='day'
      ? [[filter.toUpperCase(),filteredCustomers]]
      : Array.from(filteredCustomers.reduce((months,c)=>{
          const month=c.balance>0?(c.dueDate.split(' ')[1]??'Unscheduled').toUpperCase():'CLEARED'
          months.set(month,[...(months.get(month)??[]),c])
          return months
        },new Map<string,Customer[]>()).entries()).sort(([,a],[,b])=>{
          const firstA=Math.min(...a.map(c=>getDueDateOffset(c.dueDate)??Infinity))
          const firstB=Math.min(...b.map(c=>getDueDateOffset(c.dueDate)??Infinity))
          return firstA-firstB
        })
  const overdueCount=overdue.length
  return <div className="dues-page"><div className="page-title-row"><div><span className="page-kicker">PENDING UDHAAR</span><h1>{t.dues}</h1></div><div className="view-toggle"><button className={view==='day'?'active':''} aria-pressed={view==='day'} onClick={()=>setView('day')}>Day-wise</button><button className={view==='month'?'active':''} aria-pressed={view==='month'} onClick={()=>setView('month')}>Month-wise</button></div></div>
    <div className="dues-summary"><div><span>Total pending</span><strong>₹{total.toLocaleString('en-IN')}</strong></div><div><span>Customers due</span><strong>{pending.length}</strong></div><div><span>Overdue accounts</span><strong>{overdueCount}</strong></div><div><span>Collected this month</span><strong>₹24,800</strong></div></div>
    <div className="filter-tabs dues-filter">{['All pending','Due today','Upcoming','Overdue','Cleared'].map(f=><button className={filter===f?'active':''} aria-pressed={filter===f} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div>
    <div className="day-groups">{groups.some(([,list])=>list.length>0)?groups.map(([label,list])=>list.length>0&&<section className="due-group" key={label}><h3>{label}<span>{list.length} {list.length===1?'customer':'customers'}</span></h3>{list.map(c=><div className="due-card" key={c.id}><button className="due-person" onClick={()=>setSelected(c)}><div className="customer-avatar">{c.name.split(' ').map(x=>x[0]).join('').slice(0,2)}</div><div><strong>{c.name}</strong><span>{c.balance>0?`Promised ${c.dueDate||'—'}`:'Paid in full'}</span></div></button><strong className="due-amount">{c.balance>0?`₹${c.balance}`:'Cleared'}</strong>{c.balance>0&&<div className="due-actions"><button onClick={()=>openUpi(c)}><CreditCard size={16}/> Pay</button><button onClick={()=>openReminder(c)}><Send size={16}/> Remind</button></div>}</div>)}</section>):<p className="due-empty">No customers match this filter.</p>}</div>
  </div>
}

function Transactions({t,transactions,navigateCustomer}:{t:Record<string,string>;transactions:Transaction[];navigateCustomer:(id:number)=>void}) {
  const [filter,setFilter]=useState('All')
  const list=transactions.filter(tx=>filter==='All'||tx.status===filter.toUpperCase())
  return <div className="transactions-page"><div className="page-title-row"><div><span className="page-kicker">TODAY'S ACTIVITY</span><h1>{t.transactions}</h1></div><button className="primary-button"><Plus size={18}/> New entry</button></div><div className="filter-tabs dues-filter">{['All','Paid','Due'].map(f=><button className={filter===f?'active':''} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div><div className="full-transaction-list">{list.map(tx=><button className="transaction-card" onClick={()=>navigateCustomer(tx.customerId)} key={tx.id}><div className="customer-avatar">{tx.customer.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><div className="transaction-main"><strong>{tx.customer}</strong><span>{tx.items}</span></div><div className="transaction-meta"><b>₹{tx.amount}</b><i className={tx.status==='PAID'?'status paid':'status due'}>{tx.status}</i></div><div className="transaction-time"><span>{tx.time}</span><small>{tx.date}</small></div><ChevronRight size={18}/></button>)}</div></div>
}

function Analytics() {
  const data=[{d:'Mon',v:6200},{d:'Tue',v:7400},{d:'Wed',v:6800},{d:'Thu',v:8450},{d:'Fri',v:7900},{d:'Sat',v:9200},{d:'Sun',v:7800}]
  return <div className="analytics-page"><div className="page-title-row"><div><span className="page-kicker">LAST 7 DAYS</span><h1>Analytics</h1></div><button className="secondary-button">This week <ChevronRight size={15}/></button></div><div className="analytics-cards"><SummaryCard icon={IndianRupee} label="Weekly sales" value="₹49,800" trend="+14%" tone="green"/><SummaryCard icon={Check} label="Total collected" value="₹34,200" trend="+9%" tone="mint"/><SummaryCard icon={Clock3} label="Pending dues" value="₹15,600" trend="9 customers" tone="saffron"/></div><div className="analytics-grid"><div className="chart-card"><div className="section-title"><h2>Daily sales</h2><span>₹49.8k total</span></div><ResponsiveContainer width="100%" height={260}><AreaChart data={data}><defs><linearGradient id="sales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#174B38" stopOpacity={0.28}/><stop offset="95%" stopColor="#174B38" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0ed"/><XAxis dataKey="d" axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="v" stroke="#174B38" strokeWidth={3} fill="url(#sales)"/></AreaChart></ResponsiveContainer></div><div className="top-card"><h2>Top customers</h2>{[['Rajesh Singh','₹4,850'],['Ramesh Patel','₹3,920'],['Suresh Kumar','₹2,760'],['Priya Deshmukh','₹2,180']].map((x,i)=><div key={x[0]}><span>{i+1}</span><strong>{x[0]}</strong><b>{x[1]}</b></div>)}</div></div></div>
}

function Settings({profile,setProfile,language,setLanguage,onSave,reset}:{profile:ShopProfile;setProfile:React.Dispatch<React.SetStateAction<ShopProfile>>;language:Language;setLanguage:(v:Language)=>void;onSave:(profile:ShopProfile)=>void;reset:()=>void}) {
  const [draft,setDraft]=useState(profile)
  const [error,setError]=useState('')
  const [notifications,setNotifications]=useState(true)
  const saveProfile=()=>{
    const validationError=validateShopProfile(draft)
    if(validationError){setError(validationError);return}
    onSave({...draft,ownerName:draft.ownerName.trim(),shopName:draft.shopName.trim(),mobile:`+91 ${normalizeIndianMobile(draft.mobile)}`,voicePreference:profile.voicePreference})
    setError('')
  }
  return <div className="settings-page"><div className="page-title-row"><div><span className="page-kicker">SHOP PROFILE</span><h1>Settings</h1></div></div><div className="settings-grid"><section className="settings-card"><h2>Shop profile</h2><label>Shop name<input value={draft.shopName} maxLength={100} onChange={e=>{setDraft(current=>({...current,shopName:e.target.value}));setError('')}}/></label><label>Owner name<input value={draft.ownerName} maxLength={80} onChange={e=>{setDraft(current=>({...current,ownerName:e.target.value}));setError('')}}/></label><label>Mobile number<input type="tel" inputMode="numeric" value={draft.mobile} maxLength={16} onChange={e=>{setDraft(current=>({...current,mobile:e.target.value}));setError('')}}/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="primary-button" onClick={saveProfile}>Save changes</button></section><section className="settings-card"><h2>Preferences</h2><label>Preferred language<div className="setting-languages">{(['EN','हिंदी','मराठी'] as Language[]).map(l=><button className={language===l?'active':''} onClick={()=>setLanguage(l)} key={l}>{l}</button>)}</div></label><label>Preferred assistant voice<div className="setting-languages">{(['Female','Male'] as const).map(voice=><button className={profile.voicePreference===voice?'active':''} onClick={()=>setProfile(current=>({...current,voicePreference:voice}))} key={voice}>{voice}</button>)}</div></label><label>Currency<input value="INR · Indian Rupee" readOnly/></label><div className="toggle-row"><div><strong>Payment reminders</strong><span>Demo notifications</span></div><button className={notifications?'toggle active':'toggle'} onClick={()=>setNotifications(!notifications)}><i/></button></div></section><section className="settings-card"><h2>Product prices</h2>{[['Rice','₹60 / kg'],['Wheat flour','₹55 / kg'],['Sugar','₹50 / kg'],['Cooking oil','₹150 / litre']].map(([a,b])=><div className="price-row" key={a}><span>{a}</span><b>{b}</b></div>)}</section><section className="settings-card reset-card"><h2>Demo data</h2><p>Restore the original customers and transactions.</p><button className="secondary-button" onClick={reset}>Reset demo data</button></section></div></div>
}

function ModalShell({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}) {
  return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={onClose}><motion.div className="modal" initial={{opacity:0,y:30,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:20}} onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button onClick={onClose}><X size={20}/></button></div>{children}</motion.div></motion.div>
}

function QuickAdd({onClose,customers,setCustomers,addTransaction,notify}:{onClose:()=>void;customers:Customer[];setCustomers:React.Dispatch<React.SetStateAction<Customer[]>>;addTransaction:(tx:Omit<Transaction,'id'>)=>void;notify:(m:string)=>void}) {
  const [customer,setCustomer]=useState(customers[0].id)
  const [item,setItem]=useState('Rice')
  const [status,setStatus]=useState<Status>('DUE')
  const [amount,setAmount]=useState(60)
  const [dueDate,setDueDate]=useState(()=>dateInputValue(8))
  const promisedDate=dueDate?formatDateInput(dueDate):''
  const save=()=>{
    const c=customers.find(x=>x.id===customer)
    if(!c){notify('Select a customer before saving.');return}
    if(!Number.isFinite(amount)||amount<=0){notify('Enter an amount greater than zero.');return}
    if(status==='DUE'&&(!dueDate||dueDate<dateInputValue())){notify('Choose today or a future promised date.');return}
    addTransaction({customerId:c.id,customer:c.name,items:`1 kg ${item}`,amount,status,date:formatShortDate(new Date()),time:'Now',dueDate:status==='DUE'?promisedDate:undefined})
    if(status==='DUE')setCustomers(prev=>prev.map(x=>x.id===c.id?{...x,balance:x.balance+amount,dueDate:promisedDate}:x))
    notify('Quick khata entry saved')
    onClose()
  }
  return <ModalShell title="Add quick entry" onClose={onClose}><div className="quick-form"><label>Customer<select value={customer} onChange={e=>setCustomer(Number(e.target.value))}>{customers.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Purchased item<div className="item-chips">{['Rice','Sugar','Wheat flour','Oil','Milk','Dal'].map(i=><button className={item===i?'active':''} onClick={()=>{setItem(i);setAmount(i==='Oil'?150:i==='Milk'?60:i==='Rice'?60:i==='Sugar'?50:i==='Dal'?120:55)}} key={i}>{i}</button>)}</div></label><label>Amount<div className="amount-input"><span>₹</span><input type="number" min="1" value={amount} onChange={e=>setAmount(Number(e.target.value))}/></div></label><label>Payment status<div className="status-choice"><button className={status==='PAID'?'active':''} onClick={()=>setStatus('PAID')}><Check size={18}/> Paid</button><button className={status==='DUE'?'active':''} onClick={()=>setStatus('DUE')}><Clock3 size={18}/> Due</button></div></label>{status==='DUE'&&<label>Promised date<input type="date" min={dateInputValue()} value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>}<button className="primary-button full" onClick={save}>Save entry <Check size={18}/></button></div></ModalShell>
}

function Reminder({customer,onClose,notify}:{customer:Customer;onClose:()=>void;notify:(m:string)=>void}) {
  const [channel,setChannel]=useState<'WhatsApp'|'SMS'>('WhatsApp')
  const message=`Namaste ${customer.name.split(' ')[0]} ji! Aapke ₹${customer.balance} ke pending payment ki yaad dilane ke liye message bheja ja raha hai. Kripya apni suvidha ke anusaar payment karein. Dhanyavaad!`
  return <ModalShell title="Payment reminder" onClose={onClose}><div className="reminder-preview"><div className="channel-tabs"><button className={channel==='WhatsApp'?'active':''} onClick={()=>setChannel('WhatsApp')}>WhatsApp</button><button className={channel==='SMS'?'active':''} onClick={()=>setChannel('SMS')}>SMS</button></div><div className="phone-preview"><div className="phone-head">{channel==='WhatsApp'?<span className="wa">W</span>:<Smartphone size={18}/>}<strong>{customer.name}</strong></div><div className="message-bubble">{message}</div></div><button className="secondary-button full" onClick={async()=>{await navigator.clipboard?.writeText(message);notify('Reminder message copied')}}><Copy size={17}/> Copy message</button><button className="primary-button full" onClick={()=>{notify('Demo reminder prepared — not sent');onClose()}}><Send size={17}/> Simulate send</button><small className="demo-note">Frontend demo — no real WhatsApp or SMS is sent</small></div></ModalShell>
}

function Upi({customer,onClose,clearDues}:{customer:Customer;onClose:()=>void;clearDues:(c:Customer)=>void}) {
  const [received,setReceived]=useState(false)
  return <ModalShell title="Collect UPI payment" onClose={onClose}><div className="upi-layout"><div className="qr-box"><div className="qr-placeholder"><div/><span>DEMO QR</span></div><p>Scan to pay</p></div><div className="upi-details"><span>Payment for</span><h3>{customer.name}</h3><strong>₹{customer.balance}</strong><label>UPI ID<div className="upi-id"><span>sharmageneral@upi</span><button onClick={()=>navigator.clipboard?.writeText('sharmageneral@upi')}><Copy size={15}/></button></div></label><button className="primary-button full" onClick={()=>{setReceived(true);window.setTimeout(()=>{clearDues(customer);onClose()},900)}}>{received?<><Check size={18}/> Payment received</>:<>Simulate payment received</>}</button><small className="demo-note">Demonstration only — no real payment is processed</small></div></div></ModalShell>
}

function ConfirmClear({customer,onClose,clearDues}:{customer:Customer;onClose:()=>void;clearDues:(c:Customer)=>void}) {
  return <ModalShell title="Mark all dues paid?" onClose={onClose}><div className="confirm-content"><div className="confirm-icon"><IndianRupee size={28}/></div><p>This will mark <strong>{customer.name}'s</strong> outstanding <strong>₹{customer.balance}</strong> as paid. Transaction history will be preserved.</p><div className="confirm-actions"><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" onClick={()=>clearDues(customer)}><Check size={18}/> Mark as paid</button></div></div></ModalShell>
}

export default App
