import Board from '@sabaki/go-board'
import type {
  BoardSize,
  Commentary,
  GameResult,
  MoveRecord,
  Stone,
  Vertex,
} from './types'
import { other } from './types'

interface Snapshot {
  board: Board
  turn: Stone
  passes: number
  lastMove: Vertex | null
}

export interface GoState {
  size: BoardSize
  board: Board
  turn: Stone
  passes: number
  lastMove: Vertex | null
  history: MoveRecord[]
  past: Snapshot[]
  result: GameResult | null
}

export type MoveResult =
  | { ok: true; state: GoState; captured: number }
  | { ok: false; error: string }

const snapshot = (state: GoState): Snapshot => ({
  board: state.board,
  turn: state.turn,
  passes: state.passes,
  lastMove: state.lastMove,
})

export function createGame(size: BoardSize): GoState {
  return {
    size,
    board: Board.fromDimensions(size),
    turn: 1,
    passes: 0,
    lastMove: null,
    history: [],
    past: [],
    result: null,
  }
}

export function coordinate(board: Board, vertex: Vertex) {
  return board.stringifyVertex(vertex)
}

export function playGoMove(
  state: GoState,
  vertex: Vertex,
  commentary: Commentary,
): MoveResult {
  if (state.result) return { ok: false, error: '本局已经结束，请开始新对局。' }

  const analysis = state.board.analyzeMove(state.turn, vertex)
  if (analysis.pass) return { ok: false, error: '这里不在棋盘内，请重新选择。' }
  if (analysis.overwrite) return { ok: false, error: '这里已经有棋子了，请选择空交叉点。' }
  if (analysis.ko) {
    return {
      ok: false,
      error: '打劫：不能立即提回，否则棋局会重复。先在别处下一手。',
    }
  }
  if (analysis.suicide) {
    return {
      ok: false,
      error: '禁入点：这手落下后整块棋没有气，也没有提掉对方棋子。',
    }
  }

  try {
    const nextBoard = state.board.makeMove(state.turn, vertex, {
      preventOverwrite: true,
      preventSuicide: true,
      preventKo: true,
    })
    const captured = nextBoard.getCaptures(state.turn) - state.board.getCaptures(state.turn)
    const number = state.history.length + 1
    const record: MoveRecord = {
      id: Date.now() + number,
      number,
      color: state.turn,
      vertex,
      coordinate: coordinate(state.board, vertex),
      captured,
      ...commentary,
    }

    return {
      ok: true,
      captured,
      state: {
        ...state,
        board: nextBoard,
        turn: other(state.turn),
        passes: 0,
        lastMove: vertex,
        history: [...state.history, record],
        past: [...state.past, snapshot(state)],
      },
    }
  } catch {
    return { ok: false, error: '这手棋目前不合法，请换一个交叉点。' }
  }
}

export function passGoMove(state: GoState, commentary: Commentary): GoState {
  const passes = state.passes + 1
  const number = state.history.length + 1
  const record: MoveRecord = {
    id: Date.now() + number,
    number,
    color: state.turn,
    vertex: null,
    coordinate: '停一手',
    captured: 0,
    ...commentary,
  }
  const next: GoState = {
    ...state,
    board: state.board.clone(),
    turn: other(state.turn),
    passes,
    lastMove: null,
    history: [...state.history, record],
    past: [...state.past, snapshot(state)],
  }

  return passes >= 2 ? { ...next, result: scoreBoard(next.board) } : next
}

export function undoRound(state: GoState): GoState {
  if (state.past.length === 0) return state
  const steps = Math.min(2, state.past.length)
  const targetIndex = state.past.length - steps
  const target = state.past[targetIndex]

  return {
    ...state,
    board: target.board,
    turn: target.turn,
    passes: target.passes,
    lastMove: target.lastMove,
    history: state.history.slice(0, targetIndex),
    past: state.past.slice(0, targetIndex),
    result: null,
  }
}

export function scoreBoard(board: Board, komi = 7.5): GameResult {
  const visited = new Set<string>()
  let blackStones = 0
  let whiteStones = 0
  let blackTerritory = 0
  let whiteTerritory = 0

  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      const sign = board.get([x, y])
      if (sign === 1) blackStones += 1
      if (sign === -1) whiteStones += 1
      if (sign !== 0 || visited.has(`${x},${y}`)) continue

      const region = board.getConnectedComponent([x, y], (v) => board.get(v) === 0)
      const borders = new Set<Stone>()
      for (const vertex of region) {
        visited.add(`${vertex[0]},${vertex[1]}`)
        for (const neighbor of board.getNeighbors(vertex)) {
          const neighborSign = board.get(neighbor)
          if (neighborSign === 1 || neighborSign === -1) borders.add(neighborSign)
        }
      }
      if (borders.size === 1) {
        if (borders.has(1)) blackTerritory += region.length
        if (borders.has(-1)) whiteTerritory += region.length
      }
    }
  }

  const black = blackStones + blackTerritory
  const white = whiteStones + whiteTerritory + komi
  const winner: Stone = black > white ? 1 : -1

  return {
    black,
    white,
    komi,
    winner,
    margin: Math.abs(black - white),
    blackTerritory,
    whiteTerritory,
  }
}

export function legalVertices(board: Board, stone: Stone): Vertex[] {
  const vertices: Vertex[] = []
  for (let y = 0; y < board.height; y += 1) {
    for (let x = 0; x < board.width; x += 1) {
      const vertex: Vertex = [x, y]
      const analysis = board.analyzeMove(stone, vertex)
      if (!analysis.overwrite && !analysis.suicide && !analysis.ko) vertices.push(vertex)
    }
  }
  return vertices
}

export function getStarPoints(size: BoardSize): Vertex[] {
  if (size === 9) {
    return [
      [2, 2], [6, 2], [4, 4], [2, 6], [6, 6],
    ]
  }
  const low = size === 13 ? 3 : 3
  const high = size - 1 - low
  const mid = (size - 1) / 2
  return [
    [low, low], [high, low], [mid, mid], [low, high], [high, high],
    [low, mid], [high, mid], [mid, low], [mid, high],
  ]
}
