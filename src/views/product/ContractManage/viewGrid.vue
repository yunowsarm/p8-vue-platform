<template>
  <list-layout :header-visible="false">
    <template #center>
      <div class="grid-view" :aria-busy="status === 'loading'">
        <div v-if="statusText" class="grid-view__status" :class="{ 'grid-view__status--empty': !canvasSize }">
          <p role="status">{{ statusText }}</p>
          <el-button v-if="status === 'error' || status === 'image-error'" size="small" @click="loadFloorGrid">重新加载</el-button>
        </div>

        <div v-if="image" class="grid-view__rotation" role="group" aria-label="旋转图纸">
          <el-button size="small" @click="rotateGrid(-90)">左转 90°</el-button>
          <el-button size="small" @click="rotateGrid(90)">右转 90°</el-button>
        </div>

        <canvas v-if="canvasSize" ref="canvas" class="grid-view__canvas" :width="canvasSize.width" :height="canvasSize.height" role="img" :aria-label="canvasLabel"></canvas>
      </div>
    </template>
  </list-layout>
</template>

<script>
import { P8ListLayout as ListLayout } from 'p8-components-ui'
import { drawGridCanvas, getGridCanvasSize, loadGrid } from './shared/gridCanvas'

const STATUS_TEXT = {
  idle: '请选择楼层查看柱网',
  loading: '正在加载柱网…',
  missing: '该楼层暂无柱网图片',
  'image-error': '柱网图片加载失败',
  error: '柱网数据加载失败'
}

export default {
  name: 'ViewGrid',
  components: { ListLayout },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      requestId: 0,
      status: 'idle',
      image: null,
      selections: [],
      rotation: 0
    }
  },
  computed: {
    floorId() {
      return this.row?.[0]?.ID
    },
    statusText() {
      return STATUS_TEXT[this.status]
    },
    canvasSize() {
      if (!this.image && !this.selections.length) return null

      return getGridCanvasSize(this.image, this.rotation)
    },
    canvasLabel() {
      if (!this.image) return '已保存的柱网区域'

      return this.rotation ? `楼层柱网图，顺时针旋转 ${this.rotation}°` : '楼层柱网图'
    }
  },
  watch: {
    floorId: {
      immediate: true,
      handler: 'loadFloorGrid'
    }
  },
  beforeDestroy() {
    this.requestId += 1
  },
  methods: {
    async loadFloorGrid() {
      const requestId = ++this.requestId
      const floorId = this.floorId
      this.image = null
      this.selections = []
      this.rotation = 0

      if (floorId === undefined || floorId === null || floorId === '') {
        this.status = 'idle'
        return
      }

      this.status = 'loading'
      try {
        const { image, selections, missingImage } = await loadGrid(this.$api, floorId)
        if (requestId !== this.requestId) return

        this.status = image ? 'ready' : missingImage ? 'missing' : 'image-error'
        this.image = image
        this.selections = selections
        await this.renderGrid()
      } catch {
        if (requestId === this.requestId) {
          this.image = null
          this.selections = []
          this.status = 'error'
        }
      }
    },
    async rotateGrid(degrees) {
      if (!this.image) return

      this.rotation = (this.rotation + degrees + 360) % 360
      await this.renderGrid()
    },
    async renderGrid() {
      const { requestId, rotation } = this
      await this.$nextTick()
      if (requestId !== this.requestId || rotation !== this.rotation || !this.$refs.canvas) return

      drawGridCanvas(this.$refs.canvas, this.image, this.selections, { rotation, showLabels: true })
    }
  }
}
</script>

<style scoped>
.grid-view {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 12px;
  justify-items: center;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #f5f7fa;
}

.grid-view__canvas {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: min(72vh, 760px);
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 0 0 1px #dcdfe6;
}

.grid-view__rotation {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.grid-view__rotation .el-button + .el-button {
  margin-inline-start: 0;
}

.grid-view__status {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px 12px;
  color: #606266;
  font-size: 14px;
  text-align: center;
}

.grid-view__status--empty {
  flex-direction: column;
  min-height: 220px;
}

.grid-view__status p {
  margin: 0;
}

::v-deep .list-main {
  overflow: auto;
}
</style>
