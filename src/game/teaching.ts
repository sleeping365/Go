import type Board from '@sabaki/go-board'
import { coordinate, getStarPoints, legalVertices } from './engine'
import type { GoState } from './engine'
import type {
  Commentary,
  Difficulty,
  MoveEvaluation,
  Stone,
  Vertex,
} from './types'
import { other, stoneName } from './types'

interface MoveFacts {
  adjacentFriends: number
  adjacentEnemies: number
  rescue: boolean
  atari: boolean
  eyeLike: boolean
  starPoint: boolean
}

function moveFacts(board: Board, stone: Stone, vertex: Vertex, nextBoard: Board): MoveFacts {
  const neighbors = board.getNeighbors(vertex)
  const adjacentFriends = neighbors.filter((v) => board.get(v) === stone).length
  const adjacentEnemies = neighbors.filter((v) => board.get(v) === other(stone)).length
  const rescue = neighbors.some(
    (v) => board.get(v) === stone && board.getLiberties(v).length === 1,
  ) && nextBoard.getLiberties(vertex).length > 1
  const atari = nextBoard
    .getNeighbors(vertex)
    .some((v) => nextBoard.get(v) === other(stone) && nextBoard.getLiberties(v).length === 1)
  const eyeLike = neighbors.length >= 2 && neighbors.every((v) => board.get(v) === stone)
  const starPoint = getStarPoints(board.width as 9 | 13 | 19).some(
    ([x, y]) => x === vertex[0] && y === vertex[1],
  )
  return { adjacentFriends, adjacentEnemies, rescue, atari, eyeLike, starPoint }
}

export function evaluateMove(
  board: Board,
  stone: Stone,
  vertex: Vertex,
  moveCount: number,
  lastMove: Vertex | null,
): MoveEvaluation {
  const nextBoard = board.makeMove(stone, vertex, {
    preventOverwrite: true,
    preventSuicide: true,
    preventKo: true,
  })
  const captured = nextBoard.getCaptures(stone) - board.getCaptures(stone)
  const liberties = nextBoard.getLiberties(vertex).length
  const facts = moveFacts(board, stone, vertex, nextBoard)
  const [x, y] = vertex
  const edgeDistance = Math.min(x, y, board.width - 1 - x, board.height - 1 - y)
  const opening = moveCount < board.width * 1.6
  let score = 20 + Math.min(liberties, 5) * 3

  if (captured > 0) score += 120 + captured * 35
  if (facts.rescue) score += 75
  if (facts.atari) score += 38
  if (facts.adjacentFriends > 0) score += facts.adjacentFriends * 7
  if (facts.adjacentEnemies > 0) score += facts.adjacentEnemies * 6
  if (facts.eyeLike && captured === 0 && !facts.rescue) score -= 55
  if (liberties === 1 && captured === 0) score -= 95
  if (edgeDistance === 0) score -= opening ? 26 : 12
  if (edgeDistance === 1 && opening) score -= 5
  if (opening && facts.starPoint) score += 30
  if (opening && x <= 3 && y <= 3 && edgeDistance >= 2) score += 10
  if (opening && x >= board.width - 4 && y <= 3 && edgeDistance >= 2) score += 10
  if (opening && x <= 3 && y >= board.height - 4 && edgeDistance >= 2) score += 10
  if (opening && x >= board.width - 4 && y >= board.height - 4 && edgeDistance >= 2) score += 10

  if (lastMove) {
    const distance = board.getDistance(vertex, lastMove)
    if (distance >= 2 && distance <= 4) score += 10
    if (distance > 7 && moveCount > board.width) score -= 7
  }

  let reason = '这里兼顾向外发展与留出气口，是一手稳健的棋。'
  let concept = '棋子的气'
  if (captured > 0) {
    reason = `这手能提掉 ${captured} 颗对方棋子。先吃掉没有气的棋，是当前最直接的收获。`
    concept = '提子'
  } else if (facts.rescue) {
    reason = `相邻的己方棋块正被“打吃”，落在这里可以把这口气接上，并增加到 ${liberties} 口气。`
    concept = '长气与救援'
  } else if (liberties === 1) {
    reason = '这手落下后只剩一口气，对方下一手就可能提掉，应优先寻找更安全的点。'
    concept = '避免自投罗网'
  } else if (facts.eyeLike && captured === 0) {
    reason = '这里像是己方的眼位。自己的棋子不要急着填满眼位，否则可能损害整块的活路。'
    concept = '眼位'
  } else if (facts.atari) {
    reason = '这手会让相邻对方棋块只剩一口气，形成“打吃”，迫使对方处理局部。'
    concept = '打吃'
  } else if (opening && facts.starPoint) {
    reason = '开局优先占角部要点。角上有两条边借助，通常用较少棋子就能建立根据地。'
    concept = '金角银边草肚皮'
  } else if (facts.adjacentFriends > 0) {
    reason = '这手能与相邻友棋互相照应，保持连接，减少被对方分断的风险。'
    concept = '连接'
  } else if (facts.adjacentEnemies > 0) {
    reason = '这手贴近对方棋子，能参与当前局部攻防，同时保留继续向外发展的气口。'
    concept = '接触战'
  } else if (opening && edgeDistance >= 2) {
    reason = '现在棋子还少，先把子落在边角的宽广处，比过早缠斗更容易建立自己的势力。'
    concept = '布局'
  }

  return {
    vertex,
    coordinate: coordinate(board, vertex),
    score,
    reason,
    concept,
    captured,
    liberties,
  }
}

