import { useEffect, useRef, useState } from 'react'
import './App.css'

type Screen = 'title' | 'predict' | 'race' | 'result'
type BetType = 'quinella' | 'exacta' | 'trio' | 'trifecta'
type Tactic = '逃げ' | '差し' | 'まくり' | 'まくり差し' | '展開待ち'
type Move = '逃げ' | '差し' | 'まくり' | 'まくり差し' | '展開突き'

type Racer = {
  id: number
  name: string
  shortName: string
  color: string
  type: string
  tactic: Tactic
  start: number
  turn: number
  motor: number
  mental: number
  note: string
}

type Exhibition = {
  st: number
  time: number
  memo: string
}

type RacerDetail = {
  name: string
  shortName: string
  age: number
  branch: string
  rank: string
  winRate: number
  motorNo: number
  motorRate: number
  weight: number
  adjust: string
  tilt: string
  comment: string
}

type Water = {
  name: string
  note: string
  apply: (racer: Racer) => number
}

type Bet = {
  type: BetType
  picks: number[]
  amount: number
  odds: number
}

type RaceResult = {
  order: number[]
  scores: Record<number, number>
  move: Move
  comment: string
  winReason: string
}

type BoatPos = {
  x: number
  y: number
  angle: number
}

type SoundKind = 'tap' | 'select' | 'start' | 'cheer' | 'goal' | 'hit' | 'miss'

type GoalReward = {
  coins: number
  title: string
  item: string
  description: string
}

type Settlement = {
  hit: boolean
  payout: number
  delta: number
  cheerBonus: number
  rewards: GoalReward[]
}

const INITIAL_COINS = 100
const BET_AMOUNTS = [5, 10, 20, 50]
const getDefaultBetAmount = (coins: number) => (coins >= 10 ? 10 : 5)
const BET_TYPES: BetType[] = ['quinella', 'exacta', 'trio', 'trifecta']
const normalizeBetType = (type: string): BetType => (BET_TYPES.includes(type as BetType) ? (type as BetType) : 'quinella')
const BET_LABELS: Record<BetType, string> = {
  quinella: '2連複',
  exacta: '2連単',
  trio: '3連複',
  trifecta: '3連単',
}
const BET_RULES: Record<BetType, string> = {
  quinella: '2艇が1着・2着なら的中',
  exacta: '1着・2着を順番通り',
  trio: '3艇が1着・2着・3着なら的中',
  trifecta: '1着・2着・3着を順番通り',
}
const BET_DIFFICULTY: Record<BetType, string> = {
  quinella: 'ふつう',
  exacta: 'ふつう',
  trio: 'むずい',
  trifecta: '激ムズ',
}

const GOAL_REWARDS: GoalReward[] = [
  { coins: 100, title: '再出発レーサー', item: 'メダル袋', description: 'まずはここから。水面はまだ青い。' },
  { coins: 300, title: '展示見習い', item: '展示メモ帳', description: '展示STと展示タイムが少し見えてきた。' },
  { coins: 500, title: '2連単チャレンジャー', item: '幸運のプロペラ', description: '1着、2着の並びを読む目が育ってきた。' },
  { coins: 1000, title: '水面読み職人', item: '水面読みノート', description: '水面と1マークの気配が噛み合ってきた。' },
  { coins: 3000, title: '万舟ハンター', item: 'オッズ計算機', description: '穴の気配を見逃さない勝負師。' },
  { coins: 5000, title: '1マークの魔術師', item: '1マーク双眼鏡', description: '勝負どころの旋回が見えている。' },
  { coins: 10000, title: 'ボート場の支配人', item: '勝負師サングラス', description: 'もうゲーセン水面の顔役。' },
  { coins: 50000, title: '水上の伝説', item: '謎のお守り', description: '水しぶきの向こうに伝説が立った。' },
  { coins: 100000, title: 'メダル王', item: '黄金のプロペラ', description: 'メダルゲームの王冠が輝いている。' },
]

const racers: Racer[] = [
  { id: 1, name: '白波イン太郎', shortName: '白波', color: '#f8fafc', type: '王道イン', tactic: '逃げ', start: 80, turn: 75, motor: 70, mental: 85, note: 'インなら崩れにくい' },
  { id: 2, name: '黒潮さし男', shortName: '黒潮', color: '#20242d', type: '差し職人', tactic: '差し', start: 70, turn: 88, motor: 68, mental: 76, note: '内を差すのが得意' },
  { id: 3, name: '赤城まくる', shortName: '赤城', color: '#ef4444', type: '一撃まくり', tactic: 'まくり', start: 90, turn: 64, motor: 74, mental: 60, note: 'スタート一撃' },
  { id: 4, name: '青島カド丸', shortName: '青島', color: '#2f80ed', type: 'カド攻め', tactic: 'まくり', start: 86, turn: 78, motor: 82, mental: 66, note: '外から攻める' },
  { id: 5, name: '黄川まくり差し蔵', shortName: '黄川', color: '#facc15', type: '展開待ち', tactic: 'まくり差し', start: 72, turn: 90, motor: 80, mental: 72, note: '空いた水面を突く' },
  { id: 6, name: '緑川大穴太郎', shortName: '緑川', color: '#22c55e', type: '大穴伸び型', tactic: '展開待ち', start: 68, turn: 70, motor: 95, mental: 55, note: '来たらデカい' },
]

