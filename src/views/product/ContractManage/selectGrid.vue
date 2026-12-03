<template>
  <list-layout :header-visible="false">
    <template #center>
      <section class="grid-editor" aria-label="选择柱网" @keydown.esc="handleEscape">
        <header class="grid-editor__toolbar">
          <div class="grid-editor__toolbar-start">
            <div class="grid-editor__tools" role="group" aria-label="框选方式">
              <button
                v-for="(label, mode) in shapeLabels"
                :key="mode"
                type="button"
                class="grid-editor__tool"
                :aria-pressed="currentMode === mode ? 'true' : 'false'"
                :disabled="!canEdit || (hasDraft && currentMode !== mode)"
                @click="setMode(mode)">
                {{ label }}
              </button>
            </div>
            <div v-if="image" class="grid-editor__tools" role="group" aria-label="旋转图纸">
              <el-button size="small" :disabled="!canRotate" @click="rotateGrid(-90)">左转 90°</el-button>
              <el-button size="small" :disabled="!canRotate" @click="rotateGrid(90)">右转 90°</el-button>
            </div>
          </div>

          <div class="grid-editor__actions">
            <span class="grid-editor__status" :class="{ 'grid-editor__status--error': saveError }" role="status">{{ saveStatus }}</span>
            <el-button size="small" :disabled="!canEdit || hasDraft" @click="saveCanvas">导出图片</el-button>
            <el-button type="primary" size="small" :loading="saving" :disabled="!canEdit || !hasChanges || hasDraft" @click="saveRegionData">保存柱网</el-button>
          </div>
        </header>

        <div class="grid-editor__body">
          <div class="grid-editor__drawing">
            <div v-if="hasCanvas" class="grid-editor__instructions">
              <div>
                <p v-if="missingImage" class="grid-editor__notice">当前楼层暂无图纸，可在空白画布上框选。</p>
                <span>{{ instructions }}</span>
              </div>
              <div class="grid-editor__draft-actions">
                <template v-if="currentMode === 'polygon'">
                  <el-button type="text" size="small" :disabled="!polygonPoints.length" @click="undoLastPoint">撤销上一点</el-button>
                  <el-button type="text" size="small" :disabled="polygonPoints.length < 3" @click="completePolygon">完成多边形</el-button>
                </template>
                <el-button type="text" size="small" :disabled="!hasDraft" @click="cancelDrawing">取消绘制</el-button>
              </div>
            </div>

            <div class="grid-editor__stage" :aria-busy="loading ? 'true' : 'false'">
              <canvas
                v-if="hasCanvas"
                ref="canvas"
                class="grid-editor__canvas"
                :class="{ 'grid-editor__canvas--editable': canEdit, 'grid-editor__canvas--closing': polygonClosing }"
                :width="canvasSize.width"
                :height="canvasSize.height"
                :aria-label="missingImage ? '柱网空白画布' : '柱网图纸'"
                :aria-disabled="canEdit ? 'false' : 'true'"
                :tabindex="canEdit ? 0 : -1"
                @pointerdown="handlePointerDown"
                @pointermove="movePolygonCursor"
                @lostpointercapture="cancelPointer"
                @pointerleave="leaveCanvas"
                @click="addPolygonPoint"
                @dblclick.prevent="completePolygon"></canvas>
              <div v-else class="grid-editor__placeholder" role="status">
                <p>{{ loadStatus }}</p>
                <el-button v-if="loadFailed" size="small" @click="loadFloor">重新加载</el-button>
              </div>
              <span v-if="polygonClosing" class="grid-editor__close-hint" role="status">点击起点闭合多边形</span>
            </div>
          </div>

          <aside class="grid-editor__regions" aria-label="已选区域">
            <div class="grid-editor__region-header">
              <h3>
                已选区域
                <span>{{ selections.length }}</span>
              </h3>
              <el-button v-if="lastDeletion" type="text" size="small" :disabled="!canEdit || hasDraft" @click="undoDeletion">撤销删除</el-button>
            </div>

            <ul v-if="selections.length" class="grid-editor__region-list">
              <li v-for="(selection, index) in selections" :key="selection.id || index" class="grid-editor__region" :class="{ 'grid-editor__region--active': activeIndex === index }">
                <div class="grid-editor__region-line">
                  <button
                    type="button"
                    class="grid-editor__region-label"
                    :aria-pressed="activeIndex === index ? 'true' : 'false'"
                    :disabled="!hasCanvas || Boolean(renameDraft)"
                    @click="toggleRegion(index)">
                    <span class="grid-editor__swatch" :style="{ backgroundColor: selection.color || regionColors[selection.type] }" aria-hidden="true"></span>
                    <span>
                      {{ regionName(selection) || '区域 ' + (index + 1) }}
                      <small>{{ regionDetails(selection) }}</small>
                    </span>
                  </button>
                  <div class="grid-editor__region-actions">
                    <el-button type="text" size="small" :disabled="!canEdit || hasDraft" @click="beginRename(selection, index, $event)">改名</el-button>
                    <el-button type="text" size="small" class="grid-editor__delete" :disabled="!canEdit || hasDraft" @click="removeSelection(index)">删除</el-button>
                  </div>
                </div>
                <form v-if="renameDraft && renameDraft.selection === selection" class="grid-editor__rename" @submit.stop.prevent="applyRename" @keydown.esc.stop.prevent="cancelRename">
                  <input ref="renameInput" v-model="renameDraft.name" type="text" aria-label="标注名称" placeholder="请输入标注名称" />
                  <div class="grid-editor__region-actions">
                    <el-button size="small" @click="cancelRename">取消</el-button>
                    <el-button size="small" type="primary" native-type="submit" :disabled="!renameDraft.name.trim()">确定</el-button>
                  </div>
                </form>
              </li>
            </ul>
            <p v-else-if="!loading" class="grid-editor__empty">暂无已选区域</p>
          </aside>
        </div>
      </section>
    </template>
  </list-layout>
