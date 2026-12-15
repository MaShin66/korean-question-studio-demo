import { useEffect } from 'react'
import { X } from 'lucide-react'
import { CIRCLED } from './store'
import { Figure } from './figures'

export function Modal({ title, onClose, children, wide, footer }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="닫기"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function PassageText({ passage, figureWidth = 280 }) {
  const isPoem = passage.text.split('\n').filter(Boolean).every((l) => l.length < 40)
  const paras = passage.text.split(/\n\s*\n/)
  return (
    <div className={`passage-text ${isPoem ? 'poem' : 'prose'}`}>
      {paras.map((p, i) => (
        <p key={i}>{isPoem ? p.split('\n').map((l, j) => <span key={j} className="line">{l}</span>) : p}</p>
      ))}
      {passage.figure && <div className="passage-figure"><Figure id={passage.figure} width={figureWidth} /></div>}
    </div>
  )
}

export function QuestionBody({ q, num, showAnswer }) {
  return (
    <div className="q-body">
      <p className="q-stem">{num !== '' && <b className="q-num">{num}.</b>} {q.stem}</p>
      {q.box && <div className="q-box"><span className="q-box-label">&lt;보기&gt;</span>{q.box}</div>}
      <ol className="q-choices">
        {q.choices.map((c, i) => (
          <li key={i} className={showAnswer && q.answer === i + 1 ? 'is-answer' : ''}>
            <span className="circ">{CIRCLED[i]}</span> {c}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function LevelTag({ level }) {
  return <span className={`tag lv-${level === '상' ? 'h' : level === '중' ? 'm' : 'l'}`}>난이도 {level}</span>
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}
