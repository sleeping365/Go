import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { GameResult } from '@/game/types'

interface RulesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RulesDialog({ open, onOpenChange }: RulesDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content rules-dialog">
          <div className="dialog-heading">
            <div>
              <span className="section-label">零基础也能看懂</span>
              <Dialog.Title>五条规则，开始第一局</Dialog.Title>
            </div>
            <Dialog.Close className="icon-button" aria-label="关闭规则说明">
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="dialog-intro">
            不用先背完理论。对局时，阿弈会在这些规则真正出现时再解释。
          </Dialog.Description>
          <ol className="rules-list">
            <li>
              <strong>落在交叉点</strong>
              <p>你执黑先行，之后黑白交替。棋子落下后不能移动，只能被提走。</p>
            </li>
            <li>
              <strong>有“气”才能留在棋盘</strong>
              <p>与棋子上下左右相连的空点叫“气”。一整块棋的气都被对方占住，就会被提走。</p>
            </li>
            <li>
              <strong>不要下禁入点</strong>
              <p>若一手落下后自己没有气、也没有提掉对方棋子，这一手通常不合法。</p>
            </li>
            <li>
              <strong>打劫不能立刻提回</strong>
              <p>如果提回会恢复上一手完全相同局面，需要先在别处下一手，再回来处理。</p>
            </li>
            <li>
              <strong>双方连续停一手则终局</strong>
              <p>本应用采用中国面积规则的简易数目：活子与围住的空点计子，白棋贴 7.5 子；不自动判断复杂死活。</p>
            </li>
          </ol>
          <div className="keyboard-help">
            <strong>棋盘操作</strong>
            <span>点击交叉点预览，再点“确认落子”。也可聚焦棋盘后用方向键移动、回车确认。</span>
          </div>
          <Dialog.Close className="primary-button dialog-primary">明白了，继续对局</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  onOpenChange,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content confirm-dialog">
          <div className="dialog-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="关闭">
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description>{description}</Dialog.Description>
          <div className="dialog-actions">
            <Dialog.Close className="secondary-button">保留当前对局</Dialog.Close>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                onConfirm()
                onOpenChange(false)
              }}
            >
              开始新对局
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface ResultDialogProps {
  result: GameResult | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRestart: () => void
}

export function ResultDialog({ result, open, onOpenChange, onRestart }: ResultDialogProps) {
  if (!result) return null
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content result-dialog">
          <div className="dialog-heading">
            <div>
              <span className="section-label">本局完成</span>
              <Dialog.Title>{result.winner === 1 ? '黑棋胜' : '白棋胜'} {result.margin.toFixed(1)} 子</Dialog.Title>
            </div>
            <Dialog.Close className="icon-button" aria-label="关闭并查看棋盘">
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description>
            这是一次简易面积数目，帮助你建立“棋子与围空都算”的概念。
          </Dialog.Description>
          <div className="score-table" role="table" aria-label="终局数目">
            <div role="row" className="score-head">
              <span role="columnheader">双方</span>
              <span role="columnheader">棋盘活子与围空</span>
              <span role="columnheader">总计</span>
            </div>
            <div role="row">
              <strong role="cell">黑棋</strong>
              <span role="cell">含围空 {result.blackTerritory} 子</span>
              <strong role="cell">{result.black}</strong>
            </div>
            <div role="row">
              <strong role="cell">白棋</strong>
              <span role="cell">含围空 {result.whiteTerritory} 子，贴目 {result.komi}</span>
              <strong role="cell">{result.white.toFixed(1)}</strong>
            </div>
          </div>
          <p className="score-disclaimer">复杂死活尚需双方确认，因此本结果仅用于教学练习，不作为正式比赛判定。</p>
          <div className="dialog-actions">
            <Dialog.Close className="secondary-button">查看最终棋盘</Dialog.Close>
            <button type="button" className="primary-button" onClick={onRestart}>再来一局</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
