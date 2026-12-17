<template>
  <section v-loading="loading" class="lease-sheet" :aria-label="title">
    <h2>{{ title }}</h2>
    <el-alert v-if="error" :title="error" type="error" :closable="false">
      <el-button type="text" @click="load">重新加载</el-button>
    </el-alert>
    <template v-else-if="lease">
      <dl class="details">
        <div v-for="[label, value] in fields" :key="label" class="pair">
          <dt>{{ label }}</dt>
          <dd>{{ value || '—' }}</dd>
        </div>
      </dl>
      <div v-if="!entry" class="pair">
        <div class="label">退租性质</div>
        <div class="value">{{ application.terminationType || '—' }}</div>
      </div>
      <div class="pair">
        <div class="label">备注</div>
        <div class="value">{{ application.remark || '—' }}</div>
      </div>
    </template>
  </section>
</template>

<script>
import { contractFormFromRecord, contractRecordId, dateText, queryContractRecord } from './contractTemplate'
import { contractListRow } from './contractListApi'
import { loadContractEnterprises } from './contractEnterprise'
import { loadContractLocationTree, loadOfficeRooms } from './contractLocation'

function unit(value, suffix) {
  return value == null || value === '' ? '' : value + suffix
}

async function locationNames(api) {
  const names = new Map()
  function collect(nodes) {
    for (const node of nodes) {
      names.set(node.ID, node.NAME)
      if (node.children) collect(node.children)
    }
  }
  collect(await loadContractLocationTree(api, { useFloorLocation: true }))
  return names
}

export default {
  name: 'LeaseApprovalSheet',
  inheritAttrs: false,
  props: {
    processKey: { type: String, required: true },
    row: { type: Array, default: () => [] },
    selectedApproval: { type: Object, default: () => ({}) },
    beforehandParams: { type: Object, default: () => ({}) },
    currEntityId: { type: [String, Number], default: '' }
  },
  data() {
    return { loading: false, error: '', lease: null, requestId: 0 }
  },
  computed: {
    entry() {
      return this.processKey === 'entryApproval'
    },
    title() {
      return this.entry ? '入驻审批表' : '退租审批表'
    },
    application() {
      return { ...this.row[0], ...this.selectedApproval?.approveDataObj, ...this.selectedApproval?.beforehandParams, ...this.beforehandParams, ...this.$attrs }
    },
    leaseId() {
      const data = this.application
      return data.leaseContractId || data.businessKey || this.currEntityId || this.selectedApproval?.businessKey || data.businessId || contractRecordId(this.row[0] || {})
    },
    instanceId() {
      return this.selectedApproval?.processInstId || this.application.processInstId || this.application.processInstanceId
    },
    requestKey() {
      return [this.leaseId, this.instanceId, this.selectedApproval?.processTaskId].join('/')
    },
    fields() {
      const l = this.lease
      const a = this.application
      return [
        ['申请企业名称', a.enterpriseFullname || l.enterpriseFullname],
        ['合同编号', l.code],
        ['租赁区域', l.location],
        ['合同期限', [l.startDate || '—', l.endDate || '—'].join(' 至 ')],
        ['租赁面积', unit(l.rentalArea, '㎡')],
        ...(this.entry
          ? [
              ['申请日期', dateText(a.applicationDate)],
              ['租赁单价', unit(l.rentPrice, '元/㎡/月')],
              ['租赁保证金', unit(l.rentalDeposit, '元')],
              ['交付委托人', a.deliveryAgent],
              ['交付日期', dateText(a.deliveryDate)]
            ]
          : [
              ['退租日期', dateText(a.terminationDate)],
              ['退租办理人', a.terminationAgent],
              ['搬迁日期', dateText(a.moveOutDate)]
            ]),
        ['企业联系人', l.contactName],
        ['联系电话', l.contactPhone]
      ]
    }
  },
  watch: {
    requestKey: { immediate: true, handler: 'load' }
  },
  methods: {
    async load() {
      const request = ++this.requestId
      const id = this.leaseId
      this.lease = null
      this.error = ''
      this.loading = true
      try {
        if (!id) throw new Error('缺少租赁合同 ID')
        const source = await queryContractRecord(this.$api, id)
        if (request !== this.requestId) return
        const { values, company, code } = contractFormFromRecord(source)
        const record = { ...this.row[0], ...source, ...values, relativePerson: company, code }
        const [companies, locations, rooms] = await Promise.all([
          company ? loadContractEnterprises(this.$api).catch(() => null) : null,
          locationNames(this.$api).catch(() => null),
          values.roomId ? loadOfficeRooms(this.$api).catch(() => []) : []
        ])
        if (request !== this.requestId) return
        const row = contractListRow(record, companies, locations, new Map(rooms.map((room) => [room.id, room.name])))
        this.lease = { ...values, ...row, contactPhone: values.tenantPhone || row.contactPhone }
      } catch (error) {
        if (request === this.requestId) this.error = error?.head?.message || error?.message || '加载审批表失败'
      } finally {
        if (request === this.requestId) this.loading = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.lease-sheet {
  box-sizing: border-box;
  height: 100%;
  min-height: 100px;
  padding: 12px;
  overflow: auto;
  background: white;
  color: #303e53;
  font-size: 13px;
  line-height: 1.6;
  container-type: inline-size;
  h2 {
    margin: 0 0 12px;
    font-size: 16px;
    text-align: center;
  }
  dl,
  dt,
  dd {
    margin: 0;
  }
  .details {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-top: 1px solid #dfe5ed;
  }
  .pair {
    display: grid;
    grid-template-columns: minmax(94px, 125px) minmax(0, 1fr);
    overflow-wrap: anywhere;
    border: 1px solid #dfe5ed;
    border-top: none;
  }
  dt,
  .label,
  dd,
  .value {
    padding: 8px 10px;
  }
  dt,
  .label {
    display: flex;
    align-items: center;
    font-weight: 500;
    font-size: inherit;
    background: #f5f8fb;
  }
  .value {
    white-space: pre-wrap;
  }
  @container (max-width: 650px) {
    .details {
      grid-template-columns: 1fr;
    }
  }
}
</style>
