import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, BarChart3, Check, ClipboardCheck, Coins, Pencil, Save, TrendingUp, Users } from 'lucide-react'
import { PERMS, QUALITY_HISTORY, SCHOOLS, TYPES } from '../data'
import { CIRCLED, fmtDate, usage, useStore } from '../store'
import { Empty, QuestionBody } from '../ui'

const TABS = [
  ['accounts', '선생님·학원 설정', Users],
  ['review', '선생님 확인 대기', ClipboardCheck],
  ['trends', '학교별 출제 경향', TrendingUp],
  ['quality', '품질 현황판', BarChart3],
  ['usage', 'AI 사용량·비용', Coins],
]

export default function Admin() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'accounts'
  const { state } = useStore()
  const pending = state.sets.reduce((a, s) => a + s.items.filter((q) => q.check === 'pending').length, 0)
  return (
    <div className="page admin">
      <div className="page-head">
        <div>
          <h1>관리자</h1>
          <p className="muted">원장님 전용 화면입니다. 데모에서는 누구나 볼 수 있게 열어 두었습니다.</p>
        </div>
      </div>
      <nav className="tabs">
        {TABS.map(([k, label, Icon]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setParams({ tab: k })}>
            <Icon size={15} /> {label}{k === 'review' && pending > 0 && <span className="badge">{pending}</span>}
          </button>
        ))}
      </nav>
      {tab === 'accounts' && <Accounts />}
      {tab === 'review' && <Review />}
      {tab === 'trends' && <Trends />}
      {tab === 'quality' && <Quality />}
      {tab === 'usage' && <Usage />}
    </div>
  )
}

