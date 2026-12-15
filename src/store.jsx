import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { BANK_META, PASSAGES, POOLS, TEACHERS, TRENDS } from './data'

const KEY = 'kqs-demo-v1'
const Ctx = createContext(null)

let seq = 0
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

export const fmtDate = (iso) => {
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const daysAgo = (n, h = 10) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(h, 20, 0, 0)
  return d.toISOString()
}

// 지문 글에서 예시 지문을 알아본다. 못 알아보면 null
export function detectPassage(text) {
  for (const p of Object.values(PASSAGES)) {
    if (p.match.some((m) => text.includes(m))) return p.key
  }
  return null
}

// 직접 넣은 지문에 쓸 예시 문항 묶음(데모라 비슷한 갈래의 예시로 대신)
export function fallbackPool(text) {
  const lines = text.split('\n').filter((l) => l.trim())
  const avg = lines.reduce((s, l) => s + l.length, 0) / Math.max(lines.length, 1)
  return avg < 30 ? 'jindallae' : 'econ'
}

function itemFromPool(poolKey, idx, extra = {}) {
  const src = POOLS[poolKey][idx]
  return {
    id: uid('q'),
    poolKey,
    poolIdx: idx,
    level: src.level,
    type: src.type,
    stem: src.stem,
    box: src.box || '',
    choices: [...src.choices],
    answer: src.answer,
    explanation: src.explanation,
    evidence: src.evidence,
    verify: src.verify || null,
    check: src.verify?.kind === 'unresolved' ? 'pending' : null, // pending | approved | rejected
    decision: null, // keep | edit | discard
    reason: '',
    origin: 'ai',
    ...extra,
  }
}

function seedBank() {
  return BANK_META.map(([poolKey, idx, school, grade, source], i) => ({
    ...itemFromPool(poolKey, idx),
    id: `b-${i + 1}`,
    verify: null,
    check: null,
    passageKey: poolKey,
    school,
    grade,
    source,
    history: [{ who: TEACHERS[(i % 5) + 1].name, when: daysAgo(30 - i, 15), what: source === '기출' ? '기출 문항 입력' : '새 문항으로 저장' }],
  }))
}

// passages: [{key(풀), title, text, figure, counts:{상,중,하}, custom}]

// 정답 번호 고르게: 가장 적게 쓰인 번호로 정답 선지를 옮기고, 해설 속 ①~⑤ 표기도 함께 바꾼다
const CIRC = '①②③④⑤'
function swapCirc(str, a, b) {
  if (typeof str !== 'string') return str
  const A = CIRC[a - 1], B = CIRC[b - 1]
  return str.replace(new RegExp(`[${A}${B}]`, 'g'), (c) => (c === A ? B : A))
}
function deepSwap(v, a, b) {
  if (typeof v === 'string') return swapCirc(v, a, b)
  if (Array.isArray(v)) return v.map((x) => deepSwap(x, a, b))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepSwap(x, a, b)]))
  return v
}
function balanceAnswers(items) {
  const count = [0, 0, 0, 0, 0]
  let prev = 0
  items.forEach((q, k) => {
    if (q.origin === 'bank') { count[q.answer - 1]++; prev = q.answer; return }
    const min = Math.min(...count)
    const cands = [1, 2, 3, 4, 5].filter((n) => count[n - 1] === min)
    let t = cands.includes(q.answer) && q.answer !== prev ? q.answer : (cands.filter((n) => n !== prev)[k % Math.max(cands.filter((n) => n !== prev).length, 1)] || cands[0])
    const a = q.answer
    if (t !== a) {
      const ch = [...q.choices]
      ;[ch[a - 1], ch[t - 1]] = [ch[t - 1], ch[a - 1]]
      q.choices = ch
      q.explanation = swapCirc(q.explanation, a, t)
      q.evidence = swapCirc(q.evidence, a, t)
      q.verify = deepSwap(q.verify, a, t)
      if (q.verify?.before) {
        const bf = {}
        for (const [k, v] of Object.entries(q.verify.before)) bf[Number(k) === a ? t : Number(k) === t ? a : k] = v
        q.verify = { ...q.verify, before: bf }
      }
      q.answer = t
    }
    count[t - 1]++
    prev = t
  })
}

export function buildSet({ passages, school, grade, mixBank = 0, bank = [], user, title }) {
  const items = []
  const notes = []
  passages.forEach((p, pi) => {
    const pool = POOLS[p.poolKey]
    const want = p.counts
    const picked = []
    for (const lv of ['하', '중', '상']) {
      const idxs = pool.map((q, i) => (q.level === lv ? i : -1)).filter((i) => i >= 0).sort((a, b) => !!pool[b].verify - !!pool[a].verify) // 데모: 검증 장면이 보이도록 우선
      const n = Math.min(Number(want[lv]) || 0, idxs.length)
      if ((Number(want[lv]) || 0) > idxs.length) notes.push(`${p.title}: 난이도 '${lv}' 예시 문항이 ${idxs.length}개뿐이라 ${idxs.length}개만 넣었습니다.`)
      picked.push(...idxs.slice(0, n))
    }
    picked.sort((a, b) => a - b)
    picked.forEach((i) => items.push(itemFromPool(p.poolKey, i, { passageIdx: pi })))
  })
  const setPassages = passages.map((p) => ({ title: p.title, text: p.text, figure: p.figure || null, poolKey: p.poolKey, custom: !!p.custom }))
  if (mixBank > 0) {
    const usedKeys = new Set(passages.map((p) => p.poolKey))
    const cands = bank
      .filter((b) => !usedKeys.has(b.passageKey) && !b.customPassage)
      .sort((a, b) => (b.school === school) - (a.school === school) || (b.grade === grade) - (a.grade === grade))
    const chosen = []
    const seen = new Set()
    for (const b of cands) {
      const sig = `${b.poolKey}-${b.poolIdx}`
      if (seen.has(sig)) continue
      seen.add(sig)
      chosen.push(b)
      if (chosen.length >= mixBank) break
    }
    for (const b of chosen) {
      const P = b.customPassage || PASSAGES[b.passageKey]
      let pi = setPassages.findIndex((sp) => sp.text === P.text)
      if (pi < 0) {
        setPassages.push({ title: P.title, text: P.text, figure: P.figure || null, poolKey: b.passageKey, custom: !!b.customPassage })
        pi = setPassages.length - 1
      }
      items.push({ ...b, id: uid('q'), passageIdx: pi, origin: 'bank', bankId: b.id, verify: null, check: null, decision: null, reason: '' })
    }
  }
  items.sort((a, b) => a.passageIdx - b.passageIdx)
  balanceAnswers(items)
  const n = items.length
  return {
    id: uid('set'),
    title: title || `${school} ${grade} · ${setPassages[0]?.title.split(' — ')[0] || '변형 문제'}${setPassages.length > 1 ? ` 외 ${setPassages.length - 1}지문` : ''}`,
    school,
    grade,
    createdAt: new Date().toISOString(),
    createdBy: user,
    passages: setPassages,
    items,
    notes,
    cost: Math.min(700, 300 + n * 40),
    savedToBank: false,
  }
}

