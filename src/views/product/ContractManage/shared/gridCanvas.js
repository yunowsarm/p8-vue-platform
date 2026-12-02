// 已保存的柱网区域使用原画布的 800 × 600 坐标，显示时映射到实际图片比例。
export const GRID_WIDTH = 800
export const GRID_HEIGHT = 600

export const GRID_REGION_COLORS = {
  rectangle: 'rgba(59, 130, 246, 0.3)',
  polygon: 'rgba(239, 68, 68, 0.3)',
  circle: 'rgba(139, 92, 246, 0.3)'
}

export function getGridRegionName(region, fallbackName = '') {
  for (const value of [region?.name, region?.ENTERPRISE_FULLNAME, fallbackName]) {
    if (typeof value !== 'string') continue

    const name = value.trim()
    if (name) return name
  }
  return ''
}

function swapsAxes(rotation) {
  return rotation === 90 || rotation === 270
}

export function getGridCanvasSize(image, rotation = 0) {
  let width = GRID_WIDTH
  let height = GRID_HEIGHT
  if (image && image.naturalWidth && image.naturalHeight) {
    const scale = Math.min(1, 1800 / image.naturalWidth, 1400 / image.naturalHeight)
    width = Math.max(1, Math.round(image.naturalWidth * scale))
    height = Math.max(1, Math.round(image.naturalHeight * scale))
  }
  return swapsAxes(rotation) ? { width: height, height: width } : { width, height }
}

export function getGridPoint(canvas, event, rotation = 0) {
  const { left, top, width, height } = canvas.getBoundingClientRect()
  const x = width ? Math.min(1, Math.max(0, (event.clientX - left) / width)) : 0
  const y = height ? Math.min(1, Math.max(0, (event.clientY - top) / height)) : 0

  // 反向映射旋转后的位置，保存时继续使用原图坐标。
  switch (rotation) {
    case 90:
      return { x: y * GRID_WIDTH, y: (1 - x) * GRID_HEIGHT }
    case 180:
      return { x: (1 - x) * GRID_WIDTH, y: (1 - y) * GRID_HEIGHT }
    case 270:
      return { x: (1 - y) * GRID_WIDTH, y: x * GRID_HEIGHT }
    default:
      return { x: x * GRID_WIDTH, y: y * GRID_HEIGHT }
  }
}

