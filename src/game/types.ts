export type Stone = 1 | -1
export type Vertex = [number, number]
export type BoardSize = 9 | 13 | 19
export type Difficulty = 'zero' | 'beginner' | 'intermediate' | 'advanced'
export type MoveTone = 'good' | 'neutral' | 'warning' | 'info'

export interface MoveRecord {
  id: number
  number: number
  color: Stone
  vertex: Vertex | null
  coordinate: string
  captured: number
  title: string
  text: string
  concept: string
  tone: MoveTone
}

export interface GameResult {
  black: number
  white: number
  komi: number
  winner: Stone
  margin: number
  blackTerritory: number
  whiteTerritory: number
}

export interface MoveEvaluation {
  vertex: Vertex
  coordinate: string
  score: number
  reason: string
  concept: string
  captured: number
  liberties: number
}

export interface Commentary {
  title: string
  text: string
  concept: string
  tone: MoveTone
}

export const DIFFICULTIES: Array<{
  id: Difficulty
  label: string
  shortLabel: string
  description: string
}> = [
  {
    id: 'zero',
    label: '零基础',
    shortLabel: '零基础',
    description: '细致讲解，对手会留出更多机会',
  },
  {
    id: 'beginner',
    label: '入门',
    shortLabel: '入门',
    description: '温和陪练，练习基本吃子与连接',
  },
  {
    id: 'intermediate',
    label: '进阶',
    shortLabel: '进阶',
    description: '重视棋形与地盘，提示更精炼',
  },
  {
    id: 'advanced',
    label: '挑战',
    shortLabel: '挑战',
    description: '更强的局部计算与反击意识',
  },
]

export const other = (stone: Stone): Stone => (stone === 1 ? -1 : 1)
export const stoneName = (stone: Stone) => (stone === 1 ? '黑棋' : '白棋')
