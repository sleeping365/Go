import { useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import type { GoState } from '@/game/engine'
import { getStarPoints } from '@/game/engine'
import type { MoveEvaluation, Vertex } from '@/game/types'

interface GoBoardProps {
  game: GoState
  selected: Vertex | null
  hint: MoveEvaluation | null
  showHint: boolean
  disabled: boolean
  onSelect: (vertex: Vertex) => void
  onConfirm: () => void
}

const SIZE = 1000
const PADDING = 58
const GRID = SIZE - PADDING * 2
const columns = 'ABCDEFGHJKLMNOPQRST'

export default function GoBoard({
  game,
  selected,
  hint,
  showHint,
  disabled,
  onSelect,
  onConfirm,
}: GoBoardProps) {
  const [hovered, setHovered] = useState<Vertex | null>(null)
  const gap = GRID / (game.size - 1)
  const radius = gap * 0.45
  const point = (value: number) => PADDING + value * gap
  const sameVertex = (a: Vertex | null, b: Vertex | null) =>
    Boolean(a && b && a[0] === b[0] && a[1] === b[1])

  const eventVertex = (event: MouseEvent<SVGSVGElement> | PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * SIZE
    const py = ((event.clientY - rect.top) / rect.height) * SIZE
    const x = Math.round((px - PADDING) / gap)
    const y = Math.round((py - PADDING) / gap)
    if (x < 0 || y < 0 || x >= game.size || y >= game.size) return null
    return [x, y] as Vertex
  }

  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (disabled) return
    const current = selected ?? [Math.floor(game.size / 2), Math.floor(game.size / 2)] as Vertex
    const next: Vertex = [...current]
    if (event.key === 'ArrowLeft') next[0] = Math.max(0, next[0] - 1)
    else if (event.key === 'ArrowRight') next[0] = Math.min(game.size - 1, next[0] + 1)
    else if (event.key === 'ArrowUp') next[1] = Math.max(0, next[1] - 1)
    else if (event.key === 'ArrowDown') next[1] = Math.min(game.size - 1, next[1] + 1)
    else if (event.key === 'Enter' && selected) {
      event.preventDefault()
      onConfirm()
      return
    } else return
    event.preventDefault()
    onSelect(next)
  }

  const preview = selected ?? hovered

  return (
    <div className="board-shell">
      <svg
        className="go-board"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="button"
        tabIndex={0}
        aria-label={`${game.size}路棋盘。点击交叉点预览，方向键移动，回车确认落子。`}
        aria-disabled={disabled}
        data-testid="go-board"
        onClick={(event) => {
          if (disabled) return
          const vertex = eventVertex(event)
          if (vertex) onSelect(vertex)
        }}
        onPointerMove={(event) => {
          if (disabled || event.pointerType !== 'mouse') return
          setHovered(eventVertex(event))
        }}
        onPointerLeave={() => setHovered(null)}
        onKeyDown={handleKeyDown}
      >
        <defs>
          <radialGradient id="black-stone" cx="32%" cy="26%" r="75%">
            <stop offset="0%" stopColor="#59605a" />
            <stop offset="34%" stopColor="#262b27" />
            <stop offset="100%" stopColor="#101411" />
          </radialGradient>
          <radialGradient id="white-stone" cx="32%" cy="25%" r="78%">
            <stop offset="0%" stopColor="#fffdf5" />
            <stop offset="58%" stopColor="#eeeae0" />
            <stop offset="100%" stopColor="#c7c4ba" />
          </radialGradient>
          <filter id="stone-shadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#302316" floodOpacity=".34" />
          </filter>
        </defs>

        <rect className="board-surface" x="2" y="2" width="996" height="996" rx="10" />
        <g className="board-grid">
          {Array.from({ length: game.size }, (_, index) => (
            <line
              key={`h-${index}`}
              x1={PADDING}
              y1={point(index)}
              x2={SIZE - PADDING}
              y2={point(index)}
            />
          ))}
          {Array.from({ length: game.size }, (_, index) => (
            <line
              key={`v-${index}`}
              x1={point(index)}
              y1={PADDING}
              x2={point(index)}
              y2={SIZE - PADDING}
            />
          ))}
        </g>

        <g className="board-stars">
          {getStarPoints(game.size).map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={point(x)} cy={point(y)} r={Math.max(5, gap * 0.075)} />
          ))}
        </g>

        <g className="board-coordinates">
          {Array.from({ length: game.size }, (_, index) => (
            <text key={`top-${index}`} x={point(index)} y="31" textAnchor="middle">
              {columns[index]}
            </text>
          ))}
          {Array.from({ length: game.size }, (_, index) => (
            <text key={`bottom-${index}`} x={point(index)} y="985" textAnchor="middle">
              {columns[index]}
            </text>
          ))}
          {Array.from({ length: game.size }, (_, index) => (
            <text key={`left-${index}`} x="25" y={point(index) + 7} textAnchor="middle">
              {game.size - index}
            </text>
          ))}
          {Array.from({ length: game.size }, (_, index) => (
            <text key={`right-${index}`} x="975" y={point(index) + 7} textAnchor="middle">
              {game.size - index}
            </text>
          ))}
        </g>

        {showHint && hint && !disabled && game.board.get(hint.vertex) === 0 && (
          <g className="hint-marker" pointerEvents="none">
            <circle
              cx={point(hint.vertex[0])}
              cy={point(hint.vertex[1])}
              r={radius * 0.82}
            />
            <circle
              className="hint-dot"
              cx={point(hint.vertex[0])}
              cy={point(hint.vertex[1])}
              r={radius * 0.2}
            />
          </g>
        )}

        {preview && !disabled && game.board.get(preview) === 0 && (
          <g className="preview-stone" pointerEvents="none">
            <circle
              cx={point(preview[0])}
              cy={point(preview[1])}
              r={radius}
              fill="url(#black-stone)"
            />
            <circle
              className="selected-ring"
              cx={point(preview[0])}
              cy={point(preview[1])}
              r={radius * 1.15}
            />
          </g>
        )}

        <g className="stones">
          {game.board.signMap.flatMap((row, y) =>
            row.map((sign, x) => {
              if (sign === 0) return null
              const isLast = sameVertex(game.lastMove, [x, y])
              return (
                <g key={`${x}-${y}`} className={isLast ? 'stone stone-last' : 'stone'}>
                  <circle
                    cx={point(x)}
                    cy={point(y)}
                    r={radius}
                    fill={sign === 1 ? 'url(#black-stone)' : 'url(#white-stone)'}
                    filter="url(#stone-shadow)"
                    stroke={sign === 1 ? '#111511' : '#9a978e'}
                    strokeWidth="1.5"
                  />
                  {isLast && (
                    <circle
                      className="last-move-dot"
                      cx={point(x)}
                      cy={point(y)}
                      r={Math.max(5, radius * 0.2)}
                    />
                  )}
                </g>
              )
            }),
          )}
        </g>
      </svg>
      <div className="board-caption" aria-live="polite">
        <span>{selected ? `已选 ${game.board.stringifyVertex(selected)}` : '点击交叉点预览落子'}</span>
        <span>黑先 · 白贴 7.5 子</span>
      </div>
    </div>
  )
}