</template>

<script>
import { P8ListLayout as ListLayout } from 'p8-components-ui'
import { GRID_WIDTH, GRID_HEIGHT, GRID_REGION_COLORS, getGridCanvasSize, getGridPoint, getGridRegionName, drawGridCanvas, loadGrid } from './shared/gridCanvas'

const SHAPE_LABELS = {
  rectangle: '矩形',
  polygon: '多边形',
  circle: '圆形'
}

const INSTRUCTIONS = {
  rectangle: '拖动绘制矩形，松开后添加区域。',
  polygon: '点击添加顶点，至少三个顶点后可点击起点闭合。',
  circle: '从圆心向外拖动，松开后添加区域。'
}

const MIN_DRAG_PX = 5
const POLYGON_CLOSE_RADIUS_PX = 10

export default {
  name: 'SelectContractGrid',
  components: { ListLayout },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      shapeLabels: SHAPE_LABELS,
      regionColors: GRID_REGION_COLORS,
      currentMode: 'rectangle',
      image: null,
      rotation: 0,
      missingImage: false,
      selections: [],
      savedParams: '[]',
      loading: true,
      loadFailed: false,
      loadStatus: '正在加载柱网图纸…',
      loadRequest: 0,
      saving: false,
      pendingSave: null,
      saveError: false,
      savedOnce: false,
      drag: null,
      polygonPoints: [],
      polygonCursor: null,
      activeIndex: null,
      renameDraft: null,
      lastDeletion: null
    }
  },
  computed: {
    contract() {
      return this.row[0] || {}
    },
    floorId() {
      return this.contract.FLOOR
    },
    canvasSize() {
      return getGridCanvasSize(this.image, this.rotation)
    },
    hasCanvas() {
      return Boolean(this.image) || this.missingImage
    },
    canEdit() {
      return this.hasCanvas && !this.loading && !this.saving && !this.renameDraft
    },
    hasDraft() {
      return Boolean(this.drag || this.polygonPoints.length)
    },
    canRotate() {
      return Boolean(this.image) && this.canEdit && !this.hasDraft
    },
    params() {
      return JSON.stringify(this.selections)
    },
    hasChanges() {
      return this.params !== this.savedParams
    },
    saveStatus() {
      if (!this.hasCanvas) return ''
      if (this.saving) return '正在保存…'
      if (this.saveError) return '保存失败，请重试'
      if (this.hasChanges) return '有未保存的修改'
      if (this.savedOnce) return '已保存'
      return ''
    },
    instructions() {
      return INSTRUCTIONS[this.currentMode]
    },
    polygonClosing() {
      return this.polygonPoints.length >= 3 && this.polygonCursor === this.polygonPoints[0]
    },
    draft() {
      if (this.drag) return this.getDragShape(this.drag.end)
      if (this.polygonPoints.length) return { type: 'polygon', points: this.polygonPoints, cursor: this.polygonCursor, closePreview: this.polygonClosing }
      return null
    }
  },
  watch: {
    floorId() {
      this.loadFloor()
    },
    'contract.ID'() {
      this.activeIndex = null
      this.renameDraft = null
      this.cancelDrawing()
    }
  },
  mounted() {
    this.loadFloor()
  },
  beforeDestroy() {
    this.loadRequest += 1
    this.endDrag()
  },
  methods: {
    async loadFloor() {
      const request = ++this.loadRequest
      const floorId = this.floorId
      const hasFloor = floorId != null && floorId !== ''
      this.cancelDrawing()
      this.image = null
      this.rotation = 0
      this.missingImage = false
      this.selections = []
      this.savedParams = '[]'
      this.activeIndex = null
      this.renameDraft = null
      this.lastDeletion = null
      this.loading = hasFloor
      this.loadFailed = false
      this.saveError = false
      this.savedOnce = false
      this.loadStatus = hasFloor ? '正在加载柱网图纸…' : '当前合同未关联楼层'

      if (!hasFloor) return

      try {
        // Wait for an earlier write before fetching the floor again.
        if (this.pendingSave) await this.pendingSave.catch(() => {})
        if (request !== this.loadRequest) return

        const { selections, image, imageError, missingImage } = await loadGrid(this.$api, floorId)
        if (request !== this.loadRequest) return

        this.selections = selections
        this.savedParams = this.params
        this.image = image
        this.missingImage = missingImage
        this.loadFailed = imageError
        if (imageError) this.loadStatus = '柱网图纸加载失败'
      } catch {
        if (request !== this.loadRequest) return

        this.loadFailed = true
        this.loadStatus = '柱网数据加载失败'
      } finally {
        if (request === this.loadRequest) {
          this.loading = false
          this.$nextTick(this.drawCanvas)
        }
      }
    },
    drawCanvas() {
      const canvas = this.$refs.canvas
      if (!canvas || !this.hasCanvas) return

      drawGridCanvas(canvas, this.image, this.selections, {
        rotation: this.rotation,
        draft: this.draft,
        activeIndex: this.activeIndex,
        showLabels: true,
        fallbackName: this.contract.ENTERPRISE_FULLNAME
      })
    },
    rotateGrid(degrees) {
      if (!this.canRotate) return

      this.rotation = (this.rotation + degrees + 360) % 360
      this.$nextTick(this.drawCanvas)
    },
    regionName(selection) {
      return getGridRegionName(selection, this.contract.ENTERPRISE_FULLNAME)
    },
    regionDetails(selection) {
      const type = this.shapeLabels[selection.type] || selection.type
      if (!selection.createdAt) return type

      const date = new Date(selection.createdAt)
      if (Number.isNaN(date.getTime())) return type

      return `${type} · ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    },
    setMode(mode) {
      if (this.canEdit && !this.hasDraft) this.currentMode = mode
    },
    handleEscape(event) {
      if (!this.hasDraft) return
      event.stopPropagation()
      this.cancelDrawing()
    },
    handlePointerDown(event) {
      if (!this.canEdit || this.currentMode === 'polygon' || this.drag || event.button !== 0 || !event.isPrimary) return

      const canvas = this.$refs.canvas
      const start = getGridPoint(canvas, event, this.rotation)
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(event.pointerId)
      this.drag = { pointerId: event.pointerId, start, end: start }
      window.addEventListener('pointermove', this.handleDragMove, true)
      window.addEventListener('pointerup', this.handlePointerUp, true)
      window.addEventListener('pointercancel', this.cancelPointer, true)
      window.addEventListener('blur', this.cancelDrawing)
      this.activeIndex = null
      this.drawCanvas()
    },
    handleDragMove(event) {
      if (!this.drag || this.drag.pointerId !== event.pointerId) return

      this.drag.end = getGridPoint(this.$refs.canvas, event, this.rotation)
      this.drawCanvas()
    },
    movePolygonCursor(event) {
      if (!this.canEdit || !event.isPrimary || this.currentMode !== 'polygon' || !this.polygonPoints.length) return

      const canvas = this.$refs.canvas
      const point = getGridPoint(canvas, event, this.rotation)
      this.polygonCursor = this.getPolygonStartNear(point, this.getPointScale(canvas)) || point
      this.drawCanvas()
    },
    handlePointerUp(event) {
      if (!this.drag || this.drag.pointerId !== event.pointerId) return

      const canvas = this.$refs.canvas
      const end = getGridPoint(canvas, event, this.rotation)
      const shape = this.getDragShape(end)
      const scale = this.getPointScale(canvas)
      const dx = Math.abs(end.x - this.drag.start.x) * scale.x
      const dy = Math.abs(end.y - this.drag.start.y) * scale.y
      const isLargeEnough = shape.type === 'rectangle' ? dx >= MIN_DRAG_PX && dy >= MIN_DRAG_PX : Math.hypot(dx, dy) >= MIN_DRAG_PX

      this.endDrag()
      if (isLargeEnough) this.addSelection(shape)
      this.drawCanvas()
    },
    getPointScale(canvas) {
      const { width, height } = canvas.getBoundingClientRect()
      if (this.rotation % 180 === 0) return { x: width / GRID_WIDTH, y: height / GRID_HEIGHT }

      return { x: height / GRID_WIDTH, y: width / GRID_HEIGHT }
    },
    getDragShape(end) {
      const start = this.drag.start
      const width = Math.abs(end.x - start.x)
      const height = Math.abs(end.y - start.y)

      if (this.currentMode === 'circle') {
        // Store both radii in the original coordinate system so the shape is round on the image.
        const sourceSize = getGridCanvasSize(this.image)
        const radiusRatio = (sourceSize.width / sourceSize.height) * (GRID_HEIGHT / GRID_WIDTH)
        const radius = Math.hypot(width, height / radiusRatio)
        return { type: 'circle', centerX: start.x, centerY: start.y, radius, radiusY: radius * radiusRatio, diameter: radius * 2 }
      }

      return {
        type: 'rectangle',
        startX: Math.min(start.x, end.x),
        startY: Math.min(start.y, end.y),
        endX: Math.max(start.x, end.x),
        endY: Math.max(start.y, end.y),
        width,
        height
      }
    },
    endDrag() {
      if (!this.drag) return

      const { pointerId } = this.drag
      const canvas = this.$refs.canvas
      this.drag = null
      window.removeEventListener('pointermove', this.handleDragMove, true)
      window.removeEventListener('pointerup', this.handlePointerUp, true)
      window.removeEventListener('pointercancel', this.cancelPointer, true)
      window.removeEventListener('blur', this.cancelDrawing)
      if (canvas && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
    },
    cancelPointer(event) {
      if (this.drag && this.drag.pointerId === event.pointerId) this.cancelDrawing()
    },
    leaveCanvas() {
      if (!this.polygonCursor) return
      this.polygonCursor = null
      this.drawCanvas()
    },
    addPolygonPoint(event) {
      if (!this.canEdit || this.currentMode !== 'polygon' || event.detail > 1) return

      const canvas = this.$refs.canvas
      const point = getGridPoint(canvas, event, this.rotation)
      const scale = this.getPointScale(canvas)
      if (this.getPolygonStartNear(point, scale)) {
        this.completePolygon()
        return
      }

      const duplicatesVertex = this.polygonPoints.some((vertex) => Math.hypot((point.x - vertex.x) * scale.x, (point.y - vertex.y) * scale.y) < 2)
      if (duplicatesVertex) return

      canvas.focus({ preventScroll: true })
      this.activeIndex = null
      this.polygonPoints.push(point)
      this.polygonCursor = null
      this.drawCanvas()
    },
    getPolygonStartNear(point, scale) {
      if (this.polygonPoints.length < 3) return null

      const start = this.polygonPoints[0]
      const distance = Math.hypot((point.x - start.x) * scale.x, (point.y - start.y) * scale.y)
      return distance <= POLYGON_CLOSE_RADIUS_PX ? start : null
    },
    undoLastPoint() {
      this.polygonPoints.pop()
      this.polygonCursor = null
      this.drawCanvas()
    },
    completePolygon() {
      if (!this.canEdit || this.currentMode !== 'polygon' || this.polygonPoints.length < 3) return

      const points = this.polygonPoints.slice()
      const xs = points.map((point) => point.x)
      const ys = points.map((point) => point.y)
      const minX = Math.min(...xs)
      const minY = Math.min(...ys)
      const maxX = Math.max(...xs)
      const maxY = Math.max(...ys)
      this.addSelection({ type: 'polygon', points, bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY } })
      this.cancelDrawing()
    },
    cancelDrawing() {
      this.endDrag()
      this.polygonPoints = []
      this.polygonCursor = null
      this.drawCanvas()
    },
    addSelection(shape) {
      const createdAt = Date.now()
      const enterpriseName = this.contract.ENTERPRISE_FULLNAME
      this.selections.push({
        ...shape,
        id: createdAt.toString(36) + Math.random().toString(36).slice(2),
        contractId: this.contract.ID,
        name: enterpriseName,
        ENTERPRISE_FULLNAME: enterpriseName,
        color: this.regionColors[shape.type],
        createdAt
      })
      this.activeIndex = this.selections.length - 1
      this.saveError = false
    },
    toggleRegion(index) {
      this.activeIndex = this.activeIndex === index ? null : index
      this.drawCanvas()
    },
    beginRename(selection, index, event) {
      if (!this.canEdit || this.hasDraft) return

      this.renameDraft = { selection, name: this.regionName(selection), button: event.currentTarget }
      this.activeIndex = index
      this.drawCanvas()
      this.$nextTick(() => {
        const input = this.$refs.renameInput?.[0]
        if (!input) return

        input.focus()
        input.select()
      })
    },
    applyRename() {
      if (!this.renameDraft) return

      const { selection, name } = this.renameDraft
      const trimmedName = name.trim()
      if (!trimmedName) return

      if (trimmedName !== this.regionName(selection)) {
        this.$set(selection, 'name', trimmedName)
        this.saveError = false
        this.drawCanvas()
      }
      this.cancelRename()
    },
    cancelRename() {
      if (!this.renameDraft) return

      const { button } = this.renameDraft
      this.renameDraft = null
      this.$nextTick(() => {
        if (!this.renameDraft && button?.isConnected) button.focus()
      })
    },
    removeSelection(index) {
      if (!this.canEdit || this.hasDraft) return

      const [selection] = this.selections.splice(index, 1)
      this.lastDeletion = { selection, index }
      this.activeIndex = null
      this.saveError = false
      this.drawCanvas()
    },
    undoDeletion() {
      if (!this.canEdit || this.hasDraft || !this.lastDeletion) return

      const { selection, index } = this.lastDeletion
      this.selections.splice(index, 0, selection)
      this.lastDeletion = null
      this.activeIndex = index
      this.saveError = false
      this.drawCanvas()
    },
    async saveRegionData() {
      if (!this.canEdit || !this.hasChanges || this.hasDraft) return

      const request = this.loadRequest
      const floorId = this.floorId
      const params = this.params
      this.saving = true
      this.saveError = false
      try {
        this.pendingSave = this.$api['baseData.saveFloorData']({ id: floorId, params })
        await this.pendingSave
        if (request !== this.loadRequest) return

        this.savedParams = params
        this.savedOnce = true
        this.lastDeletion = null
      } catch {
        if (request === this.loadRequest) this.saveError = true
      } finally {
        this.pendingSave = null
        this.saving = false
      }
    },
    saveCanvas() {
      const canvas = this.$refs.canvas
      if (!this.canEdit || this.hasDraft || !canvas) return

      try {
        drawGridCanvas(canvas, this.image, this.selections, { rotation: this.rotation, showLabels: true, fallbackName: this.contract.ENTERPRISE_FULLNAME })
        const link = document.createElement('a')
        link.download = `柱网-${this.floorId}-${Date.now()}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
      } catch {
        this.$message.error('图片导出失败，请重试')
      } finally {
        this.drawCanvas()
      }
    }
  }
}
</script>