const surnames = ['白波', '黒潮', '赤城', '青島', '黄川', '緑川', '波多野', '水野', '海原', '港', '舟木', '速水', '風間', '潮田', '旋回', '瀬戸', '児島', '倉敷', '水島', '沖田', '船越', '川波', '海堂', '波瀬']
const givenNames = ['太郎', '次郎', '一平', '翔', '隼人', '直樹', '拓海', '勝也', '走太', '伸一', '誠', '大地', '蓮', '颯', '巧', '亮', '進', '猛', '優', '司', '航', '竜也', 'まくる', 'さし男', '逃太郎', '伸び蔵', 'ターン丸']
const branchNames = ['岡山支部', '児島支部', '水島支部', '倉敷支部', '瀬戸内支部', '港町支部', '波乗り支部', 'まくり支部']
const adjustOptions = ['なし', '0.5kg', '1.0kg', '1.5kg', 'ペラ調整', '伸び型調整', '出足型調整']
const tiltOptions = ['-0.5', '0.0', '+0.5', '+1.0', '+1.5']
const commentsByLane: Record<number, string[]> = {
  1: ['足は普通。インからしっかり回るだけ', 'スタートは見えている。逃げたい', 'ターンの感じは悪くない'],
  2: ['差せる足はあります', '1号艇の動きを見ていきたい', 'まわり足は良さそう'],
  3: ['スタートは行くつもり', '外から攻めたい', '伸びは悪くない。思い切っていく'],
  4: ['カドならチャンスある', 'スタート勘は悪くない', '一撃狙います'],
  5: ['展開を突ける足はある', '前が競れば出番', 'まくり差しを狙いたい'],
  6: ['モーターはいい。あとは展開', '外からでも伸びはある', '来たら大きいですよ'],
}

const waters: Water[] = [
  { name: '通常水面', note: '基本はイン有利。展示が良い艇も注目。', apply: (r) => (r.id === 1 ? 5 : 0) },
  { name: '荒れ水面', note: 'まわり足と差しが効きやすい。', apply: (r) => (r.turn >= 85 ? 8 : r.turn <= 65 ? -5 : 0) },
  { name: '追い風', note: 'スタートの良い艇が攻めやすい。', apply: (r) => (r.start >= 85 ? 8 : 0) },
  { name: '向かい風', note: 'モーターの良い艇が伸びやすい。', apply: (r) => (r.motor >= 85 ? 8 : 0) },
  { name: '大波乱水面', note: '5号艇・6号艇の絡みに注意。', apply: (r) => (r.id === 6 ? 12 : r.id === 5 ? 8 : r.id === 1 ? -5 : 0) },
  { name: 'プレッシャー水面', note: 'メンタルの強さが効く。', apply: (r) => (r.mental >= 80 ? 8 : r.mental <= 60 ? -6 : 0) },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const rand = (min: number, max: number) => Math.random() * (max - min) + min
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]
const getRacer = (id: number) => racers.find((racer) => racer.id === id) ?? racers[0]
const createRaceDetails = () => {
  const used = new Set<string>()
  return racers.reduce<Record<number, RacerDetail>>((all, racer) => {
    let name = ''
    for (let i = 0; i < 12; i += 1) {
      const specialGiven =
        racer.id === 1 ? pick(['逃太郎', '守', '太郎', '航'])
          : racer.id === 2 ? pick(['さし男', '巧', '差一', '亮'])
            : racer.id === 5 ? pick(['伸び蔵', '差蔵', '巧', '航'])
              : racer.id === 6 ? pick(['大穴太郎', '夢男', '穴蔵', '猛'])
                : pick([...givenNames, 'まくる', '颯', '伸一', '翔'])
      name = `${pick(surnames)} ${specialGiven}`
      if (!used.has(name)) break
    }
    if (used.has(name)) name = `${name}${racer.id}`
    used.add(name)
    const ability = (racer.start + racer.turn + racer.motor + racer.mental) / 4
    const winRate = Number(clamp(3.2 + (ability - 60) / 9 + rand(-0.45, 0.45), 3.2, 7.8).toFixed(2))
    const rank = winRate >= 6.5 ? 'A1' : winRate >= 5.5 ? 'A2' : winRate >= 4.2 ? 'B1' : 'B2'
    const motorRate = Number(clamp(18 + (racer.motor - 60) * 0.8 + rand(-5, 5), 18, 58).toFixed(1))
    all[racer.id] = {
      name,
      shortName: name.split(' ')[0],
      age: Math.floor(rand(21, 53)),
      branch: pick(branchNames),
      rank,
      winRate,
      motorNo: Math.floor(rand(1, 100)),
      motorRate,
      weight: Number(rand(47, 58).toFixed(1)),
      adjust: pick(adjustOptions),
      tilt: pick(tiltOptions),
      comment: pick(commentsByLane[racer.id]),
    }
    return all
  }, {})
}
const requiredPicks = (type: BetType) => {
  const safeType = normalizeBetType(type)
  return safeType === 'trio' || safeType === 'trifecta' ? 3 : 2
}
const isOrdered = (type: BetType) => {
  const safeType = normalizeBetType(type)
  return safeType === 'exacta' || safeType === 'trifecta'
}
const formatPicks = (type: BetType, picks: number[]) =>
  picks.length ? picks.map((id) => `${id}`).join(isOrdered(type) ? ' → ' : '-') : '未選択'