function isCoordinate(value) {
  return Number.isFinite(value) || (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
}

function isPoint(point) {
  return point && isCoordinate(point.x) && isCoordinate(point.y)
}

function traceRegion(ctx, region, scaleX, scaleY, openPolygon) {
  switch (region.type) {
    case 'rectangle': {
      if (![region.startX, region.startY, region.endX, region.endY].every(isCoordinate)) return null

      const x = region.startX * scaleX
      const y = region.startY * scaleY
      const width = region.endX * scaleX - x
      const height = region.endY * scaleY - y
      ctx.rect(x, y, width, height)
      return [x + width / 2, y + height / 2]
    }
    case 'circle': {
      const radiusY = region.radiusY == null ? region.radius : region.radiusY
      if (![region.centerX, region.centerY, region.radius, radiusY].every(isCoordinate)) return null

      const x = region.centerX * scaleX
      const y = region.centerY * scaleY
      const horizontalRadius = region.radius * scaleX
      const verticalRadius = radiusY * scaleY
      if (!(horizontalRadius > 0 && verticalRadius > 0)) return null

      ctx.ellipse(x, y, horizontalRadius, verticalRadius, 0, 0, Math.PI * 2)
      return [x, y]
    }
    case 'polygon': {
      const points = region.points
      if (!Array.isArray(points) || points.length < (openPolygon ? 1 : 3) || !points.every(isPoint)) return null

      let minX = points[0].x * scaleX
      let maxX = minX
      let minY = points[0].y * scaleY
      let maxY = minY
      ctx.moveTo(minX, minY)
      for (let index = 1; index < points.length; index += 1) {
        const x = points[index].x * scaleX
        const y = points[index].y * scaleY
        ctx.lineTo(x, y)
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
      if (!openPolygon) ctx.closePath()
      else if (isPoint(region.cursor)) ctx.lineTo(region.cursor.x * scaleX, region.cursor.y * scaleY)

      return [(minX + maxX) / 2, (minY + maxY) / 2]
    }
    default:
      return null
  }
}

export function drawGridCanvas(canvas, image, selections, { draft, activeIndex, showLabels = false, fallbackName, rotation = 0 } = {}) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  const rotatedSideways = swapsAxes(rotation)
  const sourceWidth = rotatedSideways ? height : width
  const sourceHeight = rotatedSideways ? width : height
  const scaleX = sourceWidth / GRID_WIDTH
  const scaleY = sourceHeight / GRID_HEIGHT
  const lineScale = Math.max(scaleX, scaleY)
  const angle = (rotation * Math.PI) / 180
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  if (rotation) {
    ctx.translate(width / 2, height / 2)
    ctx.rotate(angle)
    ctx.translate(-sourceWidth / 2, -sourceHeight / 2)
  }
  if (image) ctx.drawImage(image, 0, 0, sourceWidth, sourceHeight)

  function drawRegion(region, isDraft = false, isActive = false) {
    if (!region) return

    const isDraftPolygon = isDraft && region.type === 'polygon'
    const closePreview = isDraftPolygon && region.closePreview && Array.isArray(region.points) && region.points.length >= 3
    ctx.beginPath()
    const center = traceRegion(ctx, region, scaleX, scaleY, isDraftPolygon && !closePreview)
    if (!center) return

    ctx.save()
    ctx.fillStyle = isActive ? 'rgba(245, 158, 11, 0.35)' : GRID_REGION_COLORS[region.type]
    if (!isActive && typeof region.color === 'string') ctx.fillStyle = region.color
    ctx.strokeStyle = isActive ? '#b45309' : ctx.fillStyle.replace(/^rgba\(([^,]+,[^,]+,[^,]+),[^)]+\)$/, 'rgb($1)')
    ctx.lineWidth = (isActive ? 3 : 2) * lineScale
    if (isDraft) ctx.setLineDash([6 * lineScale, 4 * lineScale])
    if (closePreview) {
      ctx.save()
      ctx.globalAlpha *= 0.55
      ctx.fill()
      ctx.restore()
    } else if (!isDraftPolygon) {
      ctx.fill()
    }
    ctx.stroke()

    if (isDraftPolygon) {
      const [firstPoint, ...otherPoints] = region.points
      ctx.fillStyle = ctx.strokeStyle
      otherPoints.forEach((point) => {
        ctx.beginPath()
        ctx.arc(point.x * scaleX, point.y * scaleY, 4 * lineScale, 0, Math.PI * 2)
        ctx.fill()
      })

      ctx.beginPath()
      ctx.arc(firstPoint.x * scaleX, firstPoint.y * scaleY, (closePreview ? 7 : 5) * lineScale, 0, Math.PI * 2)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.setLineDash([])
      ctx.lineWidth = (closePreview ? 2.5 : 1.75) * lineScale
      ctx.stroke()
    }

    const name = showLabels && !isDraft ? getGridRegionName(region, fallbackName) : ''
    if (name) {
      const [x, y] = center
      if (rotation) {
        ctx.translate(x, y)
        ctx.rotate(-angle)
        ctx.translate(-x, -y)
      }
      ctx.font = `600 ${14 * lineScale}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 3 * lineScale
      ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)'
      ctx.fillStyle = '#fff'
      ctx.strokeText(name, x, y)
      ctx.fillText(name, x, y)
    }
    ctx.restore()
  }

  selections.forEach((region, index) => {
    if (index !== activeIndex) drawRegion(region)
  })
  if (activeIndex != null) drawRegion(selections[activeIndex], false, true)
  if (draft) drawRegion(draft, true)
  ctx.restore()
}

function readImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('柱网图片无法加载'))
    image.src = url
  })
}

async function loadAttachment(api, id) {
  const response = await api['SystemSettings.getFileUrl']({ attachmentId: id }, { responseType: 'blob' })
  const data = response.data
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]))
  try {
    return await readImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function loadGrid(api, dataId) {
  const response = await api['baseData.getFormData']({ dataId, desformCode: 'floor' })
  const primary = response && response.primary
  if (!primary || !primary.table) throw new Error('未获取到楼层数据')

  const rawParams = primary.table.PARAMS
  const parsed = typeof rawParams === 'string' ? JSON.parse(rawParams.trim() || 'null') : rawParams
  const selections = parsed == null ? [] : parsed
  if (!Array.isArray(selections) || selections.some((region) => !region || typeof region !== 'object' || Array.isArray(region))) {
    throw new Error('柱网区域数据格式无效')
  }

  const files = Array.isArray(primary.uploadFiles) ? primary.uploadFiles : []
  const file = files.find((file) => file && (file.id || file.filePath))
  if (!file) return { selections, image: null, imageError: false, missingImage: true }

  let image = null
  if (file.id) image = await loadAttachment(api, file.id).catch(() => null)
  if (!image && file.filePath) image = await readImage(file.filePath).catch(() => null)
  return { selections, image, imageError: !image, missingImage: false }
}