<style scoped>
.grid-editor {
  --grid-border: #dce4ec;
  --grid-text: #25364a;
  --grid-muted: #536479;
  --grid-accent: #1d5cad;
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px;
  color: var(--grid-text);
  background: #f5f7fa;
}

.grid-editor__toolbar,
.grid-editor__instructions,
.grid-editor__region-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.grid-editor__toolbar {
  padding: 12px;
  margin-bottom: 12px;
  border: 1px solid var(--grid-border);
  border-radius: 8px;
  background: #fff;
}

.grid-editor__toolbar-start,
.grid-editor__tools,
.grid-editor__actions,
.grid-editor__draft-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.grid-editor__toolbar-start {
  column-gap: 16px;
}

.grid-editor__tools .el-button + .el-button,
.grid-editor__actions .el-button + .el-button,
.grid-editor__draft-actions .el-button + .el-button {
  margin-inline-start: 0;
}

.grid-editor__tool {
  padding: 6px 12px;
  border: 1px solid var(--grid-border);
  border-radius: 6px;
  background: #fff;
  color: var(--grid-text);
  font: inherit;
  cursor: pointer;
}

.grid-editor__tool[aria-pressed='true'] {
  border-color: #a8c7ed;
  background: #edf5ff;
  color: var(--grid-accent);
}