const createExhibitions = () =>
  racers.reduce<Record<number, Exhibition>>((all, racer) => {
    const st = Number(clamp(0.3 - racer.start / 500 + rand(-0.025, 0.025), 0.08, 0.22).toFixed(2))
    const time = Number(clamp(7.03 - racer.motor / 360 - racer.turn / 900 + rand(-0.04, 0.04), 6.68, 6.9).toFixed(2))
    const memo =
      st <= 0.11
        ? '展示ST抜群'
        : time <= 6.72
          ? '伸び足に夢'
          : racer.turn >= 85
            ? 'まわり足良好'
            : racer.id === 1
              ? '先マイ期待'
              : '展開待ち'
    all[racer.id] = { st, time, memo }
    return all
  }, {})

const pickWater = () => waters[Math.floor(Math.random() * waters.length)]

const getDetailBonus = (detail: RacerDetail) => {
  const tiltValue = Number(detail.tilt)
  const tiltBonus = tiltValue > 0 ? tiltValue * 1.1 : tiltValue < 0 ? 1.2 : 0
  const adjustBonus = detail.adjust === '伸び型調整' ? 2 : detail.adjust === '出足型調整' ? 2 : detail.adjust === 'ペラ調整' ? 1 : 0
  const weightBonus = detail.weight <= 50 ? 1.6 : detail.weight >= 56 ? -1 : 0
  return (detail.winRate - 5) * 1.4 + (detail.motorRate - 35) * 0.08 + tiltBonus + adjustBonus + weightBonus
}

const getCourseCorrection = (racerId: number, water: Water) => {
  const base: Record<number, number> = { 1: 18, 2: 10, 3: 5, 4: 0, 5: -5, 6: -10 }
  const multiplier =
    water.name === '通常水面'
      ? 1
      : water.name === '荒れ水面'
        ? 0.66
        : water.name === '追い風'
          ? 0.78
          : water.name === '向かい風'
            ? 0.74
            : water.name === '大波乱水面'
              ? 0.44
              : 0.84
  return base[racerId] * multiplier
}

const getLaneScenarioBonus = (racer: Racer, exhibitions: Record<number, Exhibition>, water: Water, details: Record<number, RacerDetail>) => {
  const ex = exhibitions[racer.id]
  const detail = details[racer.id]
  const first = getRacer(1)
  const firstEx = exhibitions[1]
  const firstDanger =
    (firstEx.st >= 0.18 ? 4 : 0) +
    (firstEx.time >= 6.84 ? 3 : 0) +
    (first.turn < 76 ? 2 : 0) +
    (water.name === '荒れ水面' ? 4 : 0) +
    (water.name === '大波乱水面' ? 6 : 0) +
    (water.name === '追い風' && (exhibitions[3].st <= 0.12 || exhibitions[4].st <= 0.12) ? 4 : 0)

  if (racer.id === 1) {
    const escapeShape = (ex.st <= 0.15 ? 5 : 0) + (racer.turn >= 74 ? 3 : 0) + (racer.mental >= 80 ? 4 : 0) + (water.name === '通常水面' ? 5 : 0)
    return escapeShape - firstDanger * 0.85
  }
  if (racer.id === 2) return (racer.turn >= 85 ? 5 : 0) + (detail.adjust === '出足型調整' ? 2 : 0) + firstDanger * 0.45
  if (racer.id === 3) return (ex.st <= 0.12 ? 7 : ex.st <= 0.14 ? 4 : 0) + (water.name === '追い風' ? 4 : 0) + firstDanger * 0.2
  if (racer.id === 4) return (ex.st <= 0.12 ? 8 : ex.st <= 0.14 ? 4 : 0) + (water.name === '追い風' ? 5 : 0)
  if (racer.id === 5) return (racer.turn >= 88 && racer.motor >= 78 ? 6 : 0) + (water.name === '荒れ水面' || water.name === '大波乱水面' ? 5 : 0) + firstDanger * 0.25
  return (detail.motorRate >= 45 ? 5 : 0) + (ex.time <= 6.73 ? 5 : 0) + (water.name === '大波乱水面' ? 6 : 0) + (water.name === '向かい風' ? 3 : 0)
}

const getBaseScore = (racer: Racer, ex: Exhibition, water: Water, detail: RacerDetail) => {
  const stBonus = ex.st <= 0.11 ? 10 : ex.st <= 0.15 ? 5 : ex.st >= 0.2 ? -4 : 0
  const timeBonus = ex.time <= 6.72 ? 9 : ex.time <= 6.78 ? 5 : ex.time >= 6.86 ? -3 : 0
  return racer.start * 0.22 + racer.turn * 0.28 + racer.motor * 0.22 + racer.mental * 0.12 + stBonus + timeBonus + water.apply(racer) + getDetailBonus(detail) + getCourseCorrection(racer.id, water)
}

const getOdds = (type: BetType, picks: number[], exhibitions: Record<number, Exhibition>, water: Water, details: Record<number, RacerDetail>) => {
  const safeType = normalizeBetType(type)
  if (picks.length < requiredPicks(safeType)) return 0
  const product = picks.reduce((total, id) => {
    const racer = getRacer(id)
    const power = getBaseScore(racer, exhibitions[id], water, details[id])
    const exhibitionDiscount = exhibitions[id].st <= 0.12 || exhibitions[id].time <= 6.72 ? -0.8 : 0
    const upsetDiscount = water.name === '大波乱水面' && id >= 5 ? -1.1 : 0
    const laneOddsBias: Record<number, number> = { 1: -1.6, 2: -0.9, 3: -0.2, 4: 0.5, 5: 1.7, 6: 2.8 }
    const outsideGoodDiscount = id >= 5 && (details[id].motorRate >= 45 || exhibitions[id].time <= 6.73) ? -0.9 : 0
    const singleOdds = clamp((130 - power) / 10 + laneOddsBias[id] + exhibitionDiscount + upsetDiscount + outsideGoodDiscount, 1.6, 18)
    return total * singleOdds
  }, 1)
  const multiplier: Record<BetType, number> = {
    quinella: 0.6,
    exacta: 1.0,
    trio: 0.5,
    trifecta: 1.2,
  }
  const range: Record<BetType, [number, number]> = {
    quinella: [3, 40],
    exacta: [5, 80],
    trio: [8, 150],
    trifecta: [20, 500],
  }
  const [min, max] = range[safeType]
  return Number(clamp(product * multiplier[safeType], min, max).toFixed(1))
}

