import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, ClipboardPaste, FileImage, ImagePlus, Layers, Loader2, Plus, ScanText, Trash2, Wand2 } from 'lucide-react'
import { GRADES, PASSAGES, SCHOOLS } from '../data'
import { buildSet, detectPassage, fallbackPool, uid, useStore } from '../store'
import { Figure, sampleCaptureUrl } from '../figures'
import { Modal } from '../ui'

const DEFAULT_COUNTS = { 상: 1, 중: 2, 하: 1 }

function newCard(partial = {}) {
  return { cid: uid('c'), title: '', text: '', mode: 'text', counts: { ...DEFAULT_COUNTS }, ...partial }
}
function sampleCard(key) {
  const P = PASSAGES[key]
  return newCard({ title: P.title, text: P.text, figure: P.figure || null })
}

export default function Create() {
  const { state, addSet } = useStore()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [school, setSchool] = useState('한빛고')
  const [grade, setGrade] = useState('고2')
  const [mix, setMix] = useState(false)
  const [mixN, setMixN] = useState(2)
  const [cards, setCards] = useState(() => (params.get('sample') ? [sampleCard('jindallae'), sampleCard('econ')] : [newCard()]))
  const [bulkOpen, setBulkOpen] = useState(false)
  const [run, setRun] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => {
    if (params.get('sample')) { setSchool('한빛고'); setGrade('고1') }
  }, [params])

  const patch = (cid, p) => setCards((cs) => cs.map((c) => (c.cid === cid ? { ...c, ...(typeof p === 'function' ? p(c) : p) } : c)))
  const remove = (cid) => setCards((cs) => (cs.length > 1 ? cs.filter((c) => c.cid !== cid) : [newCard()]))
  const addCards = (list) => setCards((cs) => {
    const base = cs.length === 1 && !cs[0].text.trim() && cs[0].mode === 'text' ? [] : cs
    return [...base, ...list]
  })

  // 이미지 → "글자 인식" 흉내
  const addImages = useCallback((urls) => {
    const list = urls.map((url) => newCard({ mode: 'ocr', image: url, ocr: 'reading', title: '시험지 캡처' }))
    addCards(list)
    list.forEach((c, i) => {
      setTimeout(() => {
        const P = PASSAGES.photo
        patch(c.cid, { ocr: 'done', text: P.text, title: P.title, figure: P.figure, crops: ['photoGraph'] })
      }, 1600 + i * 500)
    })
  }, [])

  const onFiles = (files) => {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'))
    Promise.all(imgs.map((f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f) }))).then((urls) => urls.length && addImages(urls))
  }

  useEffect(() => {
    if (run) return
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); onFiles(files) }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [run])

  const ready = cards.filter((c) => c.text.trim() && c.ocr !== 'reading')
  const total = ready.reduce((a, c) => a + Object.values(c.counts).reduce((x, y) => x + (Number(y) || 0), 0), 0) + (mix ? Number(mixN) || 0 : 0)
  const trend = state.trends[school]

  const start = () => {
    const passages = ready.map((c) => {
      const key = detectPassage(c.text)
      return {
        title: c.title.trim() || c.text.trim().slice(0, 14) + '…',
        text: c.text.trim(),
        figure: key === 'photo' ? 'photoGraph' : c.figure || null,
        poolKey: key || fallbackPool(c.text),
        custom: !key,
        counts: c.counts,
      }
    })
    const set = buildSet({ passages, school, grade, mixBank: mix ? Number(mixN) || 0 : 0, bank: state.bank, user: state.me })
    setRun({ set, passages })
  }

  if (run) return <Progress run={run} school={school} trend={trend} onDone={(set) => { addSet(set); nav(`/sets/${set.id}`) }} onCancel={() => setRun(null)} />

  return (
    <div className="page create">
      <div className="page-head">
        <div>
          <h1>변형 문제 만들기</h1>
          <p className="muted">지문을 넣고 학교·학년과 난이도별 문항 수를 고르면, 학교 출제 경향에 맞춰 문항을 만들고 다른 AI가 직접 풀어 검증합니다.</p>
        </div>
      </div>

      <section className="card settings-row">
        <label>학교<select value={school} onChange={(e) => setSchool(e.target.value)}>{SCHOOLS.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>학년<select value={grade} onChange={(e) => setGrade(e.target.value)}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></label>
        <label className="check">
          <input type="checkbox" checked={mix} onChange={(e) => setMix(e.target.checked)} /> 문제 은행 기존 문항 섞기
          {mix && <><input type="number" min="1" max="6" value={mixN} onChange={(e) => setMixN(e.target.value)} className="num" /> 문항</>}
        </label>
        {trend && (
          <div className="trend-hint">
            <b>{school} 출제 경향 반영</b>
            <span>{trend.types.slice(0, 3).map(([t, p]) => `${t} ${p}%`).join(' · ')} · 난이도 상{trend.ratio.상}/중{trend.ratio.중}/하{trend.ratio.하}</span>
          </div>
        )}
      </section>

      <div className="add-bar">
        <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files) }}>
          <ClipboardPaste size={18} />
          <div>
            <b>시험지 캡처를 <kbd>Ctrl</kbd>+<kbd>V</kbd>로 붙여넣거나 여기로 끌어 놓으세요</b>
            <small>여러 장을 한 번에 넣을 수 있습니다. 글자를 읽어 낸 뒤 원본과 나란히 보여 줍니다.</small>
          </div>
          <button className="btn sm" onClick={() => fileRef.current?.click()}><ImagePlus size={14} /> 이미지 파일 선택</button>
          <button className="btn sm" onClick={() => addImages([sampleCaptureUrl()])}><FileImage size={14} /> 예시 캡처로 해 보기</button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = '' }} />
        </div>
        <div className="add-buttons">
          <button className="btn sm" onClick={() => addCards([newCard()])}><Plus size={14} /> 글자로 지문 추가</button>
          <button className="btn sm" onClick={() => setBulkOpen(true)}><Layers size={14} /> 여러 지문 한꺼번에 붙여넣기</button>
          <select className="sm" value="" onChange={(e) => e.target.value && addCards([sampleCard(e.target.value)])}>
            <option value="">예시 지문 넣기…</option>
            {['jindallae', 'econ', 'seosi', 'dongji'].map((k) => <option key={k} value={k}>{PASSAGES[k].title} ({PASSAGES[k].kind})</option>)}
          </select>
        </div>
      </div>

      <div className="cards">
        {cards.map((c, i) => <PassageCard key={c.cid} c={c} i={i} patch={patch} remove={remove} />)}
      </div>

      <div className="sticky-foot">
        <div>
          <b>지문 {ready.length}개 · 총 {total}문항</b>
          <small>예상 AI 비용 약 {Math.min(700, 300 + total * 40).toLocaleString()}원 (세트당 300~700원 가정)</small>
        </div>
        <button className="btn primary lg" disabled={!ready.length || total === 0} onClick={start}><Wand2 size={18} /> 문항 만들기</button>
      </div>

      {bulkOpen && <BulkPaste onClose={() => setBulkOpen(false)} onAdd={(texts) => { addCards(texts.map((t) => { const k = detectPassage(t); return newCard({ text: t, title: k ? PASSAGES[k].title : '' }) })); setBulkOpen(false) }} />}
    </div>
  )
}

