// 직접 그린 그림들(외부 이미지 없음)

export function PhotoGraph({ width = 300 }) {
  return (
    <svg viewBox="0 0 300 190" width={width} role="img" aria-label="빛의 세기에 따른 이산화 탄소 흡수량 그래프" className="figure-svg">
      <rect x="0" y="0" width="300" height="190" fill="#fff" />
      <line x1="40" y1="20" x2="40" y2="170" stroke="#222" strokeWidth="1.2" />
      <line x1="40" y1="120" x2="285" y2="120" stroke="#222" strokeWidth="1.2" />
      <polygon points="40,14 36,22 44,22" fill="#222" />
      <polygon points="291,120 283,116 283,124" fill="#222" />
      <text x="8" y="16" fontSize="10" fill="#222">흡수량</text>
      <text x="232" y="138" fontSize="10" fill="#222">빛의 세기</text>
      <text x="28" y="124" fontSize="10" fill="#222">0</text>
      <path d="M40 150 C 70 120, 95 92, 130 70 S 190 44, 215 42 L 280 42" fill="none" stroke="#51349f" strokeWidth="2.2" />
      <line x1="215" y1="42" x2="215" y2="120" stroke="#888" strokeDasharray="3 3" />
      <circle cx="40" cy="150" r="3" fill="#51349f" />
      <circle cx="78" cy="120" r="3" fill="#51349f" />
      <circle cx="215" cy="42" r="3" fill="#51349f" />
      <text x="46" y="160" fontSize="11" fill="#222">A</text>
      <text x="74" y="112" fontSize="11" fill="#222">B</text>
      <text x="211" y="34" fontSize="11" fill="#222">C</text>
      <text x="150" y="185" fontSize="10" fill="#555" textAnchor="middle">&lt;그림&gt;</text>
    </svg>
  )
}

export const FIGURES = { photoGraph: PhotoGraph }

export function Figure({ id, width }) {
  const F = FIGURES[id]
  return F ? <F width={width} /> : null
}

// "시험지 캡처" 예시 이미지(SVG → data URL). 살짝 기울어진 스캔 느낌
export function sampleCaptureUrl() {
  const lines = [
    '[5~8] 다음 글을 읽고 물음에 답하시오.',
    '  식물은 빛 에너지를 이용해 이산화 탄소와 물로 포도당을',
    '만드는데, 이를 광합성이라 한다. 식물은 광합성을 하는 동안',
    '에도 쉬지 않고 호흡을 하므로, 바깥에서 측정되는 이산화 탄',
    '소 흡수량은 광합성으로 흡수한 양에서 호흡으로 내보낸 양을',
    '뺀 값이 된다. 이를 순광합성량이라 하고, 호흡량까지 더한 ...',
    '  <그림>은 빛의 세기에 따른 식물의 이산화 탄소 흡수량을',
    '나타낸 것이다. 빛이 전혀 없을 때는 호흡만 일어나므로 ...',
  ]
  const text = lines.map((l, i) => `<text x="34" y="${70 + i * 26}" font-size="15" font-family="Batang, AppleMyungjo, serif" fill="#2b2b2b">${l.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`).join('')
  const graph = `<g transform="translate(110 300)"><rect width="300" height="170" fill="#fbfbf8" stroke="#bbb"/><line x1="30" y1="15" x2="30" y2="155" stroke="#333"/><line x1="30" y1="110" x2="285" y2="110" stroke="#333"/><path d="M30 140 C 60 110, 85 82, 120 60 S 180 34, 205 32 L 280 32" fill="none" stroke="#333" stroke-width="2"/><text x="36" y="152" font-size="12">A</text><text x="66" y="102" font-size="12">B</text><text x="200" y="24" font-size="12">C</text><text x="230" y="128" font-size="11">빛의 세기</text></g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="520" viewBox="0 0 560 520"><rect width="560" height="520" fill="#e9e6df"/><g transform="rotate(-0.8 280 260)"><rect x="14" y="16" width="532" height="490" fill="#fdfcf8" stroke="#d6d2c8"/><text x="34" y="44" font-size="13" fill="#777" font-family="sans-serif">2학기 중간고사 국어 · 2쪽</text>${text}${graph}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function LogoMark({ size = 30 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#6446bc" />
      <path d="M9 9h9.5a3.5 3.5 0 0 1 0 7H9z" fill="none" stroke="#fff" strokeWidth="2" />
      <path d="M9 9v14" stroke="#fff" strokeWidth="2" />
      <path d="M16 19l3 3 5-6" fill="none" stroke="#e8a33d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