const decideMove = (winner: Racer): Move => {
  if (winner.id === 1) return '逃げ'
  if (winner.tactic === '差し') return '差し'
  if (winner.tactic === 'まくり') return 'まくり'
  if (winner.tactic === 'まくり差し') return 'まくり差し'
  return '展開突き'
}

const moveComment: Record<Move, string> = {
  逃げ: '1号艇が先マイで押し切り！',
  差し: '内側を差して先頭へ！',
  まくり: '外から一気に攻め切り！',
  まくり差し: '空いた水面をまくり差し！',
  展開突き: '展開を突いて大穴浮上！',
}

const createRaceResult = (exhibitions: Record<number, Exhibition>, water: Water, details: Record<number, RacerDetail>, cheerId: number | null, cheerGauge: number): RaceResult => {
  const scores = racers.reduce<Record<number, number>>((all, racer) => {
    const moveBonus =
      racer.tactic === '逃げ' && racer.id === 1
        ? 10
        : racer.tactic === '差し' && racer.turn >= 85
          ? 8
          : racer.tactic === 'まくり' && exhibitions[racer.id].st <= 0.14
            ? 8
            : racer.tactic === 'まくり差し' && racer.turn >= 85
              ? 10
              : racer.tactic === '展開待ち' && water.name === '大波乱水面'
                ? 8
                : 0
    all[racer.id] = getBaseScore(racer, exhibitions[racer.id], water, details[racer.id]) + getLaneScenarioBonus(racer, exhibitions, water, details) + moveBonus + rand(-14, 14) + (cheerId === racer.id ? (cheerGauge / 6) * 6 : 0)
    return all
  }, {})
  const order = [...racers].sort((a, b) => scores[b.id] - scores[a.id]).map((racer) => racer.id)
  const winner = getRacer(order[0])
  const winnerDetail = details[order[0]]
  const move = decideMove(winner)
  const winReason = winner.id === 1
    ? `${winnerDetail.name}がイン有利を活かして先マイ。展示ST${exhibitions[1].st.toFixed(2)}で大きく遅れなかった。`
    : `${winner.id}号艇 ${winnerDetail.name}は勝率${winnerDetail.winRate.toFixed(2)}、モーター2連率${winnerDetail.motorRate.toFixed(1)}%。${winnerDetail.comment}`
  return { order, scores, move, comment: `${winner.id}号艇 ${winnerDetail.shortName}、${moveComment[move]}`, winReason }
}

const isHit = (bet: Bet | null, result: RaceResult | null) => {
  if (!bet || !result) return false
  const top2 = result.order.slice(0, 2)
  const top3 = result.order.slice(0, 3)
  if (bet.type === 'quinella') return bet.picks.every((id) => top2.includes(id))
  if (bet.type === 'exacta') return bet.picks[0] === result.order[0] && bet.picks[1] === result.order[1]
  if (bet.type === 'trio') return bet.picks.every((id) => top3.includes(id))
  return bet.picks.every((id, index) => result.order[index] === id)
}

const getCheerBonus = (result: RaceResult | null, cheerId: number | null) => {
  if (!result || !cheerId) return 0
  const rank = result.order.indexOf(cheerId) + 1
  if (rank === 1) return 10
  if (rank === 2) return 5
  if (rank === 3) return 3
  return 0
}

const getDebtComment = (debtCount: number) => {
  if (debtCount >= 5) return 'メダル貸付所の常連'
  if (debtCount >= 3) return 'そろそろ2連複から始めた方がいい。'
  if (debtCount === 2) return '展示を見る目を鍛えよう。'
  if (debtCount === 1) return 'まだ立て直せる。'
  return 'まだ1マークがある。'
}

const getProgressWithRank = (progress: number, racerId: number, order: number[]) => {
  const rank = Math.max(order.indexOf(racerId), 0)
  const spread = clamp(progress / 0.5, 0, 1)
  return Math.max(0, progress + spread * ((5 - rank) * 0.014 - racerId * 0.002))
}

const getDisplayedRaceProgress = (elapsedRatio: number) => {
  const finalStartRatio = 0.82
  if (elapsedRatio < finalStartRatio) return (elapsedRatio / finalStartRatio) * 2.84
  const t = clamp((elapsedRatio - finalStartRatio) / (1 - finalStartRatio), 0, 1)
  const eased = 1 - (1 - t) * (1 - t)
  return 2.84 + eased * 0.16
}