function seedSets() {
  const a = buildSet({
    passages: [
      { ...PASSAGES.seosi, poolKey: 'seosi', counts: { 상: 1, 중: 1, 하: 1 } },
      { ...PASSAGES.dongji, poolKey: 'dongji', counts: { 상: 0, 중: 1, 하: 1 } },
    ],
    school: '새솔여고', grade: '고1', user: '서지안',
  })
  a.createdAt = daysAgo(1, 21)
  a.items.forEach((q, i) => { if (!q.check) q.decision = i === 0 ? 'edit' : 'keep' })
  const b = buildSet({
    passages: [{ ...PASSAGES.econ, poolKey: 'econ', counts: { 상: 1, 중: 2, 하: 2 } }],
    school: '한빛고', grade: '고2', user: '강민호',
  })
  b.createdAt = daysAgo(2, 17)
  b.items.forEach((q, i) => { q.decision = i === 3 ? 'discard' : 'keep'; if (i === 3) q.reason = '너무 쉬움' })
  a.seed = true
  b.seed = true
  return [a, b]
}

export function seedState() {
  return {
    academy: { name: '늘봄국어학원', header: '2026학년도 2학기 기말고사 대비', footer: '늘봄국어학원 내부 자료 · 무단 배포 금지' },
    me: '정은서',
    teachers: TEACHERS,
    sets: seedSets(),
    bank: seedBank(),
    trends: TRENDS,
    limit: 30000,
    usageBase: { sets: 47, cost: 22650 }, // 이번 달 이전 기록(가정)
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* 무시 */ }
  return seedState()
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* 용량 초과 등 */ }
  }, [state])

  const api = useMemo(() => {
    const update = (fn) => setState((s) => fn(structuredClone(s)))
    const now = () => new Date().toISOString()
    return {
      update,
      reset: () => { localStorage.removeItem(KEY); setState(seedState()) },
      addSet: (set) => update((s) => { s.sets.unshift(set); return s }),
      updateItem: (setId, itemId, patch) => update((s) => {
        const set = s.sets.find((x) => x.id === setId)
        const it = set?.items.find((x) => x.id === itemId)
        if (it) Object.assign(it, typeof patch === 'function' ? patch(it) : patch)
        return s
      }),
      updateBank: (bankId, patch, what) => update((s) => {
        const b = s.bank.find((x) => x.id === bankId)
        if (b) {
          Object.assign(b, patch)
          b.history = [{ who: s.me, when: now(), what }, ...(b.history || [])]
        }
        return s
      }),
      saveSetToBank: (setId) => update((s) => {
        const set = s.sets.find((x) => x.id === setId)
        if (!set || set.savedToBank) return s
        set.items.filter((q) => q.origin === 'ai' && q.decision !== 'discard' && q.check !== 'pending' && q.check !== 'rejected').forEach((q) => {
          s.bank.unshift({
            ...q, id: `b-${s.bank.length + 1}-${q.id.slice(-4)}`, passageKey: set.passages[q.passageIdx].poolKey,
            customPassage: set.passages[q.passageIdx].custom ? set.passages[q.passageIdx] : undefined,
            school: set.school, grade: set.grade, source: '새 문항', verify: null, check: null, decision: null,
            history: [{ who: s.me, when: now(), what: `세트 「${set.title}」에서 저장` }],
          })
        })
        set.savedToBank = true
        return s
      }),
    }
  }, [])

  return <Ctx.Provider value={{ state, ...api }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

// 학생용에 들어가는 문항(버림·미승인·반려 제외)
export const visibleItems = (set, mode = 'student') =>
  set.items.filter((q) => q.decision !== 'discard' && q.check !== 'rejected' && (mode === 'teacher' || q.check !== 'pending'))

export const CIRCLED = ['①', '②', '③', '④', '⑤']

// 이번 달 사용량(시드 세트 2개는 기존 기록 usageBase에 이미 들어 있다고 가정)
export function usage(state) {
  const seeded = state.sets.filter((s) => s.seed)
  const fresh = state.sets.filter((s) => !s.seed)
  return {
    sets: state.usageBase.sets + fresh.length,
    cost: state.usageBase.cost + fresh.reduce((a, s) => a + (s.cost || 0), 0),
    seededCount: seeded.length,
  }
}
