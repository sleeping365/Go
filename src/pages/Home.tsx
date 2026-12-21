import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  Flag,
  Lightbulb,
  Plus,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import GoBoard from '@/components/GoBoard'
import CoachPanel from '@/components/CoachPanel'
import { ConfirmDialog, ResultDialog, RulesDialog } from '@/components/GameDialogs'
import {
  createGame,
  passGoMove,
  playGoMove,
  undoRound,
} from '@/game/engine'
import type { GoState } from '@/game/engine'
import {
  chooseAiMove,
  commentOnMove,
  commentOnPass,
  evaluateMove,
  rankMoves,
} from '@/game/teaching'
import { playStoneSound } from '@/game/sound'
import { DIFFICULTIES } from '@/game/types'
import type { BoardSize, Difficulty, Vertex } from '@/game/types'
import '../App.css'

interface StoredSettings {
  size: BoardSize
  difficulty: Difficulty
  sound: boolean
  hints: boolean
}

interface LearningStats {
  moves: number
  games: number
}

const defaultSettings: StoredSettings = {
  size: 9,
  difficulty: 'zero',
  sound: true,
  hints: true,
}

function loadSettings(): StoredSettings {
  try {
    const value = JSON.parse(localStorage.getItem('yike-settings') ?? '{}') as Partial<StoredSettings>
    return {
      size: [9, 13, 19].includes(value.size ?? 0) ? value.size as BoardSize : 9,
      difficulty: DIFFICULTIES.some((item) => item.id === value.difficulty)
        ? value.difficulty as Difficulty
        : 'zero',
      sound: typeof value.sound === 'boolean' ? value.sound : true,
      hints: typeof value.hints === 'boolean' ? value.hints : true,
    }
  } catch {
    return defaultSettings
  }
}

function loadStats(): LearningStats {
  try {
    const value = JSON.parse(localStorage.getItem('yike-learning') ?? '{}') as Partial<LearningStats>
    return {
      moves: typeof value.moves === 'number' && value.moves >= 0 ? value.moves : 0,
      games: typeof value.games === 'number' && value.games >= 0 ? value.games : 0,
    }
  } catch {
    return { moves: 0, games: 0 }
  }
}