.grid-editor__tool:disabled {
  color: #758296;
  cursor: not-allowed;
}

.grid-editor__status,
.grid-editor__instructions,
.grid-editor__empty {
  color: var(--grid-muted);
  font-size: 13px;
}

.grid-editor__status--error {
  color: #b02d30;
}

.grid-editor__body {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
}

.grid-editor__drawing {
  flex: 3 1 460px;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--grid-border);
  border-radius: 8px;
  background: #fff;
}

.grid-editor__instructions {
  box-sizing: border-box;
  min-height: 46px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--grid-border);
}

.grid-editor__draft-actions .el-button {
  padding-block: 4px;
}

.grid-editor__notice {
  margin: 0 0 4px;
  color: var(--grid-text);
  font-weight: 600;
}

.grid-editor__stage {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  min-height: 240px;
  padding: 12px;
  background: #edf1f6;
}

.grid-editor__canvas {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: clamp(240px, 60vh, 760px);
  background: #fff;
  box-shadow: 0 0 0 1px var(--grid-border);
  user-select: none;
}

.grid-editor__canvas--editable {
  cursor: crosshair;
  touch-action: none;
}

.grid-editor__canvas--closing {
  cursor: pointer;
}

.grid-editor__close-hint {
  position: absolute;
  inset-block-start: 18px;
  inset-inline: 0;
  width: fit-content;
  margin-inline: auto;
  padding: 4px 10px;
  border: 1px solid #a8c7ed;
  border-radius: 6px;
  background: #fff;
  color: var(--grid-accent);
  font-size: 12px;
  pointer-events: none;
}

