import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, FilePlus2, Printer, Sparkles, Wand2 } from 'lucide-react'
import { fmtDate, usage, useStore } from '../store'

export default function Home() {
  const { state } = useStore()
  const nav = useNavigate()
  const weekAgo = Date.now() - 7 * 864e5
  const weekSets = state.sets.filter((s) => new Date(s.createdAt).getTime() > weekAgo)
  const pending = state.sets.flatMap((s) => s.items.filter((q) => q.check === 'pending').map((q) => ({ q, s })))
  const { cost: monthCost, sets: monthSets } = usage(state)

  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">{state.me} 선생님, 안녕하세요</p>
          <h1>지문을 넣으면, 학교 경향에 맞춘 변형 문제가 시험지로 나옵니다</h1>
          <p className="muted">출제 계획 → 문항 생성 → 다른 AI가 직접 풀어 보는 검증 → 문제 있는 문항 다시 만들기까지 한 번에 진행합니다.</p>
          <div className="hero-actions">
            <button className="btn primary lg" onClick={() => nav('/create?sample=1')}><Wand2 size={18} /> 예시 지문으로 바로 해 보기</button>
            <Link to="/create" className="btn lg">내 지문으로 만들기</Link>
          </div>
        </div>
        <ol className="steps3">
          <li><FilePlus2 size={20} /><b>1. 지문 넣기</b><span>글 붙여넣기 또는 시험지 캡처</span></li>
          <li><Sparkles size={20} /><b>2. 만들기·검증</b><span>약 10초, 오류 문항은 다시 만듦</span></li>
          <li><Printer size={20} /><b>3. 고르고 인쇄</b><span>문제지 + 다음 장 정답·해설</span></li>
        </ol>
      </section>

      <section className="stat-row">
        <div className="stat"><span>이번 주 만든 세트</span><b>{weekSets.length}<small>세트</small></b></div>
        <Link to="/admin?tab=review" className="stat warn"><span>선생님 확인 대기</span><b>{pending.length}<small>문항</small></b></Link>
        <div className="stat"><span>문제 은행</span><b>{state.bank.length}<small>문항</small></b></div>
        <div className="stat"><span>이번 달 AI 비용(예상)</span><b>{monthCost.toLocaleString()}<small>원 · {monthSets}세트</small></b></div>
      </section>

      <div className="grid2">
        <section className="card">
          <div className="card-head"><h2>최근 작업</h2><Link to="/create" className="link">새로 만들기 <ArrowRight size={14} /></Link></div>
          <ul className="list">
            {state.sets.slice(0, 6).map((s) => {
              const kept = s.items.filter((q) => q.decision && q.decision !== 'discard').length
              const undecided = s.items.filter((q) => !q.decision).length
              return (
                <li key={s.id}>
                  <Link to={`/sets/${s.id}`} className="list-row">
                    <div>
                      <b>{s.title}</b>
                      <small>{s.createdBy} · {fmtDate(s.createdAt)} · {s.items.length}문항</small>
                    </div>
                    <span className={`pill ${undecided ? '' : 'ok'}`}>{undecided ? `검토 중 ${s.items.length - undecided}/${s.items.length}` : `확정 ${kept}문항`}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="card">
          <div className="card-head"><h2><ClipboardCheck size={17} /> 확인이 필요한 문항</h2><Link to="/admin?tab=review" className="link">승인하러 가기 <ArrowRight size={14} /></Link></div>
          {pending.length === 0 ? <p className="muted">대기 중인 문항이 없습니다.</p> : (
            <ul className="list">
              {pending.map(({ q, s }) => (
                <li key={q.id} className="list-row static">
                  <div>
                    <b>{q.stem}</b>
                    <small>{s.title} · {q.verify?.detail}</small>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="hint">다른 AI의 검증에서 두 번 연속 판정이 엇갈린 문항은 학생용 시험지에 넣기 전에 선생님 승인을 받습니다.</p>
        </section>
      </div>
    </div>
  )
}