export default function Home() {
  const initialSettings = useRef(loadSettings()).current
  const [size, setSize] = useState<BoardSize>(initialSettings.size)
  const [difficulty, setDifficulty] = useState<Difficulty>(initialSettings.difficulty)
  const [soundOn, setSoundOn] = useState(initialSettings.sound)
  const [showHints, setShowHints] = useState(initialSettings.hints)
  const [game, setGame] = useState<GoState>(() => createGame(initialSettings.size))
  const [selected, setSelected] = useState<Vertex | null>(null)
  const [hintIndex, setHintIndex] = useState(0)
  const [isThinking, setIsThinking] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)
  const [pendingSize, setPendingSize] = useState<BoardSize>(initialSettings.size)
  const [toast, setToast] = useState('')
  const [stats, setStats] = useState<LearningStats>(loadStats)
  const countedResult = useRef<GameResultLike | null>(null)

  const suggestions = useMemo(() => {
    if (game.turn !== 1 || game.result || isThinking) return []
    return rankMoves(game, 1).slice(0, 3)
  }, [game, isThinking])
  const activeHint = suggestions[hintIndex] ?? suggestions[0]

  useEffect(() => {
    localStorage.setItem('yike-settings', JSON.stringify({
      size,
      difficulty,
      sound: soundOn,
      hints: showHints,
    }))
  }, [size, difficulty, soundOn, showHints])

  useEffect(() => {
    localStorage.setItem('yike-learning', JSON.stringify(stats))
  }, [stats])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!game.result || countedResult.current === game.result) return
    countedResult.current = game.result
    setResultOpen(true)
    setStats((current) => ({ ...current, games: current.games + 1 }))
  }, [game.result])

  useEffect(() => {
    if (game.turn !== -1 || game.result) {
      setIsThinking(false)
      return
    }

    setIsThinking(true)
    const timer = window.setTimeout(() => {
      const occupied = game.board.signMap.flat().filter((sign) => sign !== 0).length
      const willingToFinish = game.passes === 1
        && game.history.length > game.size * 2
        && occupied > game.size * game.size * 0.3
      const aiMove = willingToFinish ? null : chooseAiMove(game, difficulty)

      if (!aiMove) {
        setGame(passGoMove(game, commentOnPass(game, false)))
      } else {
        const commentary = commentOnMove(game, aiMove, undefined, aiMove.captured, false, difficulty)
        const result = playGoMove(game, aiMove.vertex, commentary)
        if (result.ok) {
          setGame(result.state)
          if (soundOn) {
            try { playStoneSound(result.captured) } catch { /* Audio is optional. */ }
          }
        } else {
          setGame(passGoMove(game, commentOnPass(game, false)))
        }
      }
      setSelected(null)
      setHintIndex(0)
      setIsThinking(false)
    }, difficulty === 'advanced' ? 720 : 560)

    return () => window.clearTimeout(timer)
  }, [game, difficulty, soundOn])

  const startNewGame = (nextSize: BoardSize) => {
    setSize(nextSize)
    setGame(createGame(nextSize))
    setSelected(null)
    setHintIndex(0)
    setIsThinking(false)
    setResultOpen(false)
    countedResult.current = null
    setToast(`${nextSize} 路新对局开始，你执黑先行。`)
  }

  const requestNewGame = (nextSize: BoardSize) => {
    if (nextSize === size && game.history.length === 0) {
      setToast('棋盘已经准备好了，落下第一子吧。')
      return
    }
    if (game.history.length > 0) {
      setPendingSize(nextSize)
      setConfirmOpen(true)
    } else {
      startNewGame(nextSize)
    }
  }

  const selectVertex = (vertex: Vertex) => {
    if (game.turn !== 1 || game.result || isThinking) return
    setSelected(vertex)
  }

  const selectHint = (vertex: Vertex) => {
    selectVertex(vertex)
    if (window.innerWidth < 1024) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.querySelector('.board-shell')?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      })
    }
  }

  const confirmMove = () => {
    if (!selected) {
      setToast('先点击一个空交叉点，预览后再确认落子。')
      return
    }
    if (game.turn !== 1 || game.result || isThinking) return

    const legality = game.board.analyzeMove(1, selected)
    if (legality.overwrite || legality.suicide || legality.ko) {
      const validation = playGoMove(game, selected, {
        title: '', text: '', concept: '', tone: 'info',
      })
      if (!validation.ok) setToast(validation.error)
      return
    }

    const evaluation = evaluateMove(
      game.board,
      1,
      selected,
      game.history.length,
      game.lastMove,
    )
    const commentary = commentOnMove(
      game,
      evaluation,
      suggestions[0],
      evaluation.captured,
      true,
      difficulty,
    )
    const result = playGoMove(game, selected, commentary)
    if (!result.ok) {
      setToast(result.error)
      return
    }

    setGame(result.state)
    setSelected(null)
    setHintIndex(0)
    setStats((current) => ({ ...current, moves: current.moves + 1 }))
    if (soundOn) {
      try { playStoneSound(result.captured) } catch { /* Audio is optional. */ }
    }
  }

  const pass = () => {
    if (game.turn !== 1 || game.result || isThinking) return
    setGame(passGoMove(game, commentOnPass(game, true)))
    setSelected(null)
    setHintIndex(0)
  }

  const undo = () => {
    if (isThinking || game.history.length === 0) return
    setGame(undoRound(game))
    setSelected(null)
    setHintIndex(0)
    setResultOpen(false)
    setToast('已撤回上一回合，可以试试教练推荐的另一种思路。')
  }

  const blackCaptures = game.board.getCaptures(1)
  const whiteCaptures = game.board.getCaptures(-1)

  return (
    <div className="app-frame">
      <header className="app-header">
        <div className="brand" aria-label="弈课围棋陪练">
          <span className="brand-mark" aria-hidden="true"><i /><b /></span>
          <div>
            <strong>弈课</strong>
            <span>围棋陪练</span>
          </div>
        </div>
        <div className="header-actions">
          <button type="button" className="header-button" onClick={() => setRulesOpen(true)}>
            <BookOpen size={18} />
            <span>棋规速览</span>
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setSoundOn((value) => !value)}
            aria-label={soundOn ? '关闭落子音效' : '开启落子音效'}
            title={soundOn ? '关闭落子音效' : '开启落子音效'}
          >
            {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button type="button" className="new-game-button" onClick={() => requestNewGame(size)}>
            <Plus size={18} />
            新对局
          </button>
        </div>
      </header>

      <main className="app-main">
        <section className="setup-strip" aria-label="对局设置">
          <div className="setting-group">
            <span className="setting-label">棋盘大小</span>
            <div className="segmented-control" role="group" aria-label="选择棋盘大小">
              {([9, 13, 19] as BoardSize[]).map((boardSize) => (
                <button
                  type="button"
                  key={boardSize}
                  className={size === boardSize ? 'is-active' : ''}
                  aria-pressed={size === boardSize}
                  onClick={() => requestNewGame(boardSize)}
                >
                  <strong>{boardSize} 路</strong>
                  <span>{boardSize === 9 ? '小棋盘' : boardSize === 13 ? '中棋盘' : '大棋盘'}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="setting-group difficulty-group">
            <span className="setting-label">陪练难度 <small>可随时切换</small></span>
            <div className="difficulty-control" role="group" aria-label="选择陪练难度">
              {DIFFICULTIES.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={difficulty === item.id ? 'is-active' : ''}
                  aria-pressed={difficulty === item.id}
                  title={item.description}
                  onClick={() => {
                    setDifficulty(item.id)
                    setToast(`已切换为${item.label}：${item.description}`)
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="game-layout">
          <section className="play-column" aria-label="对局棋盘">
            <div className="match-bar">
              <div className="player-score is-current">
                <span className="score-stone is-black" />
                <div><strong>你 · 黑棋</strong><span>提子 {blackCaptures}</span></div>
              </div>
              <div className="match-progress">
                <span>第 {game.history.length + 1} 手</span>
                <strong>{game.result ? '终局' : isThinking ? '白棋思考中' : game.turn === 1 ? '轮到你' : '白棋回合'}</strong>
              </div>
              <div className={`player-score opponent ${game.turn === -1 ? 'is-current' : ''}`}>
                <div><strong>阿弈 · 白棋</strong><span>提子 {whiteCaptures}</span></div>
                <span className="score-stone is-white" />
              </div>
            </div>

            {activeHint && showHints && (
              <div className="mobile-guidance">
                <Lightbulb size={19} aria-hidden="true" />
                <div>
                  <span>落子前建议</span>
                  <button type="button" onClick={() => selectHint(activeHint.vertex)}>
                    选中 {activeHint.coordinate}
                  </button>
                  <p>{activeHint.reason}</p>
                </div>
              </div>
            )}

            <GoBoard
              game={game}
              selected={selected}
              hint={activeHint ?? null}
              showHint={showHints}
              disabled={game.turn !== 1 || isThinking || Boolean(game.result)}
              onSelect={selectVertex}
              onConfirm={confirmMove}
            />

            <div className="game-controls">
              <button
                type="button"
                className="secondary-button"
                onClick={undo}
                disabled={isThinking || game.history.length === 0}
              >
                <Undo2 size={18} />
                悔一回合
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={pass}
                disabled={game.turn !== 1 || isThinking || Boolean(game.result)}
                title="双方连续停一手将进入终局数目"
              >
                <Flag size={17} />
                停一手
              </button>
              <button
                type="button"
                className="primary-button confirm-move"
                onClick={confirmMove}
                disabled={game.turn !== 1 || isThinking || Boolean(game.result)}
              >
                <Check size={19} />
                {selected ? `确认落在 ${game.board.stringifyVertex(selected)}` : '确认落子'}
              </button>
            </div>
            <p className="control-help">先预览，再确认。红色虚线圈是教练建议点，红色实点标记上一手。</p>
          </section>

          <CoachPanel
            game={game}
            difficulty={difficulty}
            suggestions={suggestions}
            hintIndex={hintIndex}
            showHint={showHints}
            isThinking={isThinking}
            onHintIndexChange={setHintIndex}
            onToggleHint={() => setShowHints((value) => !value)}
            onSelectHint={selectHint}
          />
        </div>

        <footer className="app-footer">
          <span>弈课 · 在真实对局中学会围棋</span>
          <span>本机学习记录：{stats.moves} 手 · {stats.games} 局</span>
          <span>记录仅保存在当前浏览器</span>
        </footer>
      </main>

      <RulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
      <ConfirmDialog
        open={confirmOpen}
        title="开始一盘新对局？"
        description={`当前棋谱不会保存。新对局将使用 ${pendingSize} 路棋盘和${DIFFICULTIES.find((item) => item.id === difficulty)?.label}难度。`}
        onOpenChange={setConfirmOpen}
        onConfirm={() => startNewGame(pendingSize)}
      />
      <ResultDialog
        result={game.result}
        open={resultOpen}
        onOpenChange={setResultOpen}
        onRestart={() => startNewGame(size)}
      />
      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  )
}

type GameResultLike = NonNullable<GoState['result']>
