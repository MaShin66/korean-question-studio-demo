import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArchiveRestore, Check, ChevronDown, ChevronRight, Database, Pencil, Printer, RefreshCw, ShieldCheck, Trash2, Undo2 } from 'lucide-react'
import { CIRCLED, fmtDate, useStore, visibleItems } from '../store'
import { DISCARD_REASONS, LEVELS, TYPES } from '../data'
import { Empty, LevelTag, Modal, PassageText, QuestionBody } from '../ui'

export default function SetResult() {
  const { id } = useParams()
  const { state, updateItem, saveSetToBank } = useStore()
  const nav = useNavigate()
  const set = state.sets.find((s) => s.id === id)
  const [editing, setEditing] = useState(null)
  const [discarding, setDiscarding] = useState(null)
  const [openP, setOpenP] = useState({})

  if (!set) return <div className="page"><Empty>세트를 찾을 수 없습니다. <Link to="/">홈으로</Link></Empty></div>

  // 번호: 버림·반려를 뺀 문항에만 차례로 매김
  const numbered = {}
  let n = 0
  set.items.forEach((q) => { if (q.decision !== 'discard' && q.check !== 'rejected') numbered[q.id] = ++n })
  const live = visibleItems(set, 'teacher')
  const dist = [0, 0, 0, 0, 0]
  live.forEach((q) => dist[q.answer - 1]++)
  const maxD = Math.max(...dist, 1)
  const skew = live.length >= 5 && Math.max(...dist) / live.length > 0.4
  const cnt = (d) => set.items.filter((q) => q.decision === d).length
  const undecided = set.items.filter((q) => !q.decision && q.check !== 'rejected').length
  const pending = set.items.filter((q) => q.check === 'pending').length

  return (
    <div className="page result">
      <div className="page-head">
        <div>
          <p className="eyebrow"><Link to="/">홈</Link> / 만든 세트</p>
          <h1>{set.title}</h1>
          <p className="muted">{set.school} {set.grade} · {set.createdBy} · {fmtDate(set.createdAt)} · 지문 {set.passages.length}개</p>
        </div>
        <div className="row gap">
          <button className="btn" disabled={set.savedToBank} onClick={() => saveSetToBank(set.id)}>
            <Database size={15} /> {set.savedToBank ? '문제 은행에 저장됨' : '버린 문항 빼고 문제 은행에 저장'}
          </button>
          <button className="btn primary" onClick={() => nav(`/sets/${set.id}/print`)}><Printer size={15} /> PDF 미리보기·인쇄</button>
        </div>
      </div>

      <div className="result-layout">
        <aside className="side no-print">
          <div className="card">
            <h3>정답 번호 분포</h3>
            <div className="dist">
              {dist.map((d, i) => (
                <div key={i} className="dist-col">
                  <div className="dist-bar"><span style={{ height: `${(d / maxD) * 100}%` }} /></div>
                  <b>{d}</b>
                  <small>{CIRCLED[i]}</small>
                </div>
              ))}
            </div>
            {skew ? <p className="hint warn"><AlertTriangle size={13} /> 한 번호에 정답이 몰려 있습니다. 선지 순서를 바꾸는 것을 고려해 보세요.</p> : <p className="hint">시험지에 들어갈 {live.length}문항 기준</p>}
          </div>
          <div className="card">
            <h3>검토 현황</h3>
            <ul className="kv">
              <li><span>그대로 씀</span><b>{cnt('keep')}</b></li>
              <li><span>고쳐 씀</span><b>{cnt('edit')}</b></li>
              <li><span>버림</span><b>{cnt('discard')}</b></li>
              <li><span>아직 안 정함</span><b>{undecided}</b></li>
              <li className={pending ? 'warn' : ''}><span>선생님 확인 대기</span><b>{pending}</b></li>
            </ul>
            {pending > 0 && <p className="hint">확인 대기 문항은 승인 전까지 학생용 시험지에서 빠집니다.</p>}
          </div>
          {set.notes?.length > 0 && <div className="card">{set.notes.map((x) => <p key={x} className="hint">{x}</p>)}</div>}
        </aside>

        <div className="items">
          {set.passages.map((p, pi) => {
            const qs = set.items.filter((q) => q.passageIdx === pi)
            if (!qs.length) return null
            const open = openP[pi]
            return (
              <section key={pi} className="pgroup">
                <button className="pgroup-head" onClick={() => setOpenP((o) => ({ ...o, [pi]: !o[pi] }))}>
                  {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <b>지문 {pi + 1}. {p.title}</b>
                  {p.custom && <span className="tag">직접 넣은 지문 · 예시 문항으로 대신</span>}
                  <small>{open ? '지문 접기' : '지문 펼쳐 보기'}</small>
                </button>
                {open && <div className="pgroup-passage"><PassageText passage={p} /></div>}
                {qs.map((q) => (
                  <ItemCard
                    key={q.id}
                    q={q}
                    num={numbered[q.id]}
                    onDecide={(d) => (d === 'discard' ? setDiscarding(q) : updateItem(set.id, q.id, { decision: d, reason: '' }))}
                    onEdit={() => setEditing(q)}
                    onUndo={() => updateItem(set.id, q.id, { decision: null, reason: '' })}
                    onCheck={(v) => updateItem(set.id, q.id, v === 'rejected' ? { check: 'rejected', decision: 'discard', reason: '정답 시비 소지' } : { check: 'approved' })}
                  />
                ))}
              </section>
            )
          })}
        </div>
      </div>

      {editing && <ItemEditor q={editing} onClose={() => setEditing(null)} onSave={(p) => { updateItem(set.id, editing.id, { ...p, decision: 'edit' }); setEditing(null) }} />}
      {discarding && <DiscardDialog onClose={() => setDiscarding(null)} onSave={(reason) => { updateItem(set.id, discarding.id, { decision: 'discard', reason }); setDiscarding(null) }} />}
    </div>
  )
}

function ItemCard({ q, num, onDecide, onEdit, onUndo, onCheck }) {
  const [showBefore, setShowBefore] = useState(false)
  const out = q.decision === 'discard' || q.check === 'rejected'
  return (
    <article className={`item-card ${out ? 'out' : ''} ${q.check === 'pending' ? 'pending' : ''}`}>
      <div className="ic-tags">
        <span className="ic-num">{out ? '뺌' : `${num}번`}</span>
        <LevelTag level={q.level} />
        <span className="tag">{q.type}</span>
        {q.origin === 'bank' && <span className="tag blue"><ArchiveRestore size={12} /> 문제 은행</span>}
        {q.origin === 'ai' && !q.verify && <span className="tag ok"><ShieldCheck size={12} /> 검증 통과</span>}
        {q.verify?.kind === 'fixed' && <button className="tag blue as-btn" onClick={() => setShowBefore((v) => !v)}><RefreshCw size={12} /> {q.verify.issue} → 다시 만듦</button>}
        {q.check === 'pending' && <span className="tag warn"><AlertTriangle size={12} /> 선생님 확인 대기</span>}
        {q.check === 'approved' && <span className="tag ok"><Check size={12} /> 선생님 승인</span>}
        {q.check === 'rejected' && <span className="tag red">반려됨</span>}
        <span className="grow" />
        {q.decision === 'keep' && <span className="decided keep">그대로 씀</span>}
        {q.decision === 'edit' && <span className="decided edit">고쳐 씀</span>}
        {q.decision === 'discard' && <span className="decided discard">버림 · {q.reason}</span>}
      </div>

      {showBefore && q.verify?.before && (
        <div className="before-box">
          <b>처음 만든 선지(검증에서 걸림)</b>
          {Object.entries(q.verify.before).map(([k, v]) => <p key={k}><s>{CIRCLED[k - 1]} {v}</s></p>)}
          <small>{q.verify.detail}</small>
        </div>
      )}
      {q.check === 'pending' && (
        <div className="check-box">
          <p><b>판정이 엇갈린 이유</b> {q.verify.detail}</p>
          <div className="row gap">
            <button className="btn sm ok" onClick={() => onCheck('approved')}><Check size={14} /> 승인 (학생용에 넣기)</button>
            <button className="btn sm" onClick={() => onCheck('rejected')}>반려</button>
          </div>
        </div>
      )}

      <QuestionBody q={q} num={out ? '–' : num} showAnswer />
      <div className="ic-explain">
        <p><b>정답 {CIRCLED[q.answer - 1]}</b> {q.explanation}</p>
        <p className="evidence">근거 위치: {q.evidence}</p>
      </div>

      <div className="ic-actions">
        {out ? (
          <button className="btn sm ghost" onClick={onUndo}><Undo2 size={14} /> 되살리기</button>
        ) : (
          <>
            <button className={`btn sm ${q.decision === 'keep' ? 'on-keep' : ''}`} onClick={() => onDecide('keep')}><Check size={14} /> 그대로 씀</button>
            <button className={`btn sm ${q.decision === 'edit' ? 'on-edit' : ''}`} onClick={onEdit}><Pencil size={14} /> 고쳐 씀</button>
            <button className="btn sm" onClick={() => onDecide('discard')}><Trash2 size={14} /> 버림</button>
          </>
        )}
      </div>
    </article>
  )
}

export function ItemEditor({ q, onClose, onSave, title = '문항 고치기' }) {
  const [f, setF] = useState({ stem: q.stem, box: q.box || '', choices: [...q.choices], answer: q.answer, explanation: q.explanation, evidence: q.evidence, level: q.level, type: q.type })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      title={title}
      wide
      onClose={onClose}
      footer={<><button className="btn ghost" onClick={onClose}>취소</button><button className="btn primary" onClick={() => onSave(f)}>저장</button></>}
    >
      <div className="form">
        <div className="row gap">
          <label>난이도<select value={f.level} onChange={(e) => set('level', e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label>유형<select value={f.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map((l) => <option key={l}>{l}</option>)}</select></label>
        </div>
        <label>발문<input value={f.stem} onChange={(e) => set('stem', e.target.value)} /></label>
        <label>&lt;보기&gt; (없으면 비워 두세요)<textarea rows={3} value={f.box} onChange={(e) => set('box', e.target.value)} /></label>
        <div className="choice-edit">
          <span className="lbl">선지 (동그라미를 눌러 정답 지정)</span>
          {f.choices.map((c, i) => (
            <div key={i} className="choice-row">
              <button type="button" className={`circ-btn ${f.answer === i + 1 ? 'on' : ''}`} onClick={() => set('answer', i + 1)}>{CIRCLED[i]}</button>
              <input value={c} onChange={(e) => set('choices', f.choices.map((x, j) => (j === i ? e.target.value : x)))} />
            </div>
          ))}
        </div>
        <label>해설<textarea rows={4} value={f.explanation} onChange={(e) => set('explanation', e.target.value)} /></label>
        <label>정답 근거 위치<input value={f.evidence} onChange={(e) => set('evidence', e.target.value)} /></label>
      </div>
    </Modal>
  )
}

function DiscardDialog({ onClose, onSave }) {
  const [r, setR] = useState(DISCARD_REASONS[0])
  return (
    <Modal title="이 문항을 버릴까요?" onClose={onClose} footer={<><button className="btn ghost" onClick={onClose}>취소</button><button className="btn danger" onClick={() => onSave(r)}>버리기</button></>}>
      <p className="muted">버린 이유는 품질 현황판에 모여 다음 출제를 개선하는 데 쓰입니다. 남은 문항 번호는 자동으로 다시 매겨집니다.</p>
      <div className="radio-list">
        {DISCARD_REASONS.map((x) => (
          <label key={x}><input type="radio" checked={r === x} onChange={() => setR(x)} /> {x}</label>
        ))}
      </div>
    </Modal>
  )
}