export function rankMoves(state: GoState, stone: Stone): MoveEvaluation[] {
  return legalVertices(state.board, stone)
    .map((vertex) =>
      evaluateMove(state.board, stone, vertex, state.history.length, state.lastMove),
    )
    .sort((a, b) => b.score - a.score)
}

function randomIndex(length: number) {
  return Math.floor(Math.random() * length)
}

export function chooseAiMove(state: GoState, difficulty: Difficulty): MoveEvaluation | null {
  const ranked = rankMoves(state, -1)
  if (ranked.length === 0) return null

  if (difficulty === 'advanced') {
    const candidates = ranked.slice(0, Math.min(8, ranked.length))
    for (const candidate of candidates) {
      const next = state.board.makeMove(-1, candidate.vertex, {
        preventOverwrite: true,
        preventSuicide: true,
        preventKo: true,
      })
      let largestReply = 0
      for (const reply of legalVertices(next, 1)) {
        if (!next.analyzeMove(1, reply).capturing) continue
        const afterReply = next.makeMove(1, reply)
        largestReply = Math.max(largestReply, afterReply.getCaptures(1) - next.getCaptures(1))
      }
      candidate.score -= largestReply * 42
    }
    candidates.sort((a, b) => b.score - a.score)
    return candidates[0]
  }

  const poolSize = difficulty === 'zero' ? 14 : difficulty === 'beginner' ? 7 : 3
  const noise = difficulty === 'zero' ? 34 : difficulty === 'beginner' ? 18 : 6
  const pool = ranked.slice(0, Math.min(poolSize, ranked.length))
  const noisy = pool
    .map((move) => ({ move, value: move.score + Math.random() * noise }))
    .sort((a, b) => b.value - a.value)

  if (difficulty === 'zero' && Math.random() < 0.16 && noisy.length > 3) {
    return noisy[1 + randomIndex(Math.min(4, noisy.length - 1))].move
  }
  return noisy[0].move
}