const getBoatPosition = (progress: number, racerId: number, order: number[]): BoatPos => {
  const startAngle = (Math.PI * 3) / 4
  const lane = (racerId - 3.5) * 0.75
  const rx = 37 + lane * 0.18
  const ry = 30 + lane * 0.12
  const pointAt = (progressValue: number) => {
    const p = getProgressWithRank(progressValue, racerId, order) % 1
    const angle = startAngle - p * Math.PI * 2
    return {
      x: 50 + Math.cos(angle) * rx,
      y: 51 + Math.sin(angle) * ry,
      angle,
    }
  }

  if (progress >= 2.82) {
    const rank = Math.max(order.indexOf(racerId), 0)
    const from = pointAt(2.82 - rank * 0.006)
    const t = clamp((progress - 2.82 - rank * 0.018) / 0.18, 0, 1)
    const eased = 1 - (1 - t) * (1 - t)
    const goalX = 51.2 - rank * 1.1
    const goalY = 80 + ((rank % 3) - 1) * 1.9 + Math.floor(rank / 3) * 2.2
    return {
      x: from.x + (goalX - from.x) * eased,
      y: from.y + (goalY - from.y) * eased,
      angle: -4 + (rank - 2) * 1.4,
    }
  }

  const { x, y, angle } = pointAt(progress)
  return { x, y, angle: (angle * 180) / Math.PI - 90 }
}

