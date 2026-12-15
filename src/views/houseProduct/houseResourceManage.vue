<template>
  <div class="house-resource-manage">
    <!-- 顶部统计 -->
    <!-- <div class="house-resource-manage__stats">
      <div v-for="(item, index) in statCards" :key="index" class="house-resource-manage__stat-card">
        <div class="house-resource-manage__stat-label">{{ item.label }}</div>
        <div class="house-resource-manage__stat-value">{{ item.value }}</div>
      </div>
    </div> -->

    <!-- 顶部信息 + 筛选 -->
    <div class="house-resource-manage__panel">
      <div class="house-resource-manage__header">
        <div class="house-resource-manage__heading">
          <div class="house-resource-manage__title">
            <span class="house-resource-manage__title-text">{{ parkName }}</span>
            <span class="house-resource-manage__title-tag">销控图</span>
          </div>
          <div class="house-resource-manage__subtitle">
            共
            <span class="house-resource-manage__subtitle-num">{{ buildingCount }}</span>
            栋楼 ·
            <span class="house-resource-manage__subtitle-num">{{ statusCounts[''] }}</span>
            间房源
          </div>
        </div>

        <!-- 楼栋类型切换（取 buildings.type） -->
        <el-radio-group v-model="activeBuildingType" size="small" class="house-resource-manage__type-switch">
          <el-radio-button v-for="tab in buildingTypeTabs" :key="tab.value" :label="tab.value">{{ tab.label }}</el-radio-button>
        </el-radio-group>
      </div>

      <div class="house-resource-manage__toolbar">
        <div class="house-resource-manage__filters">
          <el-select v-model="searchForm.parkId" placeholder="所属园区" clearable style="width: 220px">
            <el-option v-for="item in parkOptions" :key="item.id" :label="item.parkName" :value="item.id" />
          </el-select>
          <!-- <el-input v-model="searchForm.buildingNo" placeholder="楼栋编号" clearable style="width: 180px" /> -->
          <!-- <el-select v-model="searchForm.type" placeholder="房源类型" clearable style="width: 180px">
            <el-option label="写字楼" value="写字楼" />
            <el-option label="厂房" value="厂房" />
          </el-select> -->
          <el-button type="primary" icon="el-icon-search" @click="handleSearch">搜索</el-button>
          <!-- <el-button icon="el-icon-refresh-right" @click="handleReset">重置</el-button> -->
        </div>

        <!-- 状态筛选 -->
        <div class="house-resource-manage__legend">
          <div
            v-for="tab in statusTabs"
            :key="tab.value"
            class="house-resource-manage__legend-item"
            :class="{ 'is-active': activeStatus === tab.value }"
            :style="{ '--legend-color': tab.color, '--legend-bg': tab.bg, '--legend-border': tab.border }"
            @click="activeStatus = tab.value">
            <span class="house-resource-manage__legend-dot" />
            <span class="house-resource-manage__legend-label">{{ tab.label }}</span>
            <span class="house-resource-manage__legend-count">{{ statusCounts[tab.value] || 0 }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 楼栋销控图 -->
    <div v-loading="loading" class="house-resource-manage__buildings" :class="{ 'is-office': activeBuildingType === 'office' }">
      <div v-for="(column, columnIndex) in waterfallColumns" :key="columnIndex" class="house-resource-manage__column">
        <div v-for="building in column" :key="building.id" class="house-resource-manage__building" :data-building-id="building.id">
        <div class="house-resource-manage__building-header">
          <span class="house-resource-manage__building-icon"><i class="el-icon-office-building" /></span>
          <div class="house-resource-manage__building-info">
            <div class="house-resource-manage__building-name">{{ building.buildingNo }}号楼</div>
            <div class="house-resource-manage__building-meta">
              <span v-if="building.type && building.type !== '-'" class="house-resource-manage__building-meta-item">{{ building.type }}</span>
              <span class="house-resource-manage__building-meta-item">楼层 {{ building.floorCount }}</span>
              <span class="house-resource-manage__building-meta-item">面积 {{ building.totalArea }}㎡</span>
            </div>
          </div>
          <el-button class="house-resource-manage__building-link" type="text" @click="handleBuildingDetail(building)">
            详情
            <i class="el-icon-arrow-right" />
          </el-button>
        </div>
        <div class="house-resource-manage__building-body">
          <div v-for="region in building.regions" :key="region.id" class="house-resource-manage__region">
            <div class="house-resource-manage__region-title">{{ region.name }}</div>
            <div v-for="floor in region.floors" :key="floor.floorNo" class="house-resource-manage__floor">
              <div class="house-resource-manage__floor-label">{{ floor.floorNo }}</div>
              <div class="house-resource-manage__rooms" :class="{ 'is-single': floor.rooms.length <= 1 }">
                <div
                  v-for="room in floor.rooms"
                  :key="room.id"
                  class="house-resource-manage__room"
                  :class="[`is-${room.status}`]"
                  :title="`${room.roomNo}｜${room.area}㎡`"
                  @click="handleRoomClick(room)">
                  <span v-if="room.roomNo && room.roomNo !== '-'" class="house-resource-manage__room-no">{{ room.roomNo }}</span>
                  <span v-if="room.status === 'signed'" class="house-resource-manage__room-status">已签约</span>
                </div>
                <div v-if="!floor.rooms.length" class="house-resource-manage__room is-empty" :class="[`is-${floor.status || 'idle'}`]" @click="handleEmptyRoomClick(floor, building)">
                  <span v-if="floor.status === 'signed'" class="house-resource-manage__room-status">已签约</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
      <div v-if="!loading && !filteredBuildingList.length" class="house-resource-manage__empty">
        <el-empty description="暂无房源数据" :image-size="120" />
      </div>
    </div>

    <!-- 房间详情 -->
    <el-dialog title="房源详情" :visible.sync="roomDetailVisible" width="760px" :close-on-click-modal="false" append-to-body @close="handleDetailClose">
      <div v-if="currentRoom" class="house-resource-manage__detail">
        <div class="house-resource-manage__detail-form">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="房间号">{{ currentRoom.roomNo }}</el-descriptions-item>
            <el-descriptions-item label="所属楼栋">{{ getRoomBuildingNo(currentRoom) }}号楼</el-descriptions-item>
            <el-descriptions-item label="楼层">{{ currentRoom.floorNo }}层</el-descriptions-item>
            <el-descriptions-item label="建筑面积">{{ currentRoom.area }}㎡</el-descriptions-item>
            <el-descriptions-item label="层高(m)">{{ currentRoom.height || '-' }}</el-descriptions-item>
            <el-descriptions-item label="承重(t)">{{ currentRoom.weight || '-' }}</el-descriptions-item>
            <el-descriptions-item label="是否绑定货梯">{{ currentRoom.elevator || '-' }}</el-descriptions-item>
            <el-descriptions-item label="房源状态">
              <div class="house-resource-manage__status-value">
                <el-tag :type="getStatusType(currentRoom.status)" size="small">{{ getStatusLabel(currentRoom.status) }}</el-tag>
                <el-button type="text" size="mini" :loading="statusUpdating" @click="handleStatusChange">修改状态</el-button>
              </div>
            </el-descriptions-item>
            <el-descriptions-item label="租金标准">{{ currentRoom.priceStandard || '-' }}</el-descriptions-item>
            <el-descriptions-item label="入驻企业">
              <template v-if="companyInfos.length">
                <el-button
                  v-for="company in companyInfos"
                  :key="company.id"
                  type="text"
                  class="house-resource-manage__company-link"
                  @click="handleCompanyClick(company)">
                  {{ company.enterpriseFullname }}
                </el-button>
              </template>
              <span v-else>{{ currentRoom.tenant || '-' }}</span>
            </el-descriptions-item>

            <el-descriptions-item label="关联合同编号">
              {{
                currentRoom.contractInfo && currentRoom.contractInfo.length
                  ? currentRoom.contractInfo.map((item) => item.contractNo || item.contractCode || item.code || item.CODE || item.contractId).join('、')
                  : '-'
              }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="house-resource-manage__detail-attachment">
          <div class="house-resource-manage__detail-attachment-title">附件图片</div>
          <div v-loading="attachmentLoading" class="house-resource-manage__detail-image">
            <canvas v-if="attachmentImageLoaded" ref="attachmentCanvas" width="800" height="600" @click="openAttachmentPreview" />
            <el-empty v-else-if="!attachmentLoading" description="暂无附件图片" :image-size="80" />
          </div>
        </div>
      </div>
      <div slot="footer">
        <el-button @click="roomDetailVisible = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 企业联系人 -->
    <el-dialog title="企业联系人" :visible.sync="companyDialogVisible" width="440px" append-to-body>
      <div v-if="currentCompany" class="house-resource-manage__company">
        <div class="house-resource-manage__company-name">{{ currentCompany.enterpriseFullname }}</div>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="联系人">{{ currentCompany.conPerson || '-' }}</el-descriptions-item>
          <el-descriptions-item label="联系方式">{{ currentCompany.conPhone || '-' }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <div slot="footer">
        <el-button type="primary" @click="companyDialogVisible = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 楼栋详情 -->
    <el-dialog title="楼栋详情" :visible.sync="buildingDetailVisible" width="760px" :close-on-click-modal="false" append-to-body @close="handleBuildingDetailClose">
      <div v-if="currentBuilding" class="house-resource-manage__detail">
        <div class="house-resource-manage__detail-form">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="楼栋编号">{{ currentBuilding.buildingNo }}号楼</el-descriptions-item>
            <el-descriptions-item label="楼栋类型">{{ currentBuilding.type || '-' }}</el-descriptions-item>
            <el-descriptions-item label="楼层数">{{ currentBuilding.floorCount || '-' }}</el-descriptions-item>
            <el-descriptions-item label="总建筑面积">{{ currentBuilding.totalArea }}㎡</el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="house-resource-manage__detail-attachment">
          <div class="house-resource-manage__detail-attachment-title">楼栋附件图片</div>
          <div v-loading="attachmentLoading" class="house-resource-manage__detail-image">
            <canvas v-if="attachmentImageLoaded" ref="buildingAttachmentCanvas" width="800" height="600" @click="openAttachmentPreview" />
            <el-empty v-else-if="!attachmentLoading" description="暂无附件图片" :image-size="80" />
          </div>
        </div>
      </div>
      <div slot="footer">
        <el-button @click="buildingDetailVisible = false">关 闭</el-button>
      </div>
    </el-dialog>

    <el-dialog title="附件图片" :visible.sync="attachmentPreviewVisible" width="90%" append-to-body>
      <div class="house-resource-manage__attachment-preview">
        <canvas v-if="attachmentImageLoaded" ref="attachmentPreviewCanvas" width="800" height="600" />
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'HouseResourceManage',
  data() {
    return {
      loading: false,
      searchForm: {
        parkId: '',
        buildingNo: '',
        type: ''
      },
      activeStatus: '',
      statCards: [
        { label: '已租面积(㎡)', value: '0.00' },
        { label: '已售面积(㎡)', value: '0.00' },
        { label: '房源总数(间)', value: '0' },
        { label: '可租房源数(间)', value: '0' },
        { label: '可售房源数(间)', value: '0' }
      ],
      statusTabs: [
        { label: '全部', value: '', color: '#8a94a6', bg: '#f4f6f9', border: '#dfe3ea' },
        // { label: '预定', value: 'reserved', color: '#b7791f', bg: '#fdf7ec', border: '#f6e3c2' },
        { label: '待招商', value: 'idle', color: '#3d7222', bg: '#dff0cc', border: '#b8d98c' },
        { label: '签约', value: 'signed', color: '#205ba3', bg: '#d9eaff', border: '#a8ccf7' }
      ],
      buildingTypeTabs: [
        { label: '厂房', value: 'factory' },
        { label: '办公楼', value: 'office' }
      ],
      activeBuildingType: 'factory',
      parkOptions: [],
      buildingList: [],
      waterfallColumns: [],
      columnWidth: 0,
      windowWidth: 0,
      roomDetailVisible: false,
      currentRoom: null,
      buildingDetailVisible: false,
      currentBuilding: null,
      attachmentLoading: false,
      attachmentImageUrl: '',
      attachmentImageLoaded: false,
      attachmentSelections: [],
      attachmentImage: null,
      attachmentPreviewVisible: false,
      statusUpdating: false,
      contractLoading: false,
      companyInfos: [],
      companyDialogVisible: false,
      currentCompany: null
    }

  },
  computed: {
    parkName() {
      const park = this.parkOptions.find((item) => String(item.id) === String(this.searchForm.parkId))
      return park ? park.parkName : '园区'
    },
    // 按楼栋类型（buildings.type）拆分销控图
    typeFilteredBuildings() {
      return this.buildingList
        .filter((building) => this.matchBuildingType(building))
        .slice()
        .sort((a, b) => this.compareBuildingNo(a.buildingNo, b.buildingNo))
    },
    buildingCount() {
      return this.typeFilteredBuildings.length
    },
    // 房源块列表：有房间取房间，无房间（整层）取楼层本身，供统计统一使用
    resourceBlocks() {
      const blocks = []
      const buildings = this.typeFilteredBuildings || []
      buildings.forEach((building) => {
        const regions = building.regions || []
        regions.forEach((region) => {
          const floors = region.floors || []
          floors.forEach((floor) => {
            const rooms = floor.rooms || []
            if (rooms.length) rooms.forEach((room) => blocks.push(room))
            else blocks.push(floor)
          })
        })
      })
      return blocks
    },
    statusCounts() {
      const counts = { '': 0, reserved: 0, idle: 0, signed: 0 }
      this.resourceBlocks.forEach((block) => {
        counts[''] += 1
        const status = block.status || 'idle'
        if (counts[status] !== undefined) counts[status] += 1
      })
      return counts
    },
    filteredBuildingList() {
      if (!this.activeStatus) return this.typeFilteredBuildings
      return this.typeFilteredBuildings
        .map((building) => {
          const regions = building.regions
            .map((region) => ({
              ...region,
              floors: region.floors
                .map((floor) => {
                  const rooms = floor.rooms || []
                  // 厂房整层房源块（无房间）：按楼层自身状态筛选
                  if (!rooms.length) {
                    return (floor.status || 'idle') === this.activeStatus ? floor : null
                  }
                  // 普通楼层：按房间状态筛选
                  const filteredRooms = rooms.filter((room) => room.status === this.activeStatus)
                  return filteredRooms.length ? { ...floor, rooms: filteredRooms } : null
                })
                .filter(Boolean)
            }))
            .filter((region) => region.floors.length)
          return { ...building, regions }
        })
        .filter((building) => building.regions.length)
    },
    // 瀑布流列数：厂房4列、办公楼一栋楼占满一行（1列），窄屏退化为1列
    waterfallColumnCount() {
      if (this.windowWidth > 0 && this.windowWidth <= 1100) return 1
      return this.activeBuildingType === 'factory' ? 4 : 1
    }
  },
  watch: {
    filteredBuildingList() {
      this.$nextTick(() => this.layoutWaterfall())
    },
    waterfallColumnCount() {
      this.$nextTick(() => this.layoutWaterfall())
    }
  },
  created() {
    this.getParkOptions()
  },
  mounted() {
    this.windowWidth = window.innerWidth
    window.addEventListener('resize', this.handleWindowResize)
    this.$nextTick(() => this.layoutWaterfall())
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleWindowResize)
  },
  methods: {
    handleWindowResize() {
      this.windowWidth = window.innerWidth
    },
    // JS 瀑布流：按楼栋顺序依次放入当前高度最小的列，保持从左到右的阅读顺序
    layoutWaterfall() {
      const count = this.waterfallColumnCount
      const buildings = this.filteredBuildingList || []
      const columns = Array.from({ length: count }, () => [])

      // 先按列数把楼栋渲染出来，才能测量真实高度
      buildings.forEach((building, index) => columns[index % count].push(building))
      this.waterfallColumns = columns

      this.$nextTick(() => {
        const cards = this.$el ? this.$el.querySelectorAll('.house-resource-manage__building') : []
        const heightMap = {}
        cards.forEach((card) => {
          const id = card.getAttribute('data-building-id')
          if (id !== null) heightMap[id] = card.offsetHeight
        })

        const result = Array.from({ length: count }, () => [])
        const resultHeights = new Array(count).fill(0)
        buildings.forEach((building) => {
          let target = 0
          for (let i = 1; i < count; i += 1) {
            if (resultHeights[i] < resultHeights[target]) target = i
          }
          result[target].push(building)
          resultHeights[target] += (heightMap[building.id] || 0) + 16
        })
        this.waterfallColumns = result
      })
    },
    getStatusType(status) {
      const map = {
        reserved: 'warning',
        idle: 'success',
        signed: 'primary'
      }
      return map[status] || 'info'
    },
    getStatusLabel(status) {
      const map = {
        // reserved: '预定',
        idle: '待招商',
        signed: '签约'
      }
      return map[status] || status || '-'
    },
    formatNumber(val, digits = 2) {
      const num = Number(val)
      if (Number.isNaN(num)) return digits > 0 ? '0.00' : '0'
      return num.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    },
    // 楼栋类型取自接口返回的 buildings.type，兼容“多层厂房”“综合办公楼”等写法
    matchBuildingType(building, typeValue = this.activeBuildingType) {
      const type = String((building && building.type) || '')
      const keyword = typeValue === 'office' ? '办公' : '厂房'
      return type.indexOf(keyword) > -1
    },
    // 当前类型下没有楼栋时，自动切到有数据的类型
    syncBuildingTypeTab() {
      if (this.buildingList.some((building) => this.matchBuildingType(building))) return
      const fallback = this.buildingTypeTabs.find((tab) => this.buildingList.some((building) => this.matchBuildingType(building, tab.value)))
      if (fallback) this.activeBuildingType = fallback.value
    },
    getParkOptions() {
      this.$api['yqRequestApi.parkTableApi']()
        .then((response) => {
          this.parkOptions = this.toList(response).map((item) => ({
            id: item.id || item.ID,
            parkName: item.parkName || item.name || item.PARKNAME || item.NAME || '-'
          }))
          if (this.parkOptions.length) {
            const queryParkId = this.$route && this.$route.query && this.$route.query.id
            const selectedPark = this.parkOptions.find((item) => String(item.id) === String(queryParkId)) || this.parkOptions[0]
            this.searchForm.parkId = selectedPark.id
            this.getBuildingList()
          }
        })
        .catch(() => {
          this.parkOptions = []
        })
    },
    getBuildingList() {
      if (!this.searchForm.parkId) return
      this.loading = true
      // 调试：查看楼栋列表接口返回结果
      this.$api['yqRequestApi.getBuildingListApi']({ pageNo: 1, pageSize: 200, type: '办公楼' })
        .then((response) => {
          console.log('getBuildingListApi 返回结果', response)
        })
        .catch((error) => {
          console.error('getBuildingListApi 调用失败', error)
        })

      this.$api['yqRequestApi.parkTableApi']({ id: this.searchForm.parkId })
        .then((response) => {
          const records = this.toList(response)
          const park = records.find((item) => String(item.id || item.ID) === String(this.searchForm.parkId)) || records[0] || {}
          const buildings = park.buildings || park.BUILDINGS || []
          this.buildingList = this.normalizeBuildingResources(buildings)
          this.syncBuildingTypeTab()
          this.calculateStats(this.buildingList)
        })
        .catch((error) => {
          this.buildingList = []
          this.calculateStats([])
          console.error('房源数据加载失败', error)
          this.$message.error(error && error.message ? `房源数据加载失败：${error.message}` : '房源数据加载失败')
        })
        .finally(() => {
          this.loading = false
        })
    },
    toList(response) {
      const data = response && response.data ? response.data : response
      if (Array.isArray(data)) return data
      return (data && (data.records || data.list || data.rows || data.data)) || []
    },
    normalizeBuilding(item) {
      return {
        id: item.id || item.ID || item.buildingId || item.BUILDINGID,
        buildingNo: item.buildingNo || item.buildingName || item.code || item.name || item.BUILDINGNO || item.BUILDINGNAME || '-',
        type: item.type || item.buildingType || item.houseType || item.TYPE || item.BUILDINGTYPE || '',
        floorCount: item.floorCount || item.floorNum || item.floor || item.FLOORCOUNT || '-',
        totalArea: item.totalArea || item.area || item.TOTALAREA || 0
      }
    },
    normalizeRegion(item) {
      return {
        id: item.id || item.ID || item.regionId || item.REGIONID,
        name: item.name || item.regionName || item.regionCode || item.REGIONNAME || item.REGIONCODE || '-',
        buildingId: item.buildingId || item.BUILDINGID
      }
    },
    normalizeFloor(item) {
      const params = this.parseFloorParams(item.params || item.PARAMS)
      const contractInfo = this.getContractInfo(item.contractId || item.CONTRACTID)

      return {
        id: item.id || item.ID || item.floorId || item.FLOORID,
        floorNo: item.floorNo || item.code || item.location || item.floorName || item.FLOORNO || item.FLOORNAME || '-',
        status: this.resolveStatusByContract(item.status !== undefined && item.status !== null ? item.status : item.STATUS, contractInfo),
        height: item.height || item.HEIGHT || '',
        weight: item.weight || item.WEIGHT || '',
        elevator: item.elevator || item.ELEVATOR || '',
        area: item.area || item.totalArea || item.AREA || item.TOTALAREA || 0,
        params,
        tenant: this.getEnterpriseNames(params),
        contractInfo
      }
    },
    // 提取房间号：优先标准字段；办公楼数据用 names（可为字符串或数组）
    getRoomNo(item) {
      const source = item || {}
      const direct = source.roomNo || source.roomName || source.ROOMNO || source.ROOMNAME
      if (direct !== undefined && direct !== null && direct !== '') return direct
      const names = source.names || source.NAMES || source.name || source.NAME
      if (Array.isArray(names)) return names.filter(Boolean).join('、')
      return names || '-'
    },
    normalizeRoom(item) {
      const params = this.parseFloorParams(item.params || item.PARAMS)
      const ownContractInfo = this.getContractInfo(item.contractId || item.CONTRACTID)
      const contractInfo = ownContractInfo.length ? ownContractInfo : item.floorContractInfo || []
      return {
        id: item.id || item.ID || item.roomId || item.ROOMID || item.roomid,
        roomId: item.roomId || item.ROOMID || item.roomid || item.id || item.ID,
        roomid: item.roomid || item.roomId || item.ROOMID || item.id || item.ID,
        roomNo: this.getRoomNo(item),
        floorNo: item.floorNo || item.floorName || item.FLOORNO || item.FLOORNAME || '-',
        floorId: item.floorId || item.FLOORID,
        buildingId: item.buildingId || item.BUILDINGID,
        buildingNo: item.buildingNo || item.BUILDINGNO || '',
        regionId: item.regionId || item.REGIONID,
        regionName: item.regionName || item.REGIONNAME,
        area: item.area || item.buildingArea || item.AREA || 0,
        height: item.height || item.HEIGHT || '',
        weight: item.weight || item.WEIGHT || '',
        elevator: item.elevator || item.ELEVATOR || '',
        contractId: item.contractId || item.CONTRACTID || '',
        contractInfo,
        status: this.resolveStatusByContract(
          item.status !== undefined && item.status !== null ? item.status : item.roomStatus !== undefined && item.roomStatus !== null ? item.roomStatus : item.STATUS,
          contractInfo
        ),
        priceStandard: item.priceStandard || item.PRICESTANDARD || '',
        tenant: this.getEnterpriseNames(params) || item.floorTenant || item.tenant || item.enterpriseName || item.TENANT || ''
      }
    },
    parseFloorParams(params) {
      if (!params) return []
      if (Array.isArray(params)) return params
      try {
        const parsed = JSON.parse(params)
        return Array.isArray(parsed) ? parsed : []
      } catch (error) {
        return []
      }
    },
    getContractInfo(contractId) {
      if (Array.isArray(contractId)) return contractId.filter(Boolean).map((item) => (typeof item === 'object' ? item : { contractId: item }))
      if (!contractId) return []
      return [{ contractId }]
    },
    getUniqueContractInfo(params) {
      const contracts = new Map()
      params
        .filter((param) => param && (param.contractId || param.CONTRACTID))
        .forEach((param) => {
          const contractId = param.contractId || param.CONTRACTID
          const companyName = param.name || param.ENTERPRISE_FULLNAME || ''
          const key = `${companyName}::${contractId}`
          if (!contracts.has(key)) {
            contracts.set(key, { ...param, contractId })
          }
        })
      return Array.from(contracts.values())
    },
    // 入驻企业取自 PARAMS 中的 ENTERPRISE_FULLNAME，去重后拼接
    getEnterpriseNames(params) {
      const names = (Array.isArray(params) ? params : [])
        .map((param) => param && (param.ENTERPRISE_FULLNAME || param.ENTERPRISEFULLNAME || ''))
        .map((name) => String(name).trim())
        .filter(Boolean)
      return Array.from(new Set(names)).join('、')
    },
    normalizeResourceStatus(status) {
      if (String(status) === '1') return 'signed'
      if (String(status) === '0' || status === undefined || status === null || status === '') return 'idle'
      return status
    },
    // 房源块状态优先按合同签订判断：存在合同即为“已签约”，无合同再按接口 status 判断
    resolveStatusByContract(status, contractInfo) {
      if (Array.isArray(contractInfo) && contractInfo.some((item) => item && (item.contractId || item.CONTRACTID || item.id || item.ID))) {
        return 'signed'
      }
      return this.normalizeResourceStatus(status)
    },

    normalizeBuildingResources(buildings) {
      return (Array.isArray(buildings) ? buildings : []).map((item) => {
        const building = this.normalizeBuilding(item)
        const regions = item.regions || item.regionList || item.REGIONS || item.REGIONLIST || []
        building.regions = regions.map((regionItem) => {
          const region = this.normalizeRegion({ ...regionItem, buildingId: building.id })
          const floors = regionItem.floors || regionItem.floorList || regionItem.FLOORS || regionItem.FLOORLIST || []
          region.floors = floors.map((floorItem) => {
            const floor = this.normalizeFloor(floorItem)
            const rooms = floorItem.rooms || floorItem.roomList || floorItem.ROOMS || floorItem.ROOMLIST || []
            floor.rooms = rooms.map((rawRoom) => {
              // 办公楼的 rooms 元素可能是纯房间号字符串，统一成对象再归一化
              const roomItem = typeof rawRoom === 'string' || typeof rawRoom === 'number' ? { roomNo: String(rawRoom) } : rawRoom || {}
              return this.normalizeRoom({
                ...roomItem,
                status: roomItem.status === undefined || roomItem.status === null ? floor.status : roomItem.status,
                buildingId: building.id,
                buildingNo: building.buildingNo,
                regionId: region.id,
                regionName: region.name,
                floorId: floor.id,
                floorNo: floor.floorNo,
                height: floor.height,
                weight: floor.weight,
                elevator: floor.elevator,
                floorTenant: floor.tenant,
                floorContractInfo: floor.contractInfo
              })
            })
            return floor
          })
          return region
        })
        building.regions = regions.length ? building.regions : []
        return building
      })
    },
    buildResourceTree(buildings, regions, rooms) {
      return buildings
        .filter((building) => !this.searchForm.buildingNo || String(building.buildingNo) === String(this.searchForm.buildingNo).trim())
        .filter((building) => !this.searchForm.type || building.type === this.searchForm.type)
        .map((building) => {
          const buildingRooms = rooms.filter((room) => String(room.buildingId) === String(building.id))
          const buildingRegions = regions.filter((region) => String(region.buildingId) === String(building.id))
          const regionMap = new Map()
          buildingRegions.forEach((region) => regionMap.set(String(region.id), { ...region, floors: [] }))
          buildingRooms.forEach((room) => {
            const regionKey = room.regionId ? String(room.regionId) : `name:${room.regionName || '未分区'}`
            if (!regionMap.has(regionKey)) regionMap.set(regionKey, { id: regionKey, name: room.regionName || '未分区', floors: [] })
            const region = regionMap.get(regionKey)
            let floor = region.floors.find((item) => String(item.floorNo) === String(room.floorNo))
            if (!floor) {
              floor = { floorNo: room.floorNo, rooms: [] }
              region.floors.push(floor)
            }
            floor.rooms.push({ ...room, buildingNo: building.buildingNo, floorNo: room.floorNo })
          })
          const resourceRegions = Array.from(regionMap.values()).filter((region) => region.floors.length)
          const allRooms = resourceRegions.reduce((list, region) => list.concat(region.floors.reduce((roomsInRegion, floor) => roomsInRegion.concat(floor.rooms), [])), [])
          return {
            ...building,
            regions: resourceRegions,
            floorCount: resourceRegions.reduce((count, region) => count + region.floors.length, 0),
            totalArea: this.formatNumber(
              allRooms.reduce((sum, room) => sum + Number(room.area || 0), 0),
              2
            )
          }
        })
    },
    calculateStats(buildings) {
      let totalRooms = 0
      let rentedArea = 0
      let soldArea = 0
      let idleCount = 0
      let saleCount = 0
      buildings.forEach((building) => {
        building.regions.forEach((region) =>
          region.floors.forEach((floor) => {
            const rooms = floor.rooms || []
            const blocks = rooms.length ? rooms : [floor]
            blocks.forEach((block) => {
              totalRooms += 1
              const area = Number(block.area) || 0
              if (block.status === 'signed') rentedArea += area
              else if (block.status === 'reserved') soldArea += area
              else if (block.status === 'idle') {
                idleCount += 1
                saleCount += 1
              }
            })
          })
        )
      })
      this.statCards = [
        { label: '已租面积(㎡)', value: this.formatNumber(rentedArea, 2) },
        { label: '已售面积(㎡)', value: this.formatNumber(soldArea, 2) },
        { label: '房源总数(间)', value: `${totalRooms}` },
        { label: '可租房源数(间)', value: `${idleCount}` },
        { label: '可售房源数(间)', value: `${saleCount}` }
      ]
    },
    handleSearch() {
      this.getBuildingList()
    },
    handleReset() {
      this.searchForm = {
        parkId: '',
        buildingNo: '',
        type: ''
      }
      this.activeStatus = ''
      this.getBuildingList()
    },
    goBack() {
      this.$router.push('/houseProduct/parkManage')
    },
    handleRoomClick(room) {
      console.log('房源方块信息', room)
      this.currentRoom = room
      this.roomDetailVisible = true
      console.log('当前楼栋类型', this.activeBuildingType)
      const Id = room.id || room.roomId || room.roomid
      if (this.activeBuildingType === 'office' && Id) {
        this.$api['yqRequestApi.getRoomListApi']({ pageNo: 1, pageSize: 200, Id, name: room.roomNo })
          .then((response) => {
            console.log('getRoomListApi 返回结果', response)
          })
          .catch((error) => {
            console.error('getRoomListApi 调用失败', error)
          })
      }
      this.loadFloorListForFactory(Id)
      this.loadContractDetails(room.contractInfo)
      // 办公楼附件使用 fangjianguanli 表单，dataId 用点击房源块自身的 id
      if (this.activeBuildingType === 'office') {
        this.loadAttachmentImage(room.id, { desformCode: 'fangjianguanli' })
        return
      }
      this.loadAttachmentImage(room.id)
    },
    loadFloorListForFactory(Id) {
      if (this.activeBuildingType !== 'factory') return
      if (!this.$api['yqRequestApi.getFloorListApi']) {
        console.error('getFloorListApi 未注册')
        return
      }
      this.$api['yqRequestApi.getFloorListApi']({ pageNo: 1, pageSize: 200, Id })
        .then((response) => {
          console.log('getFloorListApi 返回结果', response)
        })
        .catch((error) => {
          console.error('getFloorListApi 调用失败', error)
        })
    },
    handleEmptyRoomClick(floor, building) {
      const emptyRoom = {
        id: floor.id,
        roomNo: '-',
        buildingNo: (building && building.buildingNo) || '-',
        buildingId: building && building.id,
        floorNo: floor.floorNo,
        area: 0,
        height: floor.height,
        weight: floor.weight,
        elevator: floor.elevator,
        contractInfo: floor.contractInfo || [],
        status: floor.status || 'idle',
        priceStandard: '',
        tenant: floor.tenant || ''
      }
      console.log('空房源方块信息', emptyRoom)
      console.log('当前楼栋类型', this.activeBuildingType)
      this.currentRoom = emptyRoom
      this.roomDetailVisible = true
      this.loadFloorListForFactory(emptyRoom.id)
      this.loadContractDetails(emptyRoom.contractInfo)
      this.loadAttachmentImage(floor.id)
    },
    // 详情里的所属楼栋：优先房间自带编号，否则按 buildingId 反查楼栋
    getRoomBuildingNo(room) {
      if (!room) return '-'
      if (room.buildingNo && room.buildingNo !== '-') return room.buildingNo
      if (room.buildingId) {
        const building = this.buildingList.find((item) => String(item.id) === String(room.buildingId))
        if (building && building.buildingNo) return building.buildingNo
      }
      return '-'
    },
    loadContractDetails(contractInfo) {
      this.companyInfos = []
      const contractIds = (contractInfo || []).map((item) => item.contractId).filter(Boolean)

      if (!contractIds.length || !this.$api['yqRequestApi.getContractDetailsApi']) return

      this.contractLoading = true
      this.$api['yqRequestApi.getContractDetailsApi'](
        { id: contractIds },
        {
          paramsSerializer: (params) => {
            const ids = Array.isArray(params.id) ? params.id : [params.id]
            return ids.map((id) => `id=${encodeURIComponent(id)}`).join('&')
          }
        }
      )
        .then((response) => {
          const data = response && response.data ? response.data : response
          const details = Array.isArray(data) ? data : data && (data.records || data.list || data.data || (data.id ? [data] : []))
          console.log('getContractDetailsApi 返回结果', data, details)
          if (!Array.isArray(details) || !this.currentRoom) return

          const relativePersons = Array.from(new Set(details.map((detail) => detail && (detail.relativePerson || detail.RELATIVEPERSON)).filter(Boolean)))
          console.log('提取 relativePerson', relativePersons)
          relativePersons.forEach((relativePerson) => this.loadCompanyInfo(relativePerson))

          const detailMap = new Map()
          details.forEach((detail) => {
            const id = detail && (detail.id || detail.ID || detail.contractId || detail.CONTRACTID)
            if (id) detailMap.set(String(id), detail)
          })
          this.currentRoom.contractInfo = contractInfo.map((item) => {
            const detail = detailMap.get(String(item.contractId))
            if (!detail) return item
            return {
              ...item,
              ...detail,
              contractNo: detail.contractNo || detail.contractCode || detail.code || detail.CODE || detail.CONTRACTCODE || detail.CONTRACTNO
            }
          })
        })
        .catch((error) => {
          console.error('合同详情加载失败', error)
        })
        .finally(() => {
          this.contractLoading = false
        })
    },
    loadCompanyInfo(id) {
      if (!id || !this.$api['yqRequestApi.getCompanyListaApi']) return
      console.log('调用 getCompanyListaApi，参数 id=', id)
      this.$api['yqRequestApi.getCompanyListaApi']({ id })
        .then((response) => {
          console.log('getCompanyListaApi 返回结果', response)
          const data = response && response.data ? response.data : response
          const company = Array.isArray(data) ? data[0] : data
          if (!company || !company.enterpriseFullname) return
          const info = {
            id: company.id || company.ID || id,
            enterpriseFullname: company.enterpriseFullname || company.ENTERPRISE_FULLNAME || '-',
            conPerson: company.conPerson || company.CONPERSON || '',
            conPhone: company.conPhone || company.CONPHONE || ''
          }
          if (!this.companyInfos.some((item) => String(item.id) === String(info.id))) {
            this.companyInfos.push(info)
          }
        })
        .catch((error) => {
          console.error('getCompanyListaApi 调用失败', error)
        })
    },
    handleCompanyClick(company) {
      this.currentCompany = company
      this.companyDialogVisible = true
    },

    loadAttachmentImage(id, options = {}) {
      const { desformCode = 'floor', canvasRef = 'attachmentCanvas' } = options
      this.clearAttachmentImage()
      if (!id) return
      this.attachmentLoading = true
      this.attachmentImageLoaded = false
      this.attachmentSelections = []
      this.$api['baseData.getFormData']({ desformCode, dataId: id })
        .then((response) => {
          const params = response && response.primary && response.primary.table && response.primary.table.PARAMS
          if (params) {
            try {
              this.attachmentSelections = typeof params === 'string' ? JSON.parse(params) || [] : params
            } catch (error) {
              console.warn('房源框选区域参数解析失败', error)
            }
          }
          const files = response && response.primary && Array.isArray(response.primary.uploadFiles) ? response.primary.uploadFiles : []
          const file = files.find((item) => item && (item.id || item.ID))
          if (!file) return null
          return this.$api['SystemSettings.getFileUrl']({ attachmentId: file.id || file.ID }, { responseType: 'blob' })
        })
        .then((response) => {
          if (response && response.data) {
            this.attachmentImageUrl = window.URL.createObjectURL(new Blob([response.data]))
            const image = new Image()
            image.onload = () => {
              this.attachmentImage = image
              this.attachmentImageLoaded = true
              this.$nextTick(() => this.drawAttachmentCanvas(image, this.$refs[canvasRef]))
            }
            image.onerror = () => {
              console.error('房源附件图片渲染失败')
            }
            image.src = this.attachmentImageUrl
          }
        })
        .catch((error) => {
          console.error('房源附件图片加载失败', error)
        })
        .finally(() => {
          this.attachmentLoading = false
        })
    },
    clearAttachmentImage() {
      if (this.attachmentImageUrl) {
        window.URL.revokeObjectURL(this.attachmentImageUrl)
        this.attachmentImageUrl = ''
      }
      this.attachmentImageLoaded = false
      this.attachmentSelections = []
      this.attachmentImage = null
      this.attachmentPreviewVisible = false
    },
    drawAttachmentCanvas(image, targetCanvas = this.$refs.attachmentCanvas) {
      const canvas = targetCanvas
      if (!canvas) return
      const context = canvas.getContext('2d')
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      this.attachmentSelections.forEach((selection) => {
        const color = selection.color || this.getAttachmentSelectionColor(selection.type)
        if (selection.type === 'rectangle') {
          context.fillStyle = color
          context.fillRect(selection.startX, selection.startY, selection.endX - selection.startX, selection.endY - selection.startY)
        } else if (selection.type === 'polygon') {
          this.drawAttachmentPolygon(context, selection.points, color)
        } else if (selection.type === 'circle') {
          context.beginPath()
          context.arc(selection.centerX, selection.centerY, selection.radius, 0, Math.PI * 2)
          context.fillStyle = color
          context.fill()
        }
        this.drawAttachmentSelectionName(context, selection)
      })
    },
    drawAttachmentSelectionName(context, selection) {
      const name = selection.name || selection.ENTERPRISE_FULLNAME
      if (!name) return

      let x
      let y
      if (selection.type === 'rectangle') {
        x = (selection.startX + selection.endX) / 2
        y = (selection.startY + selection.endY) / 2
      } else if (selection.type === 'polygon' && selection.bounds) {
        x = (selection.bounds.minX + selection.bounds.maxX) / 2
        y = (selection.bounds.minY + selection.bounds.maxY) / 2
      } else if (selection.type === 'circle') {
        x = selection.centerX
        y = selection.centerY
      } else {
        return
      }

      context.save()
      context.font = 'bold 14px Arial'
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.lineWidth = 3
      context.strokeStyle = 'rgba(0, 0, 0, 0.7)'
      context.fillStyle = '#ffffff'
      context.strokeText(name, x, y)
      context.fillText(name, x, y)
      context.restore()
    },
    openAttachmentPreview() {
      if (!this.attachmentImage) return
      this.attachmentPreviewVisible = true
      this.$nextTick(() => this.drawAttachmentCanvas(this.attachmentImage, this.$refs.attachmentPreviewCanvas))
    },
    getAttachmentSelectionColor(type) {
      const colors = {
        rectangle: 'rgba(59, 130, 246, 0.3)',
        polygon: 'rgba(239, 68, 68, 0.3)',
        circle: 'rgba(139, 92, 246, 0.3)'
      }
      return colors[type] || colors.rectangle
    },
    drawAttachmentPolygon(context, points, color) {
      if (!Array.isArray(points) || points.length < 3) return
      context.beginPath()
      context.moveTo(points[0].x, points[0].y)
      points.slice(1).forEach((point) => context.lineTo(point.x, point.y))
      context.closePath()
      context.fillStyle = color
      context.fill()
    },
    handleDetailClose() {
      this.clearAttachmentImage()
      this.attachmentLoading = false
      this.currentRoom = null
      this.companyInfos = []
      this.currentCompany = null
      this.companyDialogVisible = false
    },

    handleStatusChange() {
      if (!this.currentRoom || !this.currentRoom.id || this.statusUpdating) return
      const currentStatus = this.currentRoom.status
      const nextStatus = currentStatus === 'signed' || String(currentStatus) === '1' ? 0 : 1
      this.statusUpdating = true
      this.$api['yqRequestApi.editFloorStatusApi']({
        id: this.currentRoom.id,
        status: nextStatus
      })
        .then(() => {
          this.currentRoom.status = this.normalizeResourceStatus(nextStatus)
          this.$message.success('房源状态修改成功')
          this.getBuildingList()
        })
        .catch((error) => {
          console.error('房源状态修改失败', error)
          this.$message.error('房源状态修改失败')
        })
        .finally(() => {
          this.statusUpdating = false
        })
    },
    // 楼栋编号自然排序：数字段按数值比较（2 排在 10 前），非数字退化为字符串比较
    compareBuildingNo(a, b) {
      const sa = String(a == null ? '' : a)
      const sb = String(b == null ? '' : b)
      return sa.localeCompare(sb, 'zh-CN', { numeric: true })
    },
    handleBuildingDetail(building) {
      this.currentBuilding = building
      this.buildingDetailVisible = true
      this.loadAttachmentImage(building.id, { desformCode: 'Building', canvasRef: 'buildingAttachmentCanvas' })
    },
    handleBuildingDetailClose() {
      this.clearAttachmentImage()
      this.attachmentLoading = false
      this.currentBuilding = null
    }
  }
}
</script>

<style lang="scss" scoped>
$panel-radius: 10px;
$panel-shadow: 0 1px 2px rgba(17, 24, 39, 0.04), 0 6px 20px rgba(17, 24, 39, 0.05);

.house-resource-manage {
  height: calc(100% - 30px);
  margin: 14px;
  padding-bottom: 14px;
  overflow: auto;
  background: #f5f7fa;

  // 顶部信息 + 筛选面板
  &__panel {
    margin-bottom: 16px;
    overflow: hidden;
    background: #fff;
    border-radius: $panel-radius;
    box-shadow: $panel-shadow;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 18px 22px 14px;
  }

  &__type-switch {
    flex-shrink: 0;

    :deep(.el-radio-button__inner) {
      padding: 8px 20px;
      border-radius: 0;
      font-weight: 500;
    }

    :deep(.el-radio-button:first-child .el-radio-button__inner) {
      border-radius: 6px 0 0 6px;
    }

    :deep(.el-radio-button:last-child .el-radio-button__inner) {
      border-radius: 0 6px 6px 0;
    }
  }

  &__heading {
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #1f2d3d;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    background: transparent;
  }

  &__title-text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__title-tag {
    flex-shrink: 0;
    padding: 1px 10px;
    color: #409eff;
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
    letter-spacing: 0.5px;
    background: #ecf5ff;
    border: 1px solid #d9ecff;
    border-radius: 10px;
  }

  &__subtitle {
    margin-top: 6px;
    color: #8a94a6;
    font-size: 13px;
    line-height: 1.6;
  }

  &__subtitle-num {
    margin: 0 3px;
    color: #39435a;
    font-weight: 600;
  }

  &__detail {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(220px, 0.8fr);
    gap: 20px;
  }

  &__detail-form {
    :deep(.el-descriptions__body) {
      border-radius: 6px;
    }

    :deep(.el-descriptions-item__label) {
      color: #606a7b;
      background: #fafbfc;
    }
  }

  &__detail-attachment-title {
    margin-bottom: 10px;
    color: #606266;
    font-size: 14px;
    font-weight: 600;
  }

  &__status-value {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  &__company-link {
    padding: 0;
    color: #409eff;
    font-size: 13px;
  }

  &__company-name {
    margin-bottom: 14px;
    color: #1f2d3d;
    font-size: 15px;
    font-weight: 600;
  }


  &__detail-image {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 260px;
    overflow: hidden;
    background: #f5f7fa;
    border: 1px solid #ebeef5;
    border-radius: 6px;

    canvas {
      display: block;
      max-width: 100%;
      max-height: 360px;
    }
  }

  &__attachment-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 600px;
    background: #f5f7fa;
    border-radius: 8px;

    canvas {
      display: block;
      max-width: 100%;
      max-height: 70vh;
    }
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 16px;
    margin-bottom: 16px;
  }

  &__stat-card {
    padding: 18px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    text-align: center;
  }

  &__stat-label {
    margin-bottom: 8px;
    color: #909399;
    font-size: 13px;
  }

  &__stat-value {
    color: #303133;
    font-size: 24px;
    font-weight: 600;
  }

  // 筛选栏 + 状态图例
  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 24px;
    padding: 12px 22px;
    background: #fbfcfe;
    border-top: 1px solid #eef1f5;
  }

  &__filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;

    :deep(.el-input__inner) {
      border-radius: 6px;
    }

    :deep(.el-button) {
      border-radius: 6px;
    }
  }

  &__legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }

  &__legend-item {
    display: inline-flex;
    align-items: center;
    height: 30px;
    padding: 0 12px;
    color: #606a7b;
    font-size: 13px;
    line-height: 1;
    background: #fff;
    border: 1px solid #e6e9ef;
    border-radius: 15px;
    cursor: pointer;
    transition: color 0.2s, background-color 0.2s, border-color 0.2s, box-shadow 0.2s;
    user-select: none;

    &:hover {
      color: var(--legend-color);
      border-color: var(--legend-border);
      box-shadow: 0 2px 8px rgba(17, 24, 39, 0.06);
    }

    &.is-active {
      color: var(--legend-color);
      font-weight: 600;
      background: var(--legend-bg);
      border-color: var(--legend-border);
      box-shadow: 0 2px 8px rgba(17, 24, 39, 0.06);

      .house-resource-manage__legend-count {
        background: rgba(255, 255, 255, 0.9);
      }
    }
  }

  &__legend-dot {
    width: 8px;
    height: 8px;
    margin-right: 6px;
    background: var(--legend-color);
    border-radius: 3px;
  }

  &__legend-count {
    min-width: 16px;
    margin-left: 6px;
    padding: 0 5px;
    color: var(--legend-color);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    text-align: center;
    background: rgba(144, 147, 153, 0.12);
    border-radius: 8px;
  }

  // 楼栋销控卡片：JS 瀑布流，列由 flex 横向排布，列内纵向堆叠
  &__buildings {
    display: flex;
    align-items: flex-start;
    gap: 16px;

    // 办公楼：一栋楼占满一行，房间方块自动拉伸铺开整行，避免右侧留白
    &.is-office {
      .house-resource-manage__rooms {
        grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));

        &.is-single {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    }
  }

  &__column {
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    flex-direction: column;
    gap: 16px;
  }

  &__building {
    width: 100%;
    overflow: hidden;
    background: #fff;
    border-radius: $panel-radius;
    box-shadow: $panel-shadow;
    transition: box-shadow 0.25s ease;

    &:hover {
      box-shadow: 0 2px 4px rgba(17, 24, 39, 0.05), 0 10px 28px rgba(17, 24, 39, 0.08);
    }
  }

  &__building-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 18px;
    background: linear-gradient(180deg, #fafbfd 0%, #fff 100%);
    border-bottom: 1px solid #eef1f5;
  }

  &__building-icon {
    display: flex;
    flex: 0 0 34px;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    color: #409eff;
    font-size: 17px;
    background: linear-gradient(135deg, #eaf4ff 0%, #dbeafe 100%);
    border-radius: 9px;
  }

  &__building-info {
    flex: 1;
    min-width: 0;
  }

  &__building-name {
    overflow: hidden;
    color: #1f2d3d;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__building-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    margin-top: 3px;
    color: #98a1b0;
    font-size: 12px;
    line-height: 1.4;
  }

  &__building-meta-item {
    & + & {
      position: relative;
      margin-left: 14px;

      &::before {
        content: '';
        position: absolute;
        top: 50%;
        left: -8px;
        width: 3px;
        height: 3px;
        background: #d3d9e2;
        border-radius: 50%;
        transform: translateY(-50%);
      }
    }
  }

  &__building-link {
    flex-shrink: 0;
    padding: 0;
    color: #409eff;
    font-size: 13px;

    i {
      margin-left: 2px;
      font-size: 12px;
      transition: transform 0.2s;
    }

    &:hover {
      color: #66b1ff;

      i {
        transform: translateX(2px);
      }
    }
  }

  &__building-body {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 20px;
    padding: 16px 18px 18px;
  }

  &__region {
    min-width: 0;

    // 区域数为单数时，最后一个区域占满整行，避免右侧留白
    &:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }

  &__region-title {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
    color: #303133;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;

    &::before {
      content: '';
      flex: 0 0 3px;
      width: 3px;
      height: 12px;
      margin-right: 7px;
      background: #c6d4e6;
      border-radius: 2px;
    }
  }

  &__floor {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__floor-label {
    flex: 0 0 58px;
    width: 40px;
    height: 26px;
    overflow: hidden;
    color: #7b8494;
    font-size: 12px;
    font-weight: 500;
    line-height: 26px;
    text-align: center;
    white-space: nowrap;
    text-overflow: ellipsis;
    background: #f4f6f9;
    border-radius: 4px;
  }

  &__rooms {
    display: grid;
    flex: 1;
    min-width: 0;
    grid-template-columns: repeat(auto-fill, 72px);
    justify-content: start;
    gap: 8px;

    // 整层只有一间房（含空楼层占位）时拉满整行
    &.is-single {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  &__room {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 0;
    min-height: 34px;
    padding: 4px 4px;
    background: #f7f8fa;
    border: 1px solid transparent;
    border-radius: 6px;
    cursor: pointer;
    transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease, border-color 0.18s ease;

    &:hover {
      transform: translateY(-1px);
    }

    &.is-reserved {
      background: #fdf7ec;
      border-color: #f6e3c2;

      .house-resource-manage__room-no {
        color: #b7791f;
      }

      &:hover {
        border-color: #e6a23c;
        box-shadow: 0 4px 12px rgba(230, 162, 60, 0.18);
      }
    }

    &.is-idle {
      background: #dff0cc;
      border-color: #b8d98c;

      .house-resource-manage__room-no {
        color: #3d7222;
      }

      &:hover {
        border-color: #67c23a;
        box-shadow: 0 4px 12px rgba(103, 194, 58, 0.18);
      }
    }

    &.is-signed {
      background: #d9eaff;
      border-color: #a8ccf7;

      .house-resource-manage__room-no,
      .house-resource-manage__room-status {
        color: #205ba3;
      }

      &:hover {
        border-color: #409eff;
        box-shadow: 0 4px 12px rgba(64, 158, 255, 0.18);
      }
    }

    &.is-empty {
      // 空占位块同时带有 is-idle / is-signed 状态类，直接继承其绿/蓝状态色，
      // 这里只把边框改为虚线用于和真实房源区分。
      border-style: dashed;
      cursor: pointer;

      &:hover {
        transform: none;
        box-shadow: none;
      }

      // 状态未知时给中性灰兜底
      &:not(.is-idle):not(.is-signed):not(.is-reserved) {
        background: #fbfcfd;
        border-color: #e4e7ed;

        .house-resource-manage__room-no,
        .house-resource-manage__room-status {
          color: #c0c4cc;
          font-weight: 400;
        }
      }
    }
  }

  &__room-no {
    max-width: 100%;
    overflow: hidden;
    color: #303133;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.35;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__room-status {
    max-width: 100%;
    overflow: hidden;
    margin-top: 2px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__empty {
    grid-column: 1 / -1;
    padding: 40px 0;
    background: #fff;
    border-radius: $panel-radius;
    box-shadow: $panel-shadow;
  }

  @media (max-width: 768px) {
    &__header {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }

    &__toolbar {
      flex-direction: column;
      align-items: stretch;
    }

    &__legend {
      margin-left: 0;
    }

    &__building-body {
      grid-template-columns: minmax(0, 1fr);
    }

    &__detail {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
