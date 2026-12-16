<template>
  <section class="lease-list" aria-label="租赁合同管理">
    <div class="toolbar">
      <el-button size="small" type="primary" icon="el-icon-plus" @click="run('create')">新建租赁合同</el-button>
      <el-form class="filters" size="small" inline @submit.native.prevent="search">
        <el-form-item>
          <el-input v-model.trim="filters.code" placeholder="合同编号" aria-label="合同编号" clearable @clear="search" />
        </el-form-item>
        <el-form-item>
          <el-input v-model.trim="filters.enterpriseFullname" placeholder="企业全称" aria-label="企业全称" clearable @clear="search" />
        </el-form-item>
        <el-form-item>
          <el-select v-model="filters.approveStatus" placeholder="审批状态" aria-label="审批状态" clearable @change="search">
            <el-option v-for="(status, value) in statuses" :key="value" :label="status.label" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button native-type="submit" type="primary" icon="el-icon-search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
      <el-button size="small" icon="el-icon-refresh" title="刷新" aria-label="刷新" @click="refresh" />
      <el-popover placement="bottom-end" trigger="click" title="显示列">
        <el-checkbox-group v-model="visibleKeys" class="lease-columns">
          <el-checkbox v-for="column in columns" :key="column.key" :label="column.key" :disabled="column.key === 'code'">{{ column.label }}</el-checkbox>
        </el-checkbox-group>
        <el-button slot="reference" size="small" icon="el-icon-setting" title="显示列" aria-label="显示列" />
      </el-popover>
    </div>

    <div class="table-area" :style="{ '--row-count': Math.min(size, total || 1) }">
      <el-table v-loading="loading" :data="rows" height="100%" border highlight-current-row row-key="id">
        <template slot="empty">
          <span v-if="error">
            {{ error }}
            <el-button type="text" @click="load">重试</el-button>
          </span>
          <span v-else-if="!loading">暂无符合条件的合同</span>
        </template>
        <el-table-column v-for="column in visibleColumns" :key="column.key" :prop="column.key" :label="column.label" :min-width="column.width" :align="column.align || 'center'" show-overflow-tooltip>
          <template #default="{ row }">
            <el-button v-if="column.key === 'code' && row.code" type="text" class="contract-code" @click="run('viewLease', row)">{{ row.code }}</el-button>
            <span v-else>{{ display(row[column.key]) }}</span>
            <small v-if="column.secondary" class="contract-detail">{{ display(row[column.secondary]) }}</small>
          </template>
        </el-table-column>
        <el-table-column label="审批状态" width="146" align="center">
          <template #default="{ row }">
            <el-tag v-if="statuses[row.status]" :type="statuses[row.status].type" size="small">{{ statuses[row.status].label }}</el-tag>
            <span v-else>{{ display(row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="234" fixed="right" align="center">
          <template #default="{ row }">
            <contract-actions :row="row" :disabled="disabled" @run="run($event, row)" />
          </template>
        </el-table-column>
      </el-table>
    </div>
    <el-pagination
      :current-page="current"
      :page-size="size"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="changePage"
      @size-change="changeSize" />

    <el-drawer v-if="editor" :visible="true" append-to-body :title="title" size="100%" :wrapper-closable="false" custom-class="lease-list-editor" @close="closePanel">
      <component :is="editor" v-bind="editorProps" @save-success="load" @close="saved" />
    </el-drawer>
    <el-dialog
      v-if="dialog"
      :visible="true"
      append-to-body
      class="dragDialog"
      :custom-class="isProgress ? 'lease-list-progress' : 'lease-list-dialog'"
      :fullscreen="isProgress"
      :width="panel === 'submit' ? 'min(960px, 94vw)' : 'min(740px, 94vw)'"
      :title="title"
      :close-on-click-modal="false"
      @close="closePanel">
      <process-dialog-view
        v-if="isProgress"
        :business-id="selectedId"
        :process-definition-key="panel === 'progressElevator' ? 'elevatorContractApproval' : 'leaseContractCountersign'"
        @close="closePanel" />
      <component :is="dialog" v-else :row="selected" @success="load" @close="closePanel" />
    </el-dialog>
  </section>
</template>

<script>
import { saveAs } from 'file-saver'
import { loadContractEnterprises } from './shared/contractEnterprise'
import { recordField } from './shared/contractTemplate'
import { loadContractLocationTree, loadOfficeRooms } from './shared/contractLocation'
import { contractListApi, contractListRow } from './shared/contractListApi'
import ContractActions from './shared/ContractActions.vue'
import { columns, statuses, actions, tableColumns, actionDisabled } from './shared/contractListConfig'

const leaseEditor = () => import('./leaseContract/index.vue')
const propertyEditor = () => import('./propertyContract/index.vue')
const elevatorEditor = () => import('./elevatorContract/index.vue')
const editors = {
  create: leaseEditor,
  renew: leaseEditor,
  expand: leaseEditor,
  editLease: leaseEditor,
  viewLease: () => import('./leaseContract/view.vue'),
  bindElevator: elevatorEditor,
  editElevator: elevatorEditor,
  viewElevator: () => import('./elevatorContract/view.vue'),
  bindProperty: propertyEditor,
  editProperty: propertyEditor,
  viewProperty: () => import('./propertyContract/view.vue')
}
const dialogs = {
  terminate: () => import('@/views/components/processDialog/leaseTerminationApproval.vue'),
  submitElevator: () => import('@/views/components/processDialog/elevatorContractApproval.vue'),
  submit: () => import('@/views/components/processDialog/leaseContractCountersign.vue'),
  attachments: () => import('./uploadAttachments.vue')
}
const emptyFilters = () => ({ code: '', enterpriseFullname: '', approveStatus: '' })

export default {
  name: 'LeaseContractList',
  components: { ContractActions, ProcessDialogView: () => import('@/views/components/processDialogView/index.vue') },
  data() {
    return {
      columns,
      statuses,
      visibleKeys: columns.map((column) => column.key),
      filters: emptyFilters(),
      query: emptyFilters(),
      current: 1,
      size: 10,
      total: 0,
      rows: [],
      loading: false,
      requestId: 0,
      error: '',
      panel: '',
      selected: [],
      selectedId: '',
      busy: false
    }
  },
  computed: {
    visibleColumns() {
      return tableColumns(this.visibleKeys)
    },
    title() {
      const action = actions.find((item) => item.key === this.panel)
      return action?.title || action?.label || ''
    },
    editor() {
      return editors[this.panel]
    },
    isLeaseCopy() {
      return this.panel === 'renew' || this.panel === 'expand'
    },
    editorProps() {
      return this.isLeaseCopy ? { copySource: this.selected[0] } : { row: this.selected }
    },
    isProgress() {
      return this.panel === 'progress' || this.panel === 'progressElevator'
    },
    dialog() {
      return this.isProgress || dialogs[this.panel]
    }
  },
  watch: {
    '$route.query.receptionId': {
      immediate: true,
      handler(id) {
        if (id && this.$route.path === '/zulinhetongguanli' && !this.panel) this.run('create')
      }
    }
  },
  mounted() {
    this.load()
  },
  beforeDestroy() {
    this.requestId++
  },
  methods: {
    display(value) {
      return value === '' || value == null ? '—' : value
    },
    search() {
      this.query = { ...this.filters }
      this.current = 1
      this.load()
    },
    reset() {
      this.filters = emptyFilters()
      this.search()
    },
    changePage(page) {
      if (page === this.current) return
      this.current = page
      this.load()
    },
    changeSize(size) {
      this.size = size
      this.current = 1
      this.load()
    },
    refresh() {
      this._companies = null
      this._locations = null
      this._rooms = null
      this.load()
    },
    lookup(key, loader) {
      if (!this[key]) {
        this[key] = loader(this.$api).catch((error) => {
          this[key] = null
          this.$message.warning(error?.head?.message || error?.message || '合同关联信息加载失败')
          return null
        })
      }
      return this[key]
    },
    async load() {
      const request = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const { records, total } = await contractListApi.page(this.$api, { ...this.query, current: this.current, size: this.size })
        if (request !== this.requestId) return
        if (!Array.isArray(records) || !Number.isFinite(Number(total))) throw new Error('合同列表返回格式异常')
        this.total = Number(total)
        const last = Math.max(1, Math.ceil(this.total / this.size))
        if (this.current > last) {
          this.current = last
          return this.load()
        }
        const [companies, locations, rooms] = records.length
          ? await Promise.all([
              this.lookup('_companies', loadContractEnterprises),
              this.lookup('_locations', async (api) => {
                const names = new Map()
                const collect = (nodes) =>
                  nodes.forEach((node) => {
                    names.set(node.ID, node.NAME)
                    if (node.children) collect(node.children)
                  })
                collect(await loadContractLocationTree(api, { useFloorLocation: true }))
                return names
              }),
              records.some((record) => recordField(record, 'roomId')) ? this.lookup('_rooms', async (api) => new Map((await loadOfficeRooms(api)).map(({ id, name }) => [id, name]))) : null
            ])
          : []
        if (request !== this.requestId) return
        this.rows = records.map((record) => contractListRow(record, companies, locations, rooms))
      } catch (error) {
        if (request !== this.requestId) return
        this.rows = []
        this.total = 0
        this.error = error?.head?.message || error.message || '合同列表加载失败'
      } finally {
        if (request === this.requestId) this.loading = false
      }
    },
    disabled(key, row) {
      const action = actions.find((item) => item.key === key)
      return this.busy || !action || actionDisabled(action, row)
    },
    async run(key, row) {
      if (this.disabled(key, row)) return
      if (['downloadLease', 'downloadProperty', 'downloadElevator'].includes(key)) {
        this.busy = true
        try {
          const { blob, filename } = await contractListApi.download(this.$api, row, key)
          saveAs(blob, filename)
        } catch (error) {
          this.$message.error(error?.head?.message || error?.message || '合同下载失败')
        } finally {
          this.busy = false
        }
        return
      }
      this.selected = row ? [{ ...row.record, ID: row.id, ENTERPRISE_FULLNAME: row.enterpriseFullname }] : []
      this.selectedId = key === 'progressElevator' ? row.elevatorId : row?.id || ''
      this.panel = key
    },
    saved() {
      const created = this.panel === 'create' || this.isLeaseCopy
      this.closePanel()
      if (created) this.current = 1
      this.load()
    },
    closePanel() {
      const fromLead = this.panel === 'create' && this.$route.query.receptionId
      this.panel = ''
      this.selected = []
      this.selectedId = ''
      if (fromLead) {
        const query = { ...this.$route.query }
        delete query.receptionId
        this.$router.replace({ path: this.$route.path, query })
      }
    }
  }
}
</script>

<style scoped lang="scss">
.lease-list {
  height: calc(100% - 12px);
  min-height: 320px;
  display: flex;
  flex-direction: column;
  padding: 12px;
  box-sizing: border-box;
  background: #fff;
  color: #303133;
  .toolbar,
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .toolbar {
    margin-bottom: 12px;
  }
  .filters {
    margin-left: auto;
    .el-form-item {
      margin: 0;
    }
    .el-input,
    .el-select {
      width: 158px;
    }
  }
  .table-area {
    --row-height: 68px;
    --header-height: 40px;
    flex: 0 1 100%;
    min-height: 0;
    max-height: calc(var(--header-height) + var(--row-count) * var(--row-height) + 2px);
  }
  .table-area ::v-deep .el-table th {
    height: var(--header-height);
    padding: 0;
  }
  .contract-detail {
    display: block;
    color: #68778c;
    font-size: 12px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }
  .table-area ::v-deep .el-table__body tr {
    height: var(--row-height);
  }
  .table-area ::v-deep .el-table td {
    padding: 0;
  }
  .contract-code {
    padding: 0;
    line-height: 21px;
    vertical-align: middle;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .el-pagination {
    display: flex;
    flex: 1 0 48px;
    max-height: 76px;
    align-items: center;
    justify-content: safe flex-end;
    padding: 0 12px;
    box-sizing: border-box;
    text-align: right;
    overflow-x: auto;
    ::v-deep > * {
      flex-shrink: 0;
    }
  }
}
.lease-columns {
  display: grid;
  gap: 8px;
}
</style>

<style lang="scss">
.lease-list-editor.el-drawer {
  .el-drawer__header {
    margin: 0;
    padding: 14px 16px;
    border-bottom: 1px solid #ebeef5;
  }
  .el-drawer__body {
    overflow: auto;
  }
}
.lease-list-dialog.el-dialog .el-dialog__body {
  height: auto;
  max-height: 80vh;
  overflow-y: auto;
}
.el-dialog__wrapper.dragDialog .lease-list-dialog.el-dialog {
  .el-dialog__header {
    position: relative;
    display: flex;
    align-items: center;
    box-sizing: border-box;
    height: 48px;
    padding: 0 52px 0 20px;
  }
  .el-dialog__headerbtn {
    position: absolute;
    top: 50% !important;
    right: 12px;
    transform: translateY(-50%);
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
  }
  .el-dialog__body {
    padding: 0 !important;
    max-height: calc(100vh - 96px);
  }
  .lease-countersign {
    padding: 10px 16px 12px;
  }
  .contract-attachments {
    padding-top: 12px;
  }
}
.lease-list-progress.el-dialog {
  .el-dialog__header {
    display: none;
  }
  .el-dialog__body {
    height: 100% !important;
    padding: 0;
  }
}
</style>
