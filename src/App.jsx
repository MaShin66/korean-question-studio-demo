import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { BookOpen, FileText, Home as HomeIcon, Library, RotateCcw, Settings, Sparkles } from 'lucide-react'
import { useStore } from './store'
import { LogoMark } from './figures'
import { Modal } from './ui'
import Home from './pages/Home'
import Create from './pages/Create'
import SetResult from './pages/SetResult'
import PrintView from './pages/PrintView'
import Bank from './pages/Bank'
import Materials from './pages/Materials'
import Admin from './pages/Admin'

const NAV = [
  { to: '/', label: '홈', icon: HomeIcon, end: true },
  { to: '/create', label: '변형 문제 만들기', icon: Sparkles },
  { to: '/bank', label: '문제 은행', icon: Library },
  { to: '/materials', label: '수업 자료', icon: BookOpen },
  { to: '/admin', label: '관리자', icon: Settings },
]

export function App() {
  const { state, update, reset } = useStore()
  const [confirmReset, setConfirmReset] = useState(false)
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  return (
    <div className="app">
      <header className="topbar no-print">
        <div className="topbar-inner">
          <NavLink to="/" className="brand">
            <LogoMark />
            <span>
              <b>{state.academy.name}</b>
              <small>변형 문제 출제실</small>
            </span>
          </NavLink>
          <nav className="mainnav">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-right">
            <label className="who" title="데모용: 누가 작업하는지 바꿔 볼 수 있습니다">
              <span>작업자</span>
              <select value={state.me} onChange={(e) => update((s) => { s.me = e.target.value; return s })}>
                {state.teachers.map((t) => <option key={t.id} value={t.name}>{t.name} ({t.role})</option>)}
              </select>
            </label>
            <button className="btn ghost sm" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> 데모 초기화</button>
          </div>
        </div>
      </header>
      <div className="demo-ribbon no-print">
        <FileText size={13} /> 데모: 실제 AI 대신 미리 만든 예시를 보여 줍니다. 입력한 내용은 이 브라우저에만 저장됩니다.
      </div>
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<Create />} />
          <Route path="/sets/:id" element={<SetResult />} />
          <Route path="/sets/:id/print" element={<PrintView />} />
          <Route path="/bank" element={<Bank />} />
          <Route path="/materials" element={<Materials />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      {confirmReset && (
        <Modal
          title="데모 초기화"
          onClose={() => setConfirmReset(false)}
          footer={<>
            <button className="btn ghost" onClick={() => setConfirmReset(false)}>취소</button>
            <button className="btn danger" onClick={() => { reset(); setConfirmReset(false) }}>처음 상태로 되돌리기</button>
          </>}
        >
          <p>만든 세트, 문항 수정, 설정이 모두 처음 예시 상태로 돌아갑니다.</p>
        </Modal>
      )}
    </div>
  )
}
