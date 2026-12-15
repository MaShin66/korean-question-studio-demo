import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { CIRCLED, useStore, visibleItems } from '../store'
import { Empty, PassageText, QuestionBody } from '../ui'

export default function PrintView() {
  const { id } = useParams()
  const { state } = useStore()
  const set = state.sets.find((s) => s.id === id)
  const [mode, setMode] = useState('student')
  const [cols, setCols] = useState(2)
  if (!set) return <div className="page"><Empty>세트를 찾을 수 없습니다.</Empty></div>

  const items = visibleItems(set, mode)
  const hidden = set.items.filter((q) => q.check === 'pending').length
  const numOf = new Map(items.map((q, i) => [q.id, i + 1]))
  const groups = set.passages.map((p, pi) => ({ p, qs: items.filter((q) => q.passageIdx === pi) })).filter((g) => g.qs.length)
  const { academy } = state

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <Link to={`/sets/${set.id}`} className="btn ghost sm"><ArrowLeft size={14} /> 세트로 돌아가기</Link>
        <div className="seg">
          <button className={mode === 'student' ? 'on' : ''} onClick={() => setMode('student')}>학생용</button>
          <button className={mode === 'teacher' ? 'on' : ''} onClick={() => setMode('teacher')}>교사용(확인 대기 포함)</button>
        </div>
        <div className="seg">
          <button className={cols === 2 ? 'on' : ''} onClick={() => setCols(2)}>2단</button>
          <button className={cols === 1 ? 'on' : ''} onClick={() => setCols(1)}>1단</button>
        </div>
        <span className="grow" />
        {mode === 'student' && hidden > 0 && <span className="hint warn">선생님 확인 대기 {hidden}문항은 학생용에서 빠졌습니다</span>}
        <button className="btn primary" onClick={() => window.print()}><Printer size={15} /> 인쇄 / PDF로 저장</button>
      </div>
      <p className="print-tip no-print">인쇄 창에서 대상을 <b>PDF로 저장</b>으로 고르면 PDF 파일이 됩니다. 정답과 해설은 다음 장부터 나옵니다.</p>

      <div className="paper">
        <header className="paper-head">
          <div className="ph-top"><span>{academy.name}</span><span>{academy.header}</span></div>
          <h1>{set.school} {set.grade} 국어 변형 문제</h1>
          <div className="ph-meta">
            <span>지문 {groups.length}개 · {items.length}문항</span>
            <span className="name-box">반 ____ 번호 ____ 이름 ____________</span>
          </div>
        </header>
        <div className={`paper-body cols-${cols}`}>
          {groups.map(({ p, qs }) => {
            const a = numOf.get(qs[0].id)
            const b = numOf.get(qs[qs.length - 1].id)
            return (
              <section key={p.title + a} className="pp-group">
                <p className="pp-direct">[{a === b ? a : `${a}~${b}`}] 다음 글을 읽고 물음에 답하시오.</p>
                <div className="pp-passage"><PassageText passage={p} figureWidth={250} /></div>
                {qs.map((q) => (
                  <div key={q.id} className="pp-q">
                    {mode === 'teacher' && q.check === 'pending' && <span className="pp-flag">선생님 확인 대기</span>}
                    <QuestionBody q={q} num={numOf.get(q.id)} />
                  </div>
                ))}
              </section>
            )
          })}
        </div>
        <footer className="paper-foot">{academy.footer}</footer>
      </div>

      <div className="paper answers">
        <header className="paper-head small">
          <div className="ph-top"><span>{academy.name}</span><span>{set.school} {set.grade}</span></div>
          <h1>정답과 해설</h1>
        </header>
        <table className="ans-table">
          <tbody>
            {chunk(items, 10).map((row, ri) => (
              <tr key={ri}>
                {row.map((q) => <td key={q.id}><small>{numOf.get(q.id)}</small><b>{CIRCLED[q.answer - 1]}</b></td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ans-list">
          {items.map((q) => (
            <div key={q.id} className="ans-item">
              <p><b>{numOf.get(q.id)}. 정답 {CIRCLED[q.answer - 1]}</b> <span className="ans-meta">{q.type} · 난이도 {q.level}</span></p>
              <p>{q.explanation}</p>
              <p className="evidence">근거: {q.evidence}</p>
            </div>
          ))}
        </div>
        <footer className="paper-foot">{academy.footer}</footer>
      </div>
    </div>
  )
}

function chunk(arr, n) {
  const out = []
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n))
  return out
}
