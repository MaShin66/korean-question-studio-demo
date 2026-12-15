import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileStack, History, Pencil, Search, X } from 'lucide-react'
import { GRADES, LEVELS, PASSAGES, SCHOOLS, TYPES } from '../data'
import { CIRCLED, fmtDate, uid, useStore } from '../store'
import { Empty, LevelTag, Modal, PassageText, QuestionBody } from '../ui'
import { ItemEditor } from './SetResult'

const passageOf = (b) => b.customPassage || PASSAGES[b.passageKey]

export default function Bank() {
  const { state, updateBank, addSet } = useStore()
  const nav = useNavigate()
  const [f, setF] = useState({ school: '', grade: '', level: '', type: '', source: '', q: '' })
  const [sel, setSel] = useState([])
  const [open, setOpen] = useState(null)
  const [editing, setEditing] = useState(null)

  const list = useMemo(() => state.bank.filter((b) => {
    if (f.school && b.school !== f.school) return false
    if (f.grade && b.grade !== f.grade) return false
    if (f.level && b.level !== f.level) return false
    if (f.type && b.type !== f.type) return false
    if (f.source && b.source !== f.source) return false
    if (f.q) {
      const hay = [b.stem, b.box, ...b.choices, passageOf(b).title].join(' ')
      if (!hay.includes(f.q.trim())) return false
    }
    return true
  }), [state.bank, f])

  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allOn = list.length > 0 && list.every((b) => sel.includes(b.id))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const usedTypes = TYPES.filter((t) => state.bank.some((b) => b.type === t))

  const bundle = () => {
    const chosen = state.bank.filter((b) => sel.includes(b.id))
    const passages = []
    const items = chosen.map((b) => {
      const P = passageOf(b)
      let pi = passages.findIndex((p) => p.text === P.text)
      if (pi < 0) { passages.push({ title: P.title, text: P.text, figure: P.figure || null, poolKey: b.passageKey, custom: !!b.customPassage }); pi = passages.length - 1 }
      return { ...b, id: uid('q'), bankId: b.id, passageIdx: pi, origin: 'bank', decision: 'keep', check: null, verify: null }
    }).sort((a, b) => a.passageIdx - b.passageIdx)
    const schools = [...new Set(chosen.map((b) => b.school))]
    const grades = [...new Set(chosen.map((b) => b.grade))]
    const s = {
      id: uid('set'), title: `문제 은행 묶음 · ${chosen.length}문항`, school: schools.length === 1 ? schools[0] : '여러 학교', grade: grades.length === 1 ? grades[0] : '',
      createdAt: new Date().toISOString(), createdBy: state.me, passages, items, notes: [], cost: 0, savedToBank: true, fromBank: true,
    }
    addSet(s)
    nav(`/sets/${s.id}/print`)
  }

  return (
    <div className="page bank">
      <div className="page-head">
        <div>
          <h1>문제 은행</h1>
          <p className="muted">기출 문항과 직접 만든 새 문항을 학교·학년·난이도·유형으로 찾아 골라 시험지로 묶습니다.</p>
        </div>
      </div>

      <section className="card filters">
        <div className="search">
          <Search size={16} />
          <input placeholder="발문·선지·작품 이름으로 검색 (예: 진달래꽃, 역선택)" value={f.q} onChange={(e) => set('q', e.target.value)} />
          {f.q && <button className="icon-btn" onClick={() => set('q', '')} aria-label="검색어 지우기"><X size={14} /></button>}
        </div>
        <select value={f.school} onChange={(e) => set('school', e.target.value)}><option value="">학교 전체</option>{SCHOOLS.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.grade} onChange={(e) => set('grade', e.target.value)}><option value="">학년 전체</option>{GRADES.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.level} onChange={(e) => set('level', e.target.value)}><option value="">난이도 전체</option>{LEVELS.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.type} onChange={(e) => set('type', e.target.value)}><option value="">유형 전체</option>{usedTypes.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.source} onChange={(e) => set('source', e.target.value)}><option value="">출처 전체</option><option>기출</option><option>새 문항</option></select>
        {Object.values(f).some(Boolean) && <button className="btn ghost sm" onClick={() => setF({ school: '', grade: '', level: '', type: '', source: '', q: '' })}>필터 초기화</button>}
      </section>

      <div className="bank-bar">
        <label className="check"><input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? sel.filter((id) => !list.some((b) => b.id === id)) : [...new Set([...sel, ...list.map((b) => b.id)])])} /> 보이는 문항 모두 선택</label>
        <span className="muted">{list.length}문항 표시 · 전체 {state.bank.length}문항</span>
        <span className="grow" />
        {sel.length > 0 && <button className="btn ghost sm" onClick={() => setSel([])}>선택 해제</button>}
        <button className="btn primary" disabled={!sel.length} onClick={bundle}><FileStack size={15} /> 선택한 {sel.length}문항 PDF로 묶기</button>
      </div>

      {list.length === 0 ? <Empty>조건에 맞는 문항이 없습니다.</Empty> : (
        <table className="bank-table">
          <thead><tr><th /><th>문항</th><th>작품·지문</th><th>학교·학년</th><th>난이도</th><th>유형</th><th>출처</th><th>최근 수정</th></tr></thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.id} className={sel.includes(b.id) ? 'sel' : ''}>
                <td><input type="checkbox" checked={sel.includes(b.id)} onChange={() => toggle(b.id)} aria-label="문항 선택" /></td>
                <td className="stem-cell"><button className="link-btn" onClick={() => setOpen(b)}>{b.stem}</button></td>
                <td>{passageOf(b).title.split(' — ')[0]}</td>
                <td>{b.school} {b.grade}</td>
                <td><LevelTag level={b.level} /></td>
                <td>{b.type}</td>
                <td><span className={`tag ${b.source === '기출' ? '' : 'blue'}`}>{b.source}</span></td>
                <td className="muted small">{b.history?.[0] ? `${b.history[0].who} · ${fmtDate(b.history[0].when)}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {open && (() => {
        const b = state.bank.find((x) => x.id === open.id)
        return (
          <Modal title={`${b.school} ${b.grade} · ${b.type}`} wide onClose={() => setOpen(null)} footer={<>
            <label className="check"><input type="checkbox" checked={sel.includes(b.id)} onChange={() => toggle(b.id)} /> 시험지에 담기</label>
            <span className="grow" />
            <button className="btn" onClick={() => setEditing(b)}><Pencil size={14} /> 수정</button>
            <button className="btn primary" onClick={() => setOpen(null)}>닫기</button>
          </>}>
            <div className="bank-detail">
              <div className="bd-passage"><b>{passageOf(b).title}</b><PassageText passage={passageOf(b)} figureWidth={240} /></div>
              <div>
                <QuestionBody q={b} num="" showAnswer />
                <div className="ic-explain"><p><b>정답 {CIRCLED[b.answer - 1]}</b> {b.explanation}</p><p className="evidence">근거 위치: {b.evidence}</p></div>
                <div className="history">
                  <h4><History size={14} /> 수정 기록</h4>
                  <ul>{(b.history || []).map((h, i) => <li key={i}><b>{h.who}</b> <span>{fmtDate(h.when)}</span> {h.what}</li>)}</ul>
                </div>
              </div>
            </div>
          </Modal>
        )
      })()}

      {editing && (
        <ItemEditor q={editing} title="문제 은행 문항 수정" onClose={() => setEditing(null)} onSave={(p) => {
          const changed = []
          if (p.stem !== editing.stem) changed.push('발문')
          if (p.box !== (editing.box || '')) changed.push('<보기>')
          p.choices.forEach((c, i) => { if (c !== editing.choices[i]) changed.push(`선지 ${CIRCLED[i]}`) })
          if (p.answer !== editing.answer) changed.push('정답')
          if (p.explanation !== editing.explanation) changed.push('해설')
          if (p.evidence !== editing.evidence) changed.push('근거 위치')
          if (p.level !== editing.level) changed.push('난이도')
          if (p.type !== editing.type) changed.push('유형')
          if (changed.length) updateBank(editing.id, p, `${changed.join(', ')} 수정`)
          setEditing(null)
        }} />
      )}
    </div>
  )
}
