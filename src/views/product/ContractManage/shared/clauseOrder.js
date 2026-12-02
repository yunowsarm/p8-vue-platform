const FRACTION_DIGITS = 10
const FRACTION_SCALE = 10 ** FRACTION_DIGITS

// Keep the whole part and fractional ticks separate to preserve DECIMAL(20,10) precision.
function parseIndex(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const parts = String(value)
    .trim()
    .match(/^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i)
  if (!parts) return null
  const [, sign, whole, fraction = '', exponent = '0'] = parts
  const digits = (whole + fraction).replace(/^0+/, '')
  if (!digits) return { whole: 0, ticks: 0 }

  const point = digits.length - fraction.length + Number(exponent)
  if (point > 10 || point < 1 - FRACTION_DIGITS) return null
  const wholePart = point > 0 ? Number(digits.slice(0, point).padEnd(point, '0')) : 0
  const fractionalPart = point < 0 ? '0'.repeat(-point) + digits : digits.slice(point)
  if (/[1-9]/.test(fractionalPart.slice(FRACTION_DIGITS))) return null
  const ticks = Number(fractionalPart.slice(0, FRACTION_DIGITS).padEnd(FRACTION_DIGITS, '0'))

  // For negative fractions, store the floor so both parts sort in ascending order.
  if (sign === '-') return ticks ? { whole: -wholePart - 1, ticks: FRACTION_SCALE - ticks } : { whole: -wholePart, ticks: 0 }
  return { whole: wholePart, ticks }
}

function readIndex(value) {
  const index = parseIndex(value)
  if (!index) throw new RangeError('合同条款序号无效或超出精度限制')
  return index
}

function compareIndexes(left, right) {
  return left.whole - right.whole || left.ticks - right.ticks
}

function serializeIndex({ whole, ticks }) {
  if (!ticks) return whole
  const negative = whole < 0
  const magnitude = negative ? -whole - 1 : whole
  const fraction = String(negative ? FRACTION_SCALE - ticks : ticks)
    .padStart(FRACTION_DIGITS, '0')
    .replace(/0+$/, '')
  const decimal = `${negative ? '-' : ''}${magnitude}.${fraction}`
  const number = Number(decimal)
  const parsed = parseIndex(number)
  return parsed && parsed.whole === whole && parsed.ticks === ticks ? number : decimal
}

export function compareClauseOrder(left, right) {
  return compareIndexes(readIndex(left.index), readIndex(right.index))
}

export function normalizeClauseIndex(value) {
  return serializeIndex(readIndex(value))
}

export function insertClauseOrder(items, position) {
  if (!Number.isInteger(position) || position < 0 || position > items.length) throw new RangeError('合同条款插入位置无效')
  if (!items.length) return { index: 0.5, updates: [] }

  const indexes = items.map(({ index }) => readIndex(index))
  if (indexes.some((index, i) => i > 0 && compareIndexes(indexes[i - 1], index) >= 0)) throw new RangeError('合同条款序号重复或排序异常')

  const before = indexes[position - 1]
  const after = indexes[position]
  const left = before || { whole: after.whole - Number(after.ticks === 0), ticks: 0 }
  const right = after || { whole: before.whole + 1, ticks: 0 }

  const wholeSum = left.whole + right.whole
  const halfWhole = Math.floor(wholeSum / 2)
  const halfTicks = Math.floor(((wholeSum - 2 * halfWhole) * FRACTION_SCALE + left.ticks + right.ticks) / 2)
  const midpoint = { whole: halfWhole + Math.floor(halfTicks / FRACTION_SCALE), ticks: halfTicks % FRACTION_SCALE }

  // Integers identify original template clauses, including clauses that have been deleted.
  const candidate = midpoint.ticks ? midpoint : { whole: midpoint.whole, ticks: 1 }
  if (compareIndexes(left, candidate) < 0 && compareIndexes(candidate, right) < 0) return { index: serializeIndex(candidate), updates: [] }
  if (!midpoint.ticks) {
    const previousTick = { whole: midpoint.whole - 1, ticks: FRACTION_SCALE - 1 }
    if (compareIndexes(left, previousTick) < 0 && compareIndexes(previousTick, right) < 0) return { index: serializeIndex(previousTick), updates: [] }
  }

  // When the interval is exhausted, spread only the custom clauses in this unit interval.
  const whole = left.whole
  const inInterval = (index) => index && index.whole === whole && index.ticks > 0
  let start = position
  let end = position
  while (inInterval(indexes[start - 1])) start--
  while (inInterval(indexes[end])) end++

  const step = Math.floor(FRACTION_SCALE / (end - start + 2))
  if (!step) throw new RangeError('当前位置的自定义条款序号已用尽')
  const updates = []
  for (let i = start; i < end; i++) {
    const ticks = (i - start + (i < position ? 1 : 2)) * step
    if (indexes[i].ticks !== ticks) updates.push({ item: items[i], index: serializeIndex({ whole, ticks }) })
  }
  return { index: serializeIndex({ whole, ticks: (position - start + 1) * step }), updates }
}