.grid-editor__tool:focus-visible,
.grid-editor__canvas:focus-visible,
.grid-editor__region-label:focus-visible,
.grid-editor__rename input:focus-visible {
  outline: 2px solid var(--grid-accent);
  outline-offset: 2px;
}

.grid-editor__placeholder {
  padding: 12px;
  text-align: center;
  color: var(--grid-muted);
}

.grid-editor__placeholder p {
  margin: 0 0 8px;
}

.grid-editor__regions {
  box-sizing: border-box;
  flex: 1 1 250px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--grid-border);
  border-radius: 8px;
  background: #fff;
}

.grid-editor__region-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.grid-editor__region-header h3 span {
  margin-inline-start: 4px;
  color: var(--grid-muted);
  font-weight: 400;
}

.grid-editor__region-list {
  display: grid;
  gap: 6px;
  max-height: clamp(180px, 50vh, 520px);
  margin: 10px 0 0;
  padding: 3px;
  overflow: auto;
  list-style: none;
}

.grid-editor__region {
  min-width: 0;
  border: 1px solid var(--grid-border);
  border-radius: 6px;
}

.grid-editor__region--active {
  border-color: #a8c7ed;
  background: #edf5ff;
}

.grid-editor__region-line,
.grid-editor__region-actions,
.grid-editor__rename {
  display: flex;
  align-items: center;
  gap: 8px;
}

.grid-editor__region-line {
  padding-inline-end: 8px;
}

.grid-editor__region-actions {
  flex: none;
}

.grid-editor__region-actions .el-button + .el-button {
  margin-inline-start: 0;
}

.grid-editor__rename {
  flex-wrap: wrap;
  padding: 0 8px 8px;
}

.grid-editor__rename input {
  box-sizing: border-box;
  flex: 1 1 120px;
  min-width: 0;
  min-height: 32px;
  padding: 6px 8px;
  border: 1px solid var(--grid-border);
  border-radius: 4px;
  background: #fff;
  color: var(--grid-text);
  font: inherit;
}

.grid-editor__region-label {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding: 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.grid-editor__region-label:disabled {
  cursor: default;
}

.grid-editor__region-label small {
  display: block;
  margin-top: 2px;
  color: var(--grid-muted);
}

.grid-editor__swatch {
  flex: 0 0 10px;
  height: 10px;
  border-radius: 50%;
}

.grid-editor__delete:not(.is-disabled) {
  color: #b02d30;
}

.grid-editor__empty {
  margin: 16px 0 4px;
}

::v-deep .list-main {
  overflow: auto !important;
}
</style>
