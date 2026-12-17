<template>
  <div v-loading="loading" class="rent-plan">
    <div class="rent-toolbar">
      <div class="rent-contract">
        <strong v-if="company">{{ company }}</strong>
        <span>合同编号 {{ code }}</span>
      </div>
      <hint-button type="primary" size="small" icon="el-icon-plus" :reason="error ? '请先重新查询收款计划' : editReason" @click="edit()">新增收款期</hint-button>
    </div>
    <div v-if="!error && !loading && rows.length" class="rent-summary">
      <span>
        共
        <b>{{ rows.length }}</b>
        期
      </span>
      <span>
        应收总额
        <b class="rent-due">{{ formatMoney(totals.due) }}</b>
      </span>
      <span>
        已收总额
        <b>{{ formatMoney(totals.paid) }}</b>
      </span>
      <span>
        未收余额
        <b>{{ formatMoney(totals.due - totals.paid) }}</b>
      </span>
      <small>单位（元）</small>
    </div>
    <el-alert v-if="error" type="error" :closable="false" :title="error">
      <el-button type="text" @click="load">重新查询</el-button>
    </el-alert>
    <el-table ref="table" v-else :data="displayRows" border size="small" max-height="480" empty-text="暂无收款计划">
      <el-table-column type="index" label="序号" width="54" align="center" />
      <el-table-column v-for="field in fields" :key="field.key" :label="field.label" :min-width="field.width || 100" :align="field.type !== 'date' ? 'right' : 'left'">
        <template slot-scope="{ row }">
          <template v-if="row === draft">
            <el-date-picker v-if="field.type === 'date'" v-model="draft[field.key]" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选择日期" size="mini" style="width: 100%" />
            <el-input v-else v-model.trim="draft[field.key]" :placeholder="field.label" :aria-label="field.label" inputmode="decimal" size="mini" />
          </template>
          <span v-else-if="field.type === 'date'">{{ (row.date || '').slice(0, 10) || '—' }}</span>
          <span v-else-if="row[field.key] == null || row[field.key] === ''" class="rent-empty">—</span>
          <span v-else :class="{ 'rent-due': field.key === 'money' }">{{ formatMoney(row[field.key]) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="108" align="center" fixed="right">
        <template slot-scope="{ row }">
          <template v-if="row === draft">
            <hint-button type="text" :loading="saving" :reason="saving ? '正在保存收款计划' : ''" @click="save">保存</hint-button>
            <hint-button type="text" :reason="saving ? '正在保存收款计划' : ''" @click="draft = null">取消</hint-button>
          </template>
          <template v-else>
            <hint-button type="text" :reason="editReason" @click="edit(row)">编辑</hint-button>
            <hint-button type="text" class="rent-delete" :reason="row.id ? editReason : '缺少收款期 ID，请重新查询'" :loading="deleting === row" @click="removeRow(row)">删除</hint-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script>
import HintButton from './HintButton.vue'
import { saveRent } from './rentPlan'

const currency = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fields = [
  { key: 'date', label: '应收日期', type: 'date', width: 166 },
  { key: 'money', label: '应收合计', width: 126 },
  { key: 'rentalPrice', label: '租金', width: 116 },
  { key: 'propertyPrice', label: '物业费' },
  { key: 'sewagePrice', label: '排污费' },
  { key: 'elevatorPrice', label: '电梯费' },
  { key: 'waterPrice', label: '水费' },
  { key: 'electricityPrice', label: '电费' },
  { key: 'lateFee', label: '滞纳金' },
  { key: 'payMoney', label: '已收金额', width: 116 }
]

export default {
  components: { HintButton },
  name: 'RentPlan',
  props: { code: { type: String, required: true }, contractId: { type: String, required: true }, company: { type: String, default: '' } },
  data() {
    return { fields, rows: [], draft: null, original: null, loading: false, saving: false, deleting: null, error: '' }
  },
  computed: {
    editReason() {
      if (this.deleting) return '正在删除收款期'
      if (this.saving) return '正在保存收款计划'
      if (this.loading) return '正在加载收款计划'
      return this.draft ? '请先保存或取消当前编辑' : ''
    },
    totals() {
      const sum = (key) => this.rows.reduce((total, row) => total + Math.round(Number(row[key] || 0) * 100), 0) / 100
      return { due: sum('money'), paid: sum('payMoney') }
    },
    displayRows() {
      if (!this.draft) return this.rows
      return this.original ? this.rows.map((row) => (row === this.original ? this.draft : row)) : [this.draft, ...this.rows]
    }
  },
  created() {
    this.load()
  },
  methods: {
    formatMoney(value) {
      return currency.format(value)
    },
    async load() {
      this.loading = true
      this.error = ''
      try {
        const result = await this.$api['baseData.rentList']({ contractId: this.contractId })
        const rows = result?.records || result
        if (!Array.isArray(rows)) throw new Error('收款计划返回格式异常')
        this.rows = rows
      } catch (error) {
        this.error = error?.head?.message || error?.message || '查询收款计划失败'
      } finally {
        this.loading = false
      }
    },
    edit(row) {
      this.original = row
      this.draft = row ? { ...row } : { contractCode: this.rows[0]?.contractCode || this.contractId, status: '0' }
      this.$nextTick(() => {
        const body = this.$refs.table.bodyWrapper
        body.scrollLeft = 0
        if (!row) body.scrollTop = 0
      })
    },
    async removeRow(row) {
      if (!row.id || this.draft || this.deleting || this.loading) return
      this.deleting = row
      try {
        const date = (row.date || '').slice(0, 10)
        await this.$confirm(`确定删除 ${date} 的收款计划（应收 ${this.formatMoney(row.money)} 元）吗？`, '删除收款期', {
          type: 'warning',
          confirmButtonText: '删除',
          confirmButtonClass: 'el-button--danger',
          cancelButtonText: '取消'
        })
        await saveRent(this.$api, 'rentDelete', { id: row.id })
        this.$message.success('收款期已删除')
        await this.load()
      } catch (error) {
        if (error !== 'cancel' && error !== 'close') this.$message.error(error?.head?.message || error?.message || '删除收款计划失败')
      } finally {
        this.deleting = null
      }
    },
    async save() {
      if (this.saving) return
      const payload = { ...this.draft }
      if (!payload.date) return this.$message.warning('请选择应收日期')
      for (const { key, label } of fields.slice(1)) {
        const value = payload[key]
        if (value == null || value === '') {
          if (key === 'money') return this.$message.warning('请输入应收合计')
          payload[key] = null
          continue
        }
        if (!/^\d+(\.\d{1,2})?$/.test(value)) return this.$message.warning(label + '请输入非负金额，最多保留两位小数')
        payload[key] = Number(value)
      }
      this.saving = true
      try {
        await saveRent(this.$api, this.original ? 'rentEdit' : 'rentAdd', payload)
        this.draft = null
        this.$message.success('收款计划已保存')
        await this.load()
      } catch (error) {
        this.$message.error(error?.head?.message || error?.message || '保存收款计划失败')
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.rent-plan {
  padding: 18px 20px 22px;
  font-variant-numeric: tabular-nums;
  color: #526275;
  ::v-deep .el-table .el-input--mini:not(.el-date-editor) .el-input__inner {
    padding: 0 6px;
    text-align: right;
  }
}
.rent-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.rent-contract,
.rent-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 20px;
}
.rent-contract {
  overflow-wrap: anywhere;
  font-size: 13px;
  strong {
    font-size: 16px;
    color: #26384a;
  }
}
.rent-summary {
  padding: 13px 16px;
  margin-bottom: 14px;
  background: #f1f7fc;
  border-radius: 4px;
  gap: 10px 32px;
  font-size: 13px;
  b {
    margin-left: 5px;
    font-size: 17px;
    color: #23374b;
  }
  small {
    margin-left: auto;
    font-size: 12px;
  }
}
.rent-plan .rent-due {
  color: #096fa8;
  font-weight: 600;
}
.rent-delete.el-button:not(.is-disabled) {
  color: #d63031;
}
.rent-plan ::v-deep .cell > .disabled-trigger + .disabled-trigger {
  margin-left: 10px;
}
.rent-empty {
  color: #a4afbc;
}
@media (max-width: 760px) {
  .rent-plan {
    padding: 12px;
  }
  .rent-summary {
    gap: 8px 16px;
    padding: 10px;
  }
}
</style>