function PassageCard({ c, i, patch, remove }) {
  const ref = useRef(null)
  useEffect(() => { if (c.mode === 'ocr') ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [])
  const key = c.text.trim() ? detectPassage(c.text) : null
  const lines = c.text.trim() ? c.text.trim().length : 0
  return (
    <section className="card passage-card" ref={ref}>
      <div className="pc-head">
        <span className="pc-num">지문 {i + 1}</span>
        <input className="pc-title" placeholder="지문 이름 (예: 진달래꽃, 2학기 독서 3번)" value={c.title} onChange={(e) => patch(c.cid, { title: e.target.value })} />
        {c.mode === 'ocr' && <span className="tag blue"><ScanText size={12} /> 이미지에서 읽음</span>}
        <button className="icon-btn" onClick={() => remove(c.cid)} aria-label="지문 삭제"><Trash2 size={16} /></button>
      </div>

      {c.mode === 'ocr' ? (
        <div className="ocr-grid">
          <div className="ocr-src">
            <span className="ocr-label">원본 이미지</span>
            <img src={c.image} alt="붙여넣은 시험지 캡처" />
          </div>
          <div className="ocr-out">
            <span className="ocr-label">읽어 낸 지문 <small>(틀린 글자는 바로 고치세요)</small></span>
            {c.ocr === 'reading' ? (
              <div className="ocr-reading"><Loader2 className="spin" size={22} /> 글자 인식 중… <small>그림·도표 영역을 찾는 중</small></div>
            ) : (
              <>
                <textarea value={c.text} onChange={(e) => patch(c.cid, { text: e.target.value })} rows={12} />
                {c.crops?.length > 0 && (
                  <div className="crops">
                    <span className="ocr-label">잘라 낸 그림</span>
                    {c.crops.map((f) => <div key={f} className="crop"><Figure id={f} width={210} /><small>지문 안 &lt;그림&gt; 위치에 들어갑니다</small></div>)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <textarea
          className="pc-text"
          placeholder="지문을 붙여넣으세요. 시는 행 바꿈, 산문은 문단 사이 빈 줄을 그대로 두면 시험지에도 그대로 나옵니다."
          value={c.text}
          rows={c.text ? Math.min(10, Math.max(6, c.text.split('\n').length + 1)) : 6}
          onChange={(e) => patch(c.cid, { text: e.target.value })}
        />
      )}

      <div className="pc-foot">
        <div className="counts">
          <span>난이도별 문항 수</span>
          {['상', '중', '하'].map((lv) => (
            <label key={lv} className={`count lv-${lv === '상' ? 'h' : lv === '중' ? 'm' : 'l'}`}>
              {lv}
              <input type="number" min="0" max="5" value={c.counts[lv]} onChange={(e) => patch(c.cid, (cc) => ({ counts: { ...cc.counts, [lv]: Math.max(0, Math.min(5, Number(e.target.value) || 0)) } }))} />
            </label>
          ))}
        </div>
        {lines > 0 && (key
          ? <span className="detect ok"><Check size={13} /> {PASSAGES[key].kind} 지문 · {lines.toLocaleString()}자</span>
          : <span className="detect warn"><AlertTriangle size={13} /> 직접 넣은 지문 · 데모에서는 비슷한 갈래의 예시 문항으로 대신 보여 줍니다</span>)}
      </div>
    </section>
  )
}

function BulkPaste({ onClose, onAdd }) {
  const [text, setText] = useState('')
  const parts = useMemo(() => text.split(/\n\s*-{3,}\s*\n/).map((t) => t.trim()).filter(Boolean), [text])
  return (
    <Modal
      title="여러 지문 한꺼번에 붙여넣기"
      wide
      onClose={onClose}
      footer={<>
        <button className="btn ghost" onClick={() => setText(`${PASSAGES.seosi.text}\n---\n${PASSAGES.dongji.text}`)}>예시로 채우기</button>
        <span className="grow" />
        <button className="btn ghost" onClick={onClose}>취소</button>
        <button className="btn primary" disabled={!parts.length} onClick={() => onAdd(parts)}>지문 {parts.length}개 추가</button>
      </>}
    >
      <p className="muted">지문과 지문 사이에 <code>---</code> 한 줄을 넣으면 따로따로 나눠 추가합니다.</p>
      <textarea rows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder={'첫 번째 지문…\n---\n두 번째 지문…'} />
    </Modal>
  )
}

// ───────── 생성 진행 화면 ─────────
const STAGES = [
  ['plan', '출제 계획', '학교 경향·난이도에 맞춰 문항 유형 배분'],
  ['gen', '문항 생성', 'Claude가 발문·선지·해설 작성'],
  ['verify', '다른 AI 검증', 'GPT가 정답·해설을 가린 채 직접 풀기'],
  ['regen', '오류 문항 다시 만들기', '문제가 된 문항만 다시 만들고 재검증'],
]

function buildTimeline(set, passages, school, trend) {
  const ev = []
  let t = 300
  const push = (stage, text, tone = '') => { ev.push({ t, stage, text, tone }); t += 260 }
  const fresh = set.items.map((q, i) => ({ q, n: i + 1 })).filter((x) => x.q.origin === 'ai')
  passages.forEach((p, pi) => {
    const qs = fresh.filter((x) => x.q.passageIdx === pi)
    push('plan', `「${p.title}」 ${qs.length}문항: ${[...new Set(qs.map((x) => x.q.type))].join('·')}`)
  })
  if (trend) push('plan', `${school} 경향 반영 — 난이도 상${trend.ratio.상}/중${trend.ratio.중}/하${trend.ratio.하}, ${trend.choiceStyle.split('.')[0]}`)
  if (set.items.some((q) => q.origin === 'bank')) push('plan', `문제 은행에서 ${set.items.filter((q) => q.origin === 'bank').length}문항을 섞음`)
  fresh.forEach(({ q, n }) => push('gen', `${n}번 ${q.type} 문항 작성 (난이도 ${q.level})`))
  fresh.forEach(({ q, n }) => {
    if (q.verify) push('verify', `${n}번: ${q.verify.issue} — ${q.verify.detail.split('.')[0]}`, 'warn')
    else push('verify', `${n}번: GPT 풀이 정답 ${'①②③④⑤'[q.answer - 1]} — 일치`, 'ok')
  })
  const bad = fresh.filter((x) => x.q.verify)
  if (!bad.length) push('regen', '다시 만들 문항이 없습니다', 'ok')
  bad.forEach(({ q, n }) => {
    if (q.verify.kind === 'fixed') push('regen', `${n}번: ${q.verify.issue} → 선지를 고쳐 다시 만듦 → 재검증 통과`, 'ok')
    else push('regen', `${n}번: 다시 만들어도 판정이 엇갈림 → '선생님 확인'으로 표시`, 'warn')
  })
  return { ev, end: t + 300 }
}

function Progress({ run, school, trend, onDone, onCancel }) {
  const { set, passages } = run
  const { ev, end } = useMemo(() => buildTimeline(set, passages, school, trend), [set])
  const [real, setReal] = useState(0)
  const [skip, setSkip] = useState(false)
  useEffect(() => {
    const t0 = Date.now()
    const id = setInterval(() => setReal(Date.now() - t0), 100)
    return () => clearInterval(id)
  }, [])
  const elapsed = skip ? end : real
  const done = elapsed >= end
  const shown = ev.filter((e) => e.t <= elapsed)
  const cur = done ? 'done' : shown.length ? shown[shown.length - 1].stage : 'plan'
  const stageIdx = STAGES.findIndex((s) => s[0] === cur)
  const fixed = set.items.filter((q) => q.verify?.kind === 'fixed').length
  const unresolved = set.items.filter((q) => q.verify?.kind === 'unresolved').length
  const logRef = useRef(null)
  useEffect(() => { logRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [shown.length])

  return (
    <div className="page progress-page">
      <h1>{done ? '문항을 다 만들었습니다' : '문항을 만들고 있습니다…'}</h1>
      <p className="muted">{set.title} · {set.items.length}문항</p>
      <ol className="stages">
        {STAGES.map(([k, name, desc], i) => {
          const st = done || i < stageIdx ? 'done' : i === stageIdx ? 'now' : ''
          return (
            <li key={k} className={st}>
              <span className="dot">{st === 'done' ? <Check size={14} /> : st === 'now' ? <Loader2 size={14} className="spin" /> : i + 1}</span>
              <b>{name}</b>
              <small>{desc}</small>
            </li>
          )
        })}
      </ol>
      <div className="log" ref={logRef}>
        {shown.map((e, i) => (
          <div key={i} className={`log-line ${e.tone}`}>
            <span className="log-stage">{STAGES.find((s) => s[0] === e.stage)[1]}</span>
            {e.text}
          </div>
        ))}
      </div>
      {done ? (
        <div className="result-sum">
          <div className="sum-chips">
            <span className="pill ok">검증 통과 {set.items.length - fixed - unresolved}</span>
            <span className="pill blue">다시 만들어 해결 {fixed}</span>
            <span className="pill warn">선생님 확인 {unresolved}</span>
          </div>
          {set.notes.map((n) => <p key={n} className="hint">{n}</p>)}
          <button className="btn primary lg" onClick={() => onDone(set)}>결과 확인하고 고르기 →</button>
        </div>
      ) : (
        <div className="row gap">
          <button className="btn ghost" onClick={onCancel}>취소</button>
          <button className="btn ghost" onClick={() => setSkip(true)}>건너뛰기</button>
        </div>
      )}
    </div>
  )
}