function Accounts() {
  const { state, update } = useStore()
  const [ac, setAc] = useState(state.academy)
  const [saved, setSaved] = useState(false)
  return (
    <div className="grid2 wide-left">
      <section className="card">
        <div className="card-head"><h2>선생님 계정</h2><span className="muted">{state.teachers.length} / 6명</span></div>
        <table className="table">
          <thead><tr><th>이름</th><th>담당</th><th>권한</th><th>최근 사용</th><th>이번 달 세트</th></tr></thead>
          <tbody>
            {state.teachers.map((t, i) => (
              <tr key={t.id}>
                <td><b>{t.name}</b></td>
                <td>{t.role}</td>
                <td>
                  <select value={t.perm} disabled={t.role === '원장'} onChange={(e) => update((s) => { s.teachers[i].perm = e.target.value; return s })}>
                    {PERMS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </td>
                <td className="muted">{t.last}</td>
                <td>{t.sets + state.sets.filter((x) => !x.seed && x.createdBy === t.name).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">권한 — 관리자: 모든 화면 / 출제·은행 수정: 문항 만들기와 은행 문항 수정 / 출제: 만들기만 / 열람·인쇄: 조교용</p>
      </section>
      <section className="card">
        <div className="card-head"><h2>학원명·PDF 머리글</h2></div>
        <div className="form">
          <label>학원명<input value={ac.name} onChange={(e) => { setAc({ ...ac, name: e.target.value }); setSaved(false) }} /></label>
          <label>시험지 머리글<input value={ac.header} onChange={(e) => { setAc({ ...ac, header: e.target.value }); setSaved(false) }} /></label>
          <label>바닥글<input value={ac.footer} onChange={(e) => { setAc({ ...ac, footer: e.target.value }); setSaved(false) }} /></label>
        </div>
        <div className="header-preview">
          <div className="ph-top"><span>{ac.name}</span><span>{ac.header}</span></div>
          <b>한빛고 고2 국어 변형 문제</b>
          <small>{ac.footer}</small>
        </div>
        <button className="btn primary" onClick={() => { update((s) => { s.academy = ac; return s }); setSaved(true) }}><Save size={15} /> {saved ? '저장됨' : '저장'}</button>
      </section>
    </div>
  )
}

function Review() {
  const { state, updateItem } = useStore()
  const rows = state.sets.flatMap((s) => s.items.filter((q) => q.verify?.kind === 'unresolved').map((q) => ({ s, q })))
  const pending = rows.filter((r) => r.q.check === 'pending')
  const done = rows.filter((r) => r.q.check !== 'pending')
  return (
    <div>
      <p className="muted">다른 AI 검증에서 다시 만들어도 판정이 엇갈린 문항입니다. 승인하면 학생용 시험지에 들어가고, 반려하면 그 세트에서 빠집니다.</p>
      {pending.length === 0 && <Empty>대기 중인 문항이 없습니다.</Empty>}
      {pending.map(({ s, q }) => (
        <article key={q.id} className="card review-card">
          <div className="rc-head">
            <Link to={`/sets/${s.id}`} className="link">{s.title}</Link>
            <span className="muted">{s.createdBy} · {fmtDate(s.createdAt)}</span>
          </div>
          <div className="check-box"><p><AlertTriangle size={14} /> <b>엇갈린 이유</b> {q.verify.detail}</p></div>
          <QuestionBody q={q} num="" showAnswer />
          <p className="small"><b>정답 {CIRCLED[q.answer - 1]}</b> {q.explanation}</p>
          <div className="row gap">
            <button className="btn ok" onClick={() => updateItem(s.id, q.id, { check: 'approved', decision: q.decision || 'keep' })}><Check size={15} /> 승인</button>
            <button className="btn" onClick={() => updateItem(s.id, q.id, { check: 'rejected', decision: 'discard', reason: '정답 시비 소지' })}>반려</button>
          </div>
        </article>
      ))}
      {done.length > 0 && (
        <section className="card">
          <h3>처리한 문항</h3>
          <ul className="list">
            {done.map(({ s, q }) => (
              <li key={q.id} className="list-row static">
                <div><b>{q.stem}</b><small>{s.title}</small></div>
                <div className="row gap">
                  <span className={`pill ${q.check === 'approved' ? 'ok' : 'warn'}`}>{q.check === 'approved' ? '승인' : '반려'}</span>
                  <button className="btn ghost sm" onClick={() => updateItem(s.id, q.id, { check: 'pending', decision: null, reason: '' })}>되돌리기</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Trends() {
  const { state, update } = useStore()
  const [school, setSchool] = useState(SCHOOLS[0])
  const [edit, setEdit] = useState(null)
  const t = state.trends[school]
  const save = () => {
    update((s) => { s.trends[school] = { ...edit, updated: `${fmtDate(new Date().toISOString()).split(' ')[0]} · ${s.me} 수정` }; return s })
    setEdit(null)
  }
  const cur = edit || t
  return (
    <div>
      <div className="seg big">
        {SCHOOLS.map((s) => <button key={s} className={school === s ? 'on' : ''} onClick={() => { setSchool(s); setEdit(null) }}>{s}</button>)}
      </div>
      <section className="card trend-card">
        <div className="card-head">
          <h2>{school} 출제 경향</h2>
          <span className="muted small">{t.updated}</span>
          <span className="grow" />
          {edit ? (
            <><button className="btn ghost sm" onClick={() => setEdit(null)}>취소</button><button className="btn primary sm" onClick={save}><Save size={14} /> 저장</button></>
          ) : <button className="btn sm" onClick={() => setEdit(structuredClone(t))}><Pencil size={14} /> 수정</button>}
        </div>
        {edit ? <textarea rows={2} value={cur.summary} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} /> : <p className="trend-summary">{t.summary}</p>}
        <div className="trend-grid">
          <div>
            <h3>자주 나오는 유형</h3>
            {cur.types.map(([name, pct], i) => (
              <div key={i} className="hbar">
                {edit ? (
                  <select value={name} onChange={(e) => { const types = edit.types.map((x, j) => (j === i ? [e.target.value, x[1]] : x)); setEdit({ ...edit, types }) }}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select>
                ) : <span className="hbar-label">{name}</span>}
                <div className="hbar-track"><span style={{ width: `${pct * 2.5}%` }} /></div>
                {edit ? <input type="number" className="num" value={pct} onChange={(e) => { const types = edit.types.map((x, j) => (j === i ? [x[0], Number(e.target.value) || 0] : x)); setEdit({ ...edit, types }) }} /> : <b>{pct}%</b>}
              </div>
            ))}
          </div>
          <div>
            <h3>난이도 비율</h3>
            <div className="ratio">
              {['상', '중', '하'].map((lv) => <span key={lv} className={`ratio-seg lv-${lv === '상' ? 'h' : lv === '중' ? 'm' : 'l'}`} style={{ flex: cur.ratio[lv] || 0.001 }}>{lv} {cur.ratio[lv]}%</span>)}
            </div>
            {edit && (
              <div className="row gap">
                {['상', '중', '하'].map((lv) => <label key={lv} className="inline">{lv}<input type="number" className="num" value={edit.ratio[lv]} onChange={(e) => setEdit({ ...edit, ratio: { ...edit.ratio, [lv]: Number(e.target.value) || 0 } })} /></label>)}
              </div>
            )}
            <h3>선지 구성</h3>
            {edit ? <textarea rows={3} value={cur.choiceStyle} onChange={(e) => setEdit({ ...edit, choiceStyle: e.target.value })} /> : <p>{t.choiceStyle}</p>}
          </div>
        </div>
        <p className="hint">이 카드는 문항을 만들 때 출제 계획 단계에 그대로 반영됩니다. 기출을 새로 올리면 AI가 다시 분석해 고칠 점을 제안합니다.</p>
      </section>
    </div>
  )
}

function Quality() {
  const { state } = useStore()
  const all = state.sets.flatMap((s) => s.items.map((q) => ({ q, s }))).filter(({ q }) => q.decision)
  const rate = (arr) => (arr.length ? Math.round((arr.filter(({ q }) => q.decision === 'keep').length / arr.length) * 100) : null)
  const months = [...QUALITY_HISTORY.months, '12월']
  const lines = SCHOOLS.map((sc) => {
    const r = rate(all.filter(({ s }) => s.school === sc))
    return { sc, vals: [...QUALITY_HISTORY.bySchool[sc], r ?? QUALITY_HISTORY.bySchool[sc].at(-1)], live: r !== null }
  })
  const discards = { ...QUALITY_HISTORY.discards }
  all.forEach(({ q }) => { if (q.decision === 'discard' && q.reason) discards[q.reason] = (discards[q.reason] || 0) + 1 })
  const maxD = Math.max(...Object.values(discards))
  const colors = ['#6446bc', '#c2783a', '#3f7d64']
  const W = 520, H = 220, x0 = 40, y0 = 20, ys = (v) => y0 + (H - 50) * (1 - (v - 40) / 60)
  const xs = (i) => x0 + i * ((W - x0 - 30) / (months.length - 1))
  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head"><h2>학교별 '그대로 쓴 비율' 추이</h2></div>
        <svg viewBox={`0 0 ${W} ${H}`} className="chart">
          {[40, 60, 80, 100].map((v) => <g key={v}><line x1={x0} x2={W - 20} y1={ys(v)} y2={ys(v)} stroke="#e4e2dc" /><text x={x0 - 8} y={ys(v) + 4} fontSize="11" textAnchor="end" fill="#888">{v}%</text></g>)}
          {months.map((m, i) => <text key={m} x={xs(i)} y={H - 10} fontSize="11" textAnchor="middle" fill="#666">{m}</text>)}
          {lines.map(({ sc, vals }, li) => (
            <g key={sc}>
              <polyline fill="none" stroke={colors[li]} strokeWidth="2.2" points={vals.map((v, i) => `${xs(i)},${ys(v)}`).join(' ')} />
              {vals.map((v, i) => <circle key={i} cx={xs(i)} cy={ys(v)} r={i === vals.length - 1 ? 4.5 : 3} fill={colors[li]}><title>{sc} {months[i]} {v}%</title></circle>)}
            </g>
          ))}
        </svg>
        <div className="legend">{lines.map(({ sc, vals, live }, i) => <span key={sc}><i style={{ background: colors[i] }} />{sc} {vals.at(-1)}%{live ? ' (이번 달 실제 작업 반영)' : ''}</span>)}</div>
      </section>
      <section className="card">
        <div className="card-head"><h2>유형별 '그대로 쓴 비율'</h2><span className="muted small">최근 3개월</span></div>
        {QUALITY_HISTORY.byType.map(([t, p]) => (
          <div key={t} className="hbar"><span className="hbar-label">{t}</span><div className="hbar-track"><span style={{ width: `${p}%` }} className={p < 60 ? 'low' : ''} /></div><b>{p}%</b></div>
        ))}
        <p className="hint">보기 적용·자료 해석 문항은 선생님이 고치거나 버리는 경우가 많아, 이 유형의 출제 지침을 먼저 보완하는 것이 좋습니다.</p>
      </section>
      <section className="card span2">
        <div className="card-head"><h2>버림 이유 통계</h2><span className="muted small">누적 · 이 데모에서 버린 문항도 더해집니다</span></div>
        <div className="discard-grid">
          {Object.entries(discards).sort((a, b) => b[1] - a[1]).map(([r, n]) => (
            <div key={r} className="hbar"><span className="hbar-label">{r}</span><div className="hbar-track"><span style={{ width: `${(n / maxD) * 100}%` }} className="accent" /></div><b>{n}건</b></div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Usage() {
  const { state, update } = useStore()
  const u = usage(state)
  const [limit, setLimit] = useState(state.limit)
  const pct = Math.round((u.cost / state.limit) * 100)
  const level = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok'
  const avg = Math.round(u.cost / Math.max(u.sets, 1))
  const today = new Date()
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const forecast = Math.round((u.cost / today.getDate()) * daysInMonth)
  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head"><h2>이번 달 사용량</h2></div>
        <div className="stat-row in-card">
          <div className="stat"><span>만든 세트</span><b>{u.sets}<small>세트</small></b></div>
          <div className="stat"><span>예상 비용</span><b>{u.cost.toLocaleString()}<small>원</small></b></div>
          <div className="stat"><span>세트당 평균</span><b>{avg.toLocaleString()}<small>원</small></b></div>
        </div>
        <div className={`meter ${level}`}>
          <div className="meter-track"><span style={{ width: `${Math.min(pct, 100)}%` }} /></div>
          <div className="meter-label"><span>월 한도 {state.limit.toLocaleString()}원 중 {pct}% 사용</span><span>월말 예상 {forecast.toLocaleString()}원</span></div>
        </div>
        {level !== 'ok' && <p className={`alert ${level}`}><AlertTriangle size={15} /> {level === 'over' ? '월 한도를 넘었습니다. 새 세트를 만들 때 원장님 확인을 받도록 바뀝니다.' : '한도의 80%를 넘었습니다. 선생님들께 알림이 갑니다.'}</p>}
        {forecast > state.limit && level === 'ok' && <p className="alert warn"><AlertTriangle size={15} /> 지금 속도라면 월말에 한도를 넘을 수 있습니다.</p>}
        <p className="hint">비용은 세트 하나에 300~700원(문항 수에 따라)으로 가정한 예상치입니다. 실제 청구액은 AI 회사 요금표에 따라 달라집니다.</p>
      </section>
      <section className="card">
        <div className="card-head"><h2>월 한도 설정</h2></div>
        <div className="form">
          <label>월 한도(원)<input type="number" step="1000" value={limit} onChange={(e) => setLimit(Number(e.target.value) || 0)} /></label>
          <div className="row gap">
            {[20000, 30000, 50000].map((v) => <button key={v} className="btn sm" onClick={() => setLimit(v)}>{v.toLocaleString()}원</button>)}
          </div>
          <button className="btn primary" onClick={() => update((s) => { s.limit = limit; return s })}><Save size={15} /> 한도 저장</button>
        </div>
        <h3>선생님별 이번 달 세트</h3>
        <table className="table">
          <tbody>
            {state.teachers.map((t) => {
              const n = t.sets + state.sets.filter((x) => !x.seed && x.createdBy === t.name).length
              return <tr key={t.id}><td>{t.name}</td><td><div className="hbar-track"><span style={{ width: `${(n / 20) * 100}%` }} /></div></td><td>{n}세트</td></tr>
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
