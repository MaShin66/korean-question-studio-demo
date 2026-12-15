import { useState } from 'react'
import { AlertTriangle, Download, Loader2, Printer, Wand2 } from 'lucide-react'
import { MATERIALS, PASSAGES } from '../data'
import { detectPassage, fallbackPool, useStore } from '../store'
import { PassageText } from '../ui'

const OPTIONS = ['jindallae', 'seosi', 'econ']

export default function Materials() {
  const { state } = useStore()
  const [text, setText] = useState(PASSAGES.jindallae.text)
  const [title, setTitle] = useState(PASSAGES.jindallae.title)
  const [phase, setPhase] = useState('input') // input | making | done
  const [tab, setTab] = useState('teacher')
  const [result, setResult] = useState(null)

  const make = () => {
    const key = detectPassage(text)
    const matKey = key && MATERIALS[key] ? key : fallbackPool(text) === 'jindallae' ? 'jindallae' : 'econ'
    setPhase('making')
    setTimeout(() => {
      setResult({ key: matKey, exact: key === matKey, passage: { title: title || '직접 넣은 지문', text } })
      setPhase('done')
    }, 1400)
  }

  const mat = result && MATERIALS[result.key]

  const downloadDoc = () => {
    const html = docHtml(state.academy, result.passage, mat, tab)
    const blob = new Blob(['﻿', html], { type: 'application/msword' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${result.passage.title.split(' — ')[0]}_${tab === 'teacher' ? '교사용' : '학생용'}.doc`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <div className="page materials">
      <div className="page-head no-print">
        <div>
          <h1>수업 자료 만들기</h1>
          <p className="muted">지문을 넣으면 교사용 해설·수업 포인트·발문 예시와 학생용 학습지(빈칸·활동)를 만듭니다. 인쇄(PDF)나 워드 파일로 내려받을 수 있습니다.</p>
        </div>
      </div>

      <div className="mat-layout">
        <section className="card mat-input no-print">
          <label>예시 지문
            <select value={OPTIONS.find((k) => PASSAGES[k].text === text) || ''} onChange={(e) => { const P = PASSAGES[e.target.value]; if (P) { setText(P.text); setTitle(P.title); setPhase('input') } }}>
              <option value="">직접 입력</option>
              {OPTIONS.map((k) => <option key={k} value={k}>{PASSAGES[k].title}</option>)}
            </select>
          </label>
          <label>지문 이름<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>지문<textarea rows={14} value={text} onChange={(e) => { setText(e.target.value); setPhase('input') }} /></label>
          <button className="btn primary lg block" disabled={!text.trim() || phase === 'making'} onClick={make}>
            {phase === 'making' ? <><Loader2 size={18} className="spin" /> 자료 만드는 중…</> : <><Wand2 size={18} /> 수업 자료 만들기</>}
          </button>
        </section>

        <section className="mat-output">
          {phase !== 'done' ? (
            <div className="card mat-placeholder no-print">
              {phase === 'making' ? <><Loader2 size={28} className="spin" /><p>작품 해설과 학습지를 만드는 중입니다…</p></> : <p className="muted">왼쪽에서 지문을 고르고 <b>수업 자료 만들기</b>를 누르세요.</p>}
            </div>
          ) : (
            <>
              <div className="mat-toolbar no-print">
                <div className="seg">
                  <button className={tab === 'teacher' ? 'on' : ''} onClick={() => setTab('teacher')}>교사용</button>
                  <button className={tab === 'student' ? 'on' : ''} onClick={() => setTab('student')}>학생용 학습지</button>
                </div>
                <span className="grow" />
                <button className="btn" onClick={() => window.print()}><Printer size={15} /> 인쇄 / PDF</button>
                <button className="btn primary" onClick={downloadDoc}><Download size={15} /> 워드(.doc) 내려받기</button>
              </div>
              {!result.exact && <p className="hint warn no-print"><AlertTriangle size={13} /> 데모에서는 직접 넣은 지문 대신 비슷한 갈래의 예시 자료를 보여 줍니다. 실제 서비스에서는 넣은 지문으로 만듭니다.</p>}
              <div className="paper mat-paper">
                <header className="paper-head small">
                  <div className="ph-top"><span>{state.academy.name}</span><span>{tab === 'teacher' ? '교사용 수업 자료' : '학생용 학습지'}</span></div>
                  <h1>{result.passage.title}</h1>
                  {tab === 'student' && <div className="ph-meta"><span /><span className="name-box">반 ____ 이름 ____________</span></div>}
                </header>
                {tab === 'teacher' ? <TeacherView mat={mat} /> : <StudentView mat={mat} passage={result.passage} />}
                <footer className="paper-foot">{state.academy.footer}</footer>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function TeacherView({ mat }) {
  const t = mat.teacher
  return (
    <div className="mat-body">
      <h2>작품 해설</h2>
      <p>{t.overview}</p>
      <h2>수업 포인트</h2>
      <ol>{t.points.map((p) => <li key={p}>{p}</li>)}</ol>
      <h2>발문 예시</h2>
      <table className="mat-table">
        <thead><tr><th>발문</th><th>기대 답변</th></tr></thead>
        <tbody>{t.questions.map(([q, a]) => <tr key={q}><td>{q}</td><td>{a}</td></tr>)}</tbody>
      </table>
      <h2>학습지 빈칸 정답</h2>
      <ol>{mat.student.blanks.map(([s, a]) => <li key={s}>{a}</li>)}</ol>
    </div>
  )
}

function StudentView({ mat, passage }) {
  const s = mat.student
  return (
    <div className="mat-body">
      <div className="pp-passage"><PassageText passage={passage} /></div>
      <h2>1. 빈칸 채우기</h2>
      <ol>{s.blanks.map(([q]) => <li key={q}>{q}</li>)}</ol>
      <h2>2. 생각 넓히기</h2>
      <ol>{s.activities.map((a) => <li key={a}>{a}<div className="write-lines"><span /><span /></div></li>)}</ol>
    </div>
  )
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }

function docHtml(academy, passage, mat, tab) {
  const head = `<p style="color:#555;font-size:10pt">${esc(academy.name)} · ${tab === 'teacher' ? '교사용 수업 자료' : '학생용 학습지'}</p><h1 style="font-size:18pt">${esc(passage.title)}</h1>`
  let body = ''
  if (tab === 'teacher') {
    const t = mat.teacher
    body = `<h2>작품 해설</h2><p>${esc(t.overview)}</p><h2>수업 포인트</h2><ol>${t.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
<h2>발문 예시</h2><table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr><th>발문</th><th>기대 답변</th></tr>${t.questions.map(([q, a]) => `<tr><td>${esc(q)}</td><td>${esc(a)}</td></tr>`).join('')}</table>
<h2>학습지 빈칸 정답</h2><ol>${mat.student.blanks.map(([, a]) => `<li>${esc(a)}</li>`).join('')}</ol>`
  } else {
    const s = mat.student
    const ptext = passage.text.split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')
    body = `<p>반 ____ 이름 ____________</p><div style="border:1px solid #999;padding:10pt">${ptext}</div><h2>1. 빈칸 채우기</h2><ol>${s.blanks.map(([q]) => `<li>${esc(q)}</li>`).join('')}</ol>
<h2>2. 생각 넓히기</h2><ol>${s.activities.map((a) => `<li>${esc(a)}<br><br>______________________________________________<br><br></li>`).join('')}</ol>`
  }
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(passage.title)}</title><style>body{font-family:'맑은 고딕',sans-serif;font-size:11pt;line-height:1.6}h2{font-size:13pt;margin-top:16pt}</style></head><body>${head}${body}<p style="color:#777;font-size:9pt">${esc(academy.footer)}</p></body></html>`
}
