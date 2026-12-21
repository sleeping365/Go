import { Eye, EyeOff, Lightbulb, RotateCcw } from 'lucide-react'
import type { GoState } from '@/game/engine'
import { DIFFICULTIES } from '@/game/types'
import type { Difficulty, MoveEvaluation, Vertex } from '@/game/types'

interface CoachPanelProps {
  game: GoState
  difficulty: Difficulty
  suggestions: MoveEvaluation[]
  hintIndex: number
  showHint: boolean
  isThinking: boolean
  onHintIndexChange: (index: number) => void
  onToggleHint: () => void
  onSelectHint: (vertex: Vertex) => void
}

export default function CoachPanel({
  game,
  difficulty,
  suggestions,
  hintIndex,
  showHint,
  isThinking,
  onHintIndexChange,
  onToggleHint,
  onSelectHint,
}: CoachPanelProps) {
  const hint = suggestions[hintIndex] ?? suggestions[0]
  const latest = [...game.history].reverse().find((move) => move.color === 1)
    ?? game.history[game.history.length - 1]
  const difficultyInfo = DIFFICULTIES.find((item) => item.id === difficulty)
  const playerTurn = game.turn === 1 && !game.result && !isThinking

  return (
    <aside className="coach-panel" aria-label="围棋教练指导">
      <div className="coach-heading">
        <div>
          <span className="section-label">你的对局教练</span>
          <h2>阿弈</h2>
        </div>
        <span className="coach-level">{difficultyInfo?.label}</span>
      </div>

      <div className="turn-banner" aria-live="polite">
        <span className={`turn-stone ${game.turn === 1 ? 'is-black' : 'is-white'}`} />
        <div>
          <strong>{game.result ? '本局已结束' : isThinking ? '白棋思考中' : playerTurn ? '轮到你落子' : '等待对手'}</strong>
          <span>{game.result ? '可以查看数目或再来一局' : `第 ${game.history.length + 1} 手 · ${game.size} 路棋盘`}</span>
        </div>
      </div>

      {playerTurn && (
        <section className="suggestion-section">
          <div className="section-title-row">
            <span className="section-label">落子前建议</span>
            <button
              type="button"
              className="text-button"
              onClick={onToggleHint}
              aria-label={showHint ? '隐藏棋盘建议点' : '显示棋盘建议点'}
            >
              {showHint ? <EyeOff size={17} /> : <Eye size={17} />}
              {showHint ? '隐藏建议点' : '显示建议点'}
            </button>
          </div>

          {showHint && hint ? (
            <div className="suggestion-content">
              <button
                type="button"
                className="suggested-coordinate"
                onClick={() => onSelectHint(hint.vertex)}
                title="在棋盘上选中这个点"
              >
                <span>建议落在</span>
                <strong>{hint.coordinate}</strong>
              </button>
              <p>{hint.reason}</p>
              <div className="concept-line">
                <Lightbulb size={17} aria-hidden="true" />
                <span>本手知识点：{hint.concept}</span>
              </div>
              {suggestions.length > 1 && (
                <div className="alternative-moves">
                  <span>换个思路</span>
                  <div>
                    {suggestions.slice(0, 3).map((move, index) => (
                      <button
                        type="button"
                        key={move.coordinate}
                        className={index === hintIndex ? 'is-active' : ''}
                        onClick={() => {
                          onHintIndexChange(index)
                          onSelectHint(move.vertex)
                        }}
                      >
                        {move.coordinate}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="show-hint-button" onClick={onToggleHint}>
              需要时给我一点提示
            </button>
          )}
        </section>
      )}

      {isThinking && (
        <div className="thinking-line" role="status">
          <span />
          正在比较气、连接与提子机会…
        </div>
      )}

      <section className={`lesson-note tone-${latest?.tone ?? 'info'}`} aria-live="polite">
        <span className="section-label">你的严格逐手复盘</span>
        <h3>{latest?.title ?? '第一课：从交叉点开始'}</h3>
        <p>
          {latest?.text ??
            '你执黑先行。棋子下在交叉点上，双方轮流落子；每手结束后，这里会直接指出计算和判断上的漏洞，不只挑好听的说。'}
        </p>
        <span className="lesson-concept">{latest?.concept ?? '黑先白后 · 交替落子'}</span>
      </section>

      {game.result && (
        <section className="result-note">
          <span className="section-label">简易数目</span>
          <h3>{game.result.winner === 1 ? '黑棋领先' : '白棋领先'} {game.result.margin.toFixed(1)} 子</h3>
          <p>黑 {game.result.black} 子 · 白 {game.result.white.toFixed(1)} 子（含贴目）。未自动判定死活，结果仅供入门练习。</p>
        </section>
      )}

      <details className="move-history">
        <summary>
          <span>逐手棋谱与讲解</span>
          <span>{game.history.length} 手</span>
        </summary>
        <div className="history-list">
          {game.history.length === 0 ? (
            <p className="empty-history">落下第一子后，这里会记录每一步的思路。</p>
          ) : (
            [...game.history].reverse().map((move) => (
              <article className="history-row" key={move.id}>
                <div className="history-meta">
                  <span>{String(move.number).padStart(2, '0')}</span>
                  <span className={`history-stone ${move.color === 1 ? 'is-black' : 'is-white'}`} />
                  <strong>{move.coordinate}</strong>
                  {move.captured > 0 && <span>提 {move.captured} 子</span>}
                </div>
                <h4>{move.title}</h4>
                <p>{move.text}</p>
              </article>
            ))
          )}
        </div>
      </details>

      {game.history.length > 0 && !game.result && (
        <div className="coach-footnote">
          <RotateCcw size={15} aria-hidden="true" />
          悔棋会同时撤回你和对手最近的一手，方便换一种下法。
        </div>
      )}
    </aside>
  )
}