export function commentOnMove(
  before: GoState,
  evaluation: MoveEvaluation,
  best: MoveEvaluation | undefined,
  captured: number,
  isUser: boolean,
  difficulty: Difficulty,
): Commentary {
  const colorName = stoneName(before.turn)
  const point = evaluation.coordinate

  if (!isUser) {
    return {
      title: `${colorName}落在 ${point}`,
      text: `${colorName}的考虑是：${evaluation.reason}`,
      concept: evaluation.concept,
      tone: captured > 0 ? 'warning' : 'info',
    }
  }

  const gap = best ? best.score - evaluation.score : 0

  if (captured > 0) {
    if (gap >= 65 && best) {
      return {
        title: '提子不等于好棋：你因小失大',
        text: `你在 ${point} 提了 ${captured} 子，却漏掉了更重要的 ${best.coordinate}。${best.reason} 你的问题是先看见了局部收益，没有先比较全盘轻重；这种“见子就吃”的习惯必须改掉。`,
        concept: '急所优先于局部收益',
        tone: 'warning',
      }
    }
    return {
      title: '提子成立，但这只是基本计算',
      text: `你在 ${point} 提掉 ${captured} 子，说明你这次看清了对方最后一口气。${difficulty === 'zero' ? '这是提子规则，不是值得夸奖的高级技巧。' : '不要因这点收获放松判断。'} 接下来必须检查自己的棋块是否变薄、是否给了对方反击的先后手。`,
      concept: '提子后的得失',
      tone: 'neutral',
    }
  }

  if (evaluation.liberties === 1) {
    return {
      title: '明显失误：你把自己送进了打吃',
      text: `你在 ${point} 落下后，整块棋只剩一口气。这说明你落子前没有计算“下完之后还剩几口气”，只是看了落点本身。先找向外的气口，必要时用“长”增加气；不要等对方打吃了才补救。`,
      concept: '落子后先算气',
      tone: 'warning',
    }
  }

  if (gap <= 14) {
    return {
      title: '这手合格，没有明显失误',
      text: `${point} 接近当前较优选择。${evaluation.reason} 但一手合格不代表局面已经安全；你仍要继续检查双方棋块的气、连接和后续手段，不要在这里自我满足。`,
      concept: evaluation.concept,
      tone: 'neutral',
    }
  }

  if (gap >= 65 && best) {
    return {
      title: '明显失误：你没有先找急所',
      text: `你在 ${point} 落子，把一手棋用在了次要位置；当前更应优先处理 ${best.coordinate}。${best.reason} 你的不足是没有先比较“哪里最危险、哪里收益最大”，而是直接下了自己想下的点。以后落子前必须先做这一步比较。`,
      concept: '急所优先',
      tone: 'warning',
    }
  }

  return {
    title: '这手偏缓：行棋效率不够',
    text: best
      ? `你在 ${point} 投入了一手，却没有抓住当前重点。相比之下，${best.coordinate} 更有价值：${best.reason} 你的问题是只考虑自己的意图，没有同时判断对方的威胁和这手棋的实际收益。`
      : `你在 ${point} 落子，但这手没有充分改善棋块的气、连接或地盘。落子前必须说清楚这手解决了什么问题；说不出来，就说明判断还不够严谨。`,
    concept: '行棋效率',
    tone: 'neutral',
  }
}

export function commentOnPass(state: GoState, isUser: boolean): Commentary {
  if (isUser) {
    return {
      title: state.history.length < 8 ? '无意义的停一手：你让出了主动权' : '停一手需要充分理由',
      text: state.history.length < 8
        ? '开局还有大量空旷要点，你现在停一手几乎等于白送对方一次落子机会。不要用它逃避判断；先找出最有价值的空点。双方连续停一手会终局。'
        : '如果你说不出“为什么任何落子都没有价值”，这手停一手就是判断偷懒。确认没有急所、没有可围之地后才能停；对方也停一手就会进入简易数目。',
      concept: '停一手的代价',
      tone: state.history.length < 8 ? 'warning' : 'info',
    }
  }
  return {
    title: '白棋停了一手',
    text: '白棋暂时没有选到合适的落点。你可以继续抢占棋盘上的要点；如果你也停一手，就会终局数目。',
    concept: '停一手与终局',
    tone: 'info',
  }
}