function App() {
  const [screen, setScreen] = useState<Screen>('title')
  const [coins, setCoins] = useState(INITIAL_COINS)
  const [debtCount, setDebtCount] = useState(0)
  const [earnedTitles, setEarnedTitles] = useState<string[]>(() => JSON.parse(localStorage.getItem('boat-derby-titles') ?? '[]'))
  const [raceDetails, setRaceDetails] = useState<Record<number, RacerDetail>>(() => createRaceDetails())
  const [detailId, setDetailId] = useState<number | null>(null)
  const [water, setWater] = useState<Water>(() => pickWater())
  const [exhibitions, setExhibitions] = useState<Record<number, Exhibition>>(() => createExhibitions())
  const [betType, setBetType] = useState<BetType>('quinella')
  const [picks, setPicks] = useState<number[]>([])
  const [betAmount, setBetAmount] = useState(10)
  const [bet, setBet] = useState<Bet | null>(null)
  const [cheerId, setCheerId] = useState<number | null>(null)
  const [cheerGauge, setCheerGauge] = useState(0)
  const [raceProgress, setRaceProgress] = useState(0)
  const [raceOrder, setRaceOrder] = useState([1, 2, 3, 4, 5, 6])
  const [result, setResult] = useState<RaceResult | null>(null)
  const [settlement, setSettlement] = useState<Settlement | null>(null)
  const settledRef = useRef(false)
  const raceResultRef = useRef<RaceResult | null>(null)
  const animationStartRef = useRef<number | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const [muted, setMuted] = useState(() => localStorage.getItem('boat-derby-muted') === 'true')

  const playSound = (kind: SoundKind) => {
    if (muted) return
    const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return

    const context = audioContextRef.current ?? new AudioCtor()
    audioContextRef.current = context
    if (context.state === 'suspended') void context.resume()

    const settings: Record<SoundKind, { frequency: number; duration: number; volume: number; type: OscillatorType }> = {
      tap: { frequency: 520, duration: 0.05, volume: 0.035, type: 'square' },
      select: { frequency: 680, duration: 0.07, volume: 0.04, type: 'triangle' },
      start: { frequency: 360, duration: 0.16, volume: 0.045, type: 'sawtooth' },
      cheer: { frequency: 820, duration: 0.06, volume: 0.035, type: 'triangle' },
      goal: { frequency: 960, duration: 0.18, volume: 0.045, type: 'triangle' },
      hit: { frequency: 1180, duration: 0.22, volume: 0.05, type: 'sine' },
      miss: { frequency: 180, duration: 0.18, volume: 0.035, type: 'sine' },
    }
    const sound = settings[kind]
    const now = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = sound.type
    oscillator.frequency.setValueAtTime(sound.frequency, now)
    if (kind === 'hit') oscillator.frequency.exponentialRampToValueAtTime(sound.frequency * 1.35, now + sound.duration)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(sound.volume, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + sound.duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + sound.duration + 0.02)
  }

  useEffect(() => {
    localStorage.setItem('boat-derby-muted', String(muted))
  }, [muted])

  useEffect(() => {
    localStorage.setItem('boat-derby-titles', JSON.stringify(earnedTitles))
  }, [earnedTitles])

  useEffect(() => {
    if (betAmount > coins) setBetAmount(getDefaultBetAmount(coins))
  }, [betAmount, coins])

  const currentBetType = normalizeBetType(betType)
  const odds = getOdds(currentBetType, picks, exhibitions, water, raceDetails)
  const canStartRace = picks.length === requiredPicks(currentBetType) && betAmount > 0 && coins >= betAmount && coins > 0
  const expectedPayout = canStartRace ? Math.floor(betAmount * odds) : 0
  const nextGoal = GOAL_REWARDS.find((goal) => goal.coins > coins) ?? GOAL_REWARDS[GOAL_REWARDS.length - 1]
  const previousGoalCoins = [...GOAL_REWARDS].reverse().find((goal) => goal.coins <= coins)?.coins ?? 0
  const goalProgress = nextGoal ? clamp(((coins - previousGoalCoins) / Math.max(1, nextGoal.coins - previousGoalCoins)) * 100, 0, 100) : 100
  const lapNumber = clamp(Math.floor(raceProgress) + 1, 1, 3)
  const lapLabel = raceProgress >= 2 ? '最終周回' : `${lapNumber}周目`
  const lapProgress = raceProgress >= 3 ? 1 : raceProgress % 1
  const phase = raceProgress >= 3 ? 'ゴール' : lapLabel
  const liveText =
    raceProgress >= 3
      ? 'ゴール！'
      : raceProgress > 2.96
        ? '先頭艇、ゴール！'
        : raceProgress > 2.9
          ? '白黒バーへ向かう！'
          : raceProgress > 2.78
            ? `ゴール前、先頭は${raceOrder[0]}号艇！`
      : lapProgress < 0.1
        ? 'スタート！'
        : lapProgress < 0.3
          ? raceOrder[0] === 1 ? '1号艇、インから先マイ！' : `${lapLabel}、1マークへ！`
          : lapProgress < 0.5
            ? `${lapLabel}、バック直線！`
            : lapProgress < 0.7
              ? `${lapLabel}、2マーク旋回！`
              : lapProgress < 0.9
                ? `${lapLabel}、ホーム直線！`
                : lapLabel === '最終周回'
                  ? 'ゴールラインへ！'
                  : 'スタート/ゴール前を通過！'

  const resetRaceSetup = (coinBase = coins) => {
    setWater(pickWater())
    setRaceDetails(createRaceDetails())
    setExhibitions(createExhibitions())
    setBetType('quinella')
    setPicks([])
    setBetAmount(getDefaultBetAmount(coinBase))
    setBet(null)
    setCheerId(null)
    setCheerGauge(0)
    setRaceProgress(0)
    setRaceOrder([1, 2, 3, 4, 5, 6])
    setResult(null)
    setSettlement(null)
    setDetailId(null)
    settledRef.current = false
    raceResultRef.current = null
    animationStartRef.current = null
  }

  const addPick = (id: number) => {
    playSound('select')
    setPicks((current) => {
      if (current.includes(id)) return current.filter((pick) => pick !== id)
      const needed = requiredPicks(currentBetType)
      return current.length >= needed ? [...current.slice(0, needed - 1), id] : [...current, id]
    })
  }

  const startPrediction = () => {
    playSound('tap')
    resetRaceSetup()
    setScreen('predict')
  }

  const startRace = () => {
    if (!canStartRace) return
    playSound('start')
    const nextBet = { type: currentBetType, picks: [...picks], amount: betAmount, odds }
    setBet(nextBet)
    setCheerId(picks[0])
    setCheerGauge(0)
    setRaceProgress(0)
    setResult(null)
    setSettlement(null)
    settledRef.current = false
    raceResultRef.current = createRaceResult(exhibitions, water, raceDetails, null, 0)
    animationStartRef.current = performance.now()
    setScreen('race')
  }

  const restartWithMedals = () => {
    playSound('select')
    setCoins(INITIAL_COINS)
    setDebtCount((count) => count + 1)
    resetRaceSetup(INITIAL_COINS)
    setScreen('predict')
  }

  useEffect(() => {
    if (screen !== 'race' || !bet) return
    const finalResult = raceResultRef.current ?? createRaceResult(exhibitions, water, raceDetails, null, 0)
    raceResultRef.current = finalResult
    const startedAt = animationStartRef.current ?? performance.now()
    animationStartRef.current = startedAt
    const duration = 15000
    const timer = window.setInterval(() => {
      const elapsedRatio = clamp((performance.now() - startedAt) / duration, 0, 1)
      const progress = getDisplayedRaceProgress(elapsedRatio)
      setRaceProgress(progress)
      if (progress > 0.8) setRaceOrder(finalResult.order)
      if (progress >= 3) {
        window.clearInterval(timer)
        playSound('goal')
        setResult(finalResult)
        if (!settledRef.current) {
          const hit = isHit(bet, finalResult)
          const payout = hit ? Math.floor(bet.amount * bet.odds) : 0
          const cheerBonus = getCheerBonus(finalResult, cheerId)
          const delta = -bet.amount + payout + cheerBonus
          const nextCoins = Math.max(0, coins + delta)
          const rewards = GOAL_REWARDS.filter((goal) => nextCoins >= goal.coins && !earnedTitles.includes(goal.title))
          if (rewards.length) setEarnedTitles((titles) => [...titles, ...rewards.map((reward) => reward.title)])
          setCoins(nextCoins)
          setSettlement({ hit, payout, delta, cheerBonus, rewards })
          playSound(hit ? 'hit' : 'miss')
          settledRef.current = true
        }
        window.setTimeout(() => setScreen('result'), 850)
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [bet, screen])

  return (
    <main className="app-shell">
      <div className="phone-frame simple-game">
        <header className="top-bar">
          <div>
            <p className="eyebrow">GAME COIN BOAT</p>
            <h1>みんなのボートダービー</h1>
          </div>
          <div className="coin-box"><span className="coin-mark">C</span><strong>{coins}</strong><small>枚</small></div>
          <button className="mute-button" type="button" onClick={() => { setMuted((value) => !value); playSound('tap') }}>{muted ? 'ミュート' : '音あり'}</button>
        </header>

        {screen === 'title' && (
          <section className="screen title-screen">
            <div className="stadium"><div className="medal-stack"><span>C</span><span>C</span><span>C</span></div><div className="big-boat"><span /></div><div className="water-lines" /></div>
            <div className="title-copy"><p>展示を見て、舟券を選んで、3周勝負！</p><p>ゲーム内コインだけで遊べます。</p></div>
            <article className="goal-card">
              <span>次の目標：{nextGoal.coins.toLocaleString()}枚</span>
              <strong>{nextGoal.title}</strong>
              <div><i style={{ width: `${goalProgress}%` }} /></div>
              <p>あと{Math.max(0, nextGoal.coins - coins).toLocaleString()}枚 / 報酬：{nextGoal.item}</p>
            </article>
            <button className="primary-button" type="button" onClick={startPrediction}>予想する</button>
          </section>
        )}

        {screen === 'predict' && (
          <section className="screen predict-screen">
            <button className="back-button" type="button" onClick={() => setScreen('title')}>← 戻る</button>
            <article className="simple-slip">
              <span>今日の水面：{water.name}</span>
              <strong>買い目：{formatPicks(currentBetType, picks)}</strong>
              <p>{water.note}</p>
              <p>舟券：{BET_LABELS[currentBetType]} / BET：{betAmount}枚</p>
              <p>オッズ：{canStartRace ? `${odds.toFixed(1)}倍` : '--'} / 的中時：{canStartRace ? `${expectedPayout}枚` : '--'}</p>
            </article>
            <article className="goal-card compact-goal">
              <span>目標：{nextGoal.title}</span>
              <div><i style={{ width: `${goalProgress}%` }} /></div>
              <p>{coins} / {nextGoal.coins.toLocaleString()}枚　報酬：{nextGoal.item}</p>
            </article>
            {coins > 0 && coins < 10 && <p className="coin-alert">残りコインが少ないです。5枚BETで勝負できます。</p>}
            {coins === 0 && (
              <article className="rescue-card compact-rescue">
                <span>コインがありません</span>
                <p>メダル貸付所で100枚もらえます。</p>
                <em>貸付所利用：{debtCount}回</em>
                <button type="button" onClick={restartWithMedals}>100枚借りて再開</button>
              </article>
            )}
            <article className="condition-panel">
              <span>今日の見どころ</span>
              <p>{[...racers].sort((a, b) => exhibitions[a.id].st - exhibitions[b.id].st)[0].id}号艇は展示ST良し。スタート注目。</p>
              <p>{[...racers].sort((a, b) => exhibitions[a.id].time - exhibitions[b.id].time)[0].id}号艇は展示タイム良し。伸びに注目。</p>
            </article>
            <div className="ticket-tabs simple-tabs">
              {BET_TYPES.map((type) => (
                <button className={currentBetType === type ? 'selected' : ''} type="button" key={type} onClick={() => { setBetType(type); setPicks([]); playSound('select') }}>
                  <strong>{BET_LABELS[type]}</strong><small>{BET_DIFFICULTY[type]}</small>
                </button>
              ))}
            </div>
            <p className="short-help">{BET_RULES[currentBetType]}。まずは2連複がおすすめ。</p>
            <p className="short-help">基本はイン有利。ただし展示や水面で外から一撃もあります。</p>
            <button className="small-button" type="button" onClick={() => { setPicks([]); playSound('tap') }}>買い目をリセット</button>
            <div className="bet-row">{BET_AMOUNTS.map((amount) => <button className={betAmount === amount ? 'selected' : ''} type="button" key={amount} disabled={amount > coins || coins === 0} onClick={() => { setBetAmount(amount); playSound('select') }}>{amount}枚</button>)}</div>
            <div className="simple-racer-grid">
              {racers.map((racer) => {
                const ex = exhibitions[racer.id]
                const detail = raceDetails[racer.id]
                const pickIndex = picks.indexOf(racer.id)
                const badge = pickIndex >= 0 ? (isOrdered(currentBetType) ? `${pickIndex + 1}着` : '選択中') : ''
                return (
                  <div className={`simple-racer-card ${badge ? 'selected' : ''}`} key={racer.id}>
                    <button className="racer-pick-button" type="button" onClick={() => addPick(racer.id)}>
                      <span className={`lane-badge lane-${racer.id}`}>{racer.id}</span>
                      <span><strong>{detail.name}</strong><small>ST {ex.st.toFixed(2)} / T {ex.time.toFixed(2)} / 勝率 {detail.winRate.toFixed(2)} / 2連率 {detail.motorRate.toFixed(1)}%</small><em>{racer.tactic}　{detail.comment}</em></span>
                      <b>{badge || '+'}</b>
                    </button>
                    <button className="detail-button" type="button" onClick={() => setDetailId(racer.id)} aria-label={`${detail.name}の詳細`}>i</button>
                  </div>
                )
              })}
            </div>
            <button className="primary-button" type="button" disabled={!canStartRace} onClick={startRace}>レース開始</button>
          </section>
        )}

        {screen === 'race' && (
          <section className="screen race-screen">
            <div className="race-info"><span>{phase}</span><strong>{liveText}</strong></div>
            {bet && (
              <article className="race-ticket-card">
                <strong>購入：{BET_LABELS[bet.type]} {formatPicks(bet.type, bet.picks)}</strong>
                <span>BET {bet.amount}枚｜{bet.odds.toFixed(1)}倍｜的中時 {Math.floor(bet.amount * bet.odds)}枚</span>
              </article>
            )}
            <div className="oval-digest-course" aria-label="楕円3周コース">
              <div className="oval-line" />
              <div className="start-marker">START</div>
              <div className="digest-line goal">GOAL</div>
              <div className="digest-mark mark1">1M</div>
              <div className="digest-mark mark2">2M</div>
              {racers.map((racer) => {
                const pos = getBoatPosition(raceProgress, racer.id, raceOrder)
                return <div className="digest-boat" key={racer.id} style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: `translate(-50%, -50%) rotate(${pos.angle}deg)`, ['--boat-color' as string]: racer.color }}><span>{racer.id}</span><i /></div>
              })}
            </div>
            <article className="race-status"><p>上位3艇：{raceOrder.slice(0, 3).map((id) => `${id}号艇`).join(' / ')}</p></article>
            <div className="cheer-panel"><span>推し艇：{cheerId ?? '-'}号艇 / {'■'.repeat(cheerGauge)}{'□'.repeat(6 - cheerGauge)}</span><button type="button" onClick={() => { setCheerGauge((g) => clamp(g + 1, 0, 6)); playSound('cheer') }} disabled={cheerGauge >= 6}>応援する！</button></div>
          </section>
        )}

        {screen === 'result' && result && bet && settlement && (
          <section className="screen result-screen">
            <button className="back-button" type="button" onClick={() => { resetRaceSetup(); setScreen('predict') }}>← 予想へ戻る</button>
            <div className={`result-banner ${settlement.hit ? 'hit' : 'miss'}`}><span>{settlement.hit ? '的中！' : 'ハズレ'}</span><strong>{result.comment}</strong></div>
            <div className="podium">{result.order.slice(0, 3).map((id, index) => <div className={`podium-item rank-${index + 1}`} key={id}><span>{index + 1}着</span><strong>{id}号艇</strong><small>{raceDetails[id].name}</small></div>)}</div>
            <div className="summary-panel">
              <p>買い目：{BET_LABELS[bet.type]} {formatPicks(bet.type, bet.picks)}</p>
              <p>BET額：{bet.amount}枚 / オッズ：{bet.odds.toFixed(1)}倍</p>
              <p>払い戻し：{settlement.payout}枚 / 推し艇ボーナス：{settlement.cheerBonus}枚</p>
              <p>コイン増減：{settlement.delta >= 0 ? '+' : ''}{settlement.delta}枚</p>
              <p>決まり手：{result.move}</p>
              <p>勝因：{result.winReason}</p>
              <strong>現在コイン：{coins}枚</strong>
            </div>
            {settlement.rewards.map((reward) => (
              <article className="reward-card" key={reward.title}>
                <span>称号獲得！</span>
                <strong>{reward.title}</strong>
                <p>{reward.description}</p>
                <em>報酬：{reward.item}</em>
              </article>
            ))}
            {coins === 0 && (
              <article className="rescue-card">
                <span>財布、水没。</span>
                <p>メダル残高が0枚になりました。このままでは舟券が買えません。</p>
                <strong>水上メダル貸付所</strong>
                <p>係員：また来たんか……。これは借金ではありません。ゲーム内メダルです。100枚だけ渡しとく。次は展示をちゃんと見ろよ。</p>
                <small>貸付所利用：{debtCount + 1}回目</small>
                <em>{getDebtComment(debtCount + 1)}</em>
                <button type="button" onClick={restartWithMedals}>100枚借りて再開</button>
              </article>
            )}
            <button className="primary-button" type="button" onClick={() => { resetRaceSetup(); setScreen('predict') }}>もう一度遊ぶ</button>
            <button className="secondary-button" type="button" onClick={() => { resetRaceSetup(); setScreen('title') }}>タイトルに戻る</button>
          </section>
        )}
        {detailId && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <article className="racer-modal">
              {(() => {
                const racer = getRacer(detailId)
                const detail = raceDetails[detailId]
                const ex = exhibitions[detailId]
                const outlook =
                  ex.st <= 0.12 ? '展示STが良く、スタート攻勢に期待。'
                    : detail.motorRate >= 45 ? 'モーター2連率が高く、後半の伸びに注意。'
                      : racer.turn >= 85 ? 'まわり足が良く、差し・まくり差し向き。'
                        : racer.id === 6 ? '大外だが、モーター気配はかなり良い。'
                          : '展示気配は平凡。展開を見たい。'
                return (
                  <>
                    <header><span>{detailId}号艇</span><button type="button" onClick={() => setDetailId(null)}>閉じる</button></header>
                    <h2>{detail.name}</h2>
                    <div className="detail-grid">
                      <p>年齢<strong>{detail.age}歳</strong></p>
                      <p>支部<strong>{detail.branch}</strong></p>
                      <p>ランク<strong>{detail.rank}</strong></p>
                      <p>勝率<strong>{detail.winRate.toFixed(2)}</strong></p>
                      <p>平均ST<strong>{(0.28 - racer.start / 600).toFixed(2)}</strong></p>
                      <p>展示ST<strong>{ex.st.toFixed(2)}</strong></p>
                      <p>展示タイム<strong>{ex.time.toFixed(2)}</strong></p>
                      <p>モーターNo<strong>No.{detail.motorNo}</strong></p>
                      <p>2連率<strong>{detail.motorRate.toFixed(1)}%</strong></p>
                      <p>体重<strong>{detail.weight.toFixed(1)}kg</strong></p>
                      <p>調整<strong>{detail.adjust}</strong></p>
                      <p>チルト<strong>{detail.tilt}</strong></p>
                    </div>
                    <p className="detail-comment">得意戦法：{racer.tactic}</p>
                    <p className="detail-comment">選手コメント：{detail.comment}</p>
                    <p className="detail-outlook">今日の見立て：{outlook}</p>
                  </>
                )
              })()}
            </article>
          </div>
        )}
      </div>
    </main>
  )
}

export default App
