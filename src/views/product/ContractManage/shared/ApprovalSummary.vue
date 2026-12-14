<template>
  <section>
    <h2>合同审批表</h2>
    <dl>
      <div v-for="[label, value] in fields" :key="label">
        <dt>{{ label }}</dt>
        <dd>{{ value === '' || value == null ? '—' : value }}</dd>
      </div>
    </dl>
  </section>
</template>

<script>
import { recordField } from './contractTemplate'
import { approvalValues } from './approvalFields'

function unit(value, suffix = '元') {
  return value == null || value === '' ? '—' : value + suffix
}

function isId(value) {
  return /^[a-f0-9]{32}$/i.test(String(value || '').trim())
}

function displayName(value) {
  return isId(value) ? '' : value
}

export default {
  name: 'ApprovalSummary',
  props: {
    lease: { type: Object, default: null },
    property: { type: Object, default: null },
    row: { type: Object, required: true }
  },
  data() {
    return { creatorName: '' }
  },
  computed: {
    creator() {
      const get = (key) => recordField(this.lease?.source || {}, key) || recordField(this.row, key)
      return get('createByName') || get('creatorName') || get('createUserName') || get('createBy') || get('creator') || ''
    },
    fields() {
      const l = this.lease?.values || {}
      const p = this.property?.values || {}
      const source = this.lease?.source || {}
      const get = (key) => recordField(source, key) ?? recordField(this.row, key)
      const fee = (key) => p[key] ?? recordField(this.property?.source || {}, key)
      const a = approvalValues(source, this.row)
      const price = (key, total) => fee(key) ?? (total !== '' && total != null && l.rentalArea > 0 ? Number((total / l.rentalArea).toFixed(4)) : null)
      const location = this.lease?.labels?.location?.length ? this.lease.labels.location : [l.building, l.region, l.floor]
      const rate = '元/㎡/月'
      const annual = p.totalElevator != null && p.totalElevator !== '' ? (p.totalElevator * 12).toFixed(2) : null
      return [
        ['报批部门', '招商中心'],
        ['合同类型', '租赁合同+物业合同'],
        ['经办人', displayName(this.creator) || this.creatorName],
        ['合同相对人名称', this.lease?.labels?.company || displayName(get('enterpriseFullname')) || displayName(this.lease?.company)],
        ['涉及金额', unit(get('contractAmount') ?? get('amount'))],
        ['日期', get('createTime')?.toString().slice(0, 10)],
        ['证件名称及号码', [get('certificateName'), get('certificateNumber') || get('creditCode')].filter(Boolean).join(' ')],
        ['联系方式', l.tenantPhone || p.tenantPhone],
        ['开户银行及账号', [get('bankName') || get('openingBank'), get('bankAccount')].filter(Boolean).join(' ')],
        ['合同版本', a.type],
        ['租赁类型', a.lease_type],
        ['渠道来源', a.channels],
        ['各部门审批时效', a.dep_approval_timeliness === '其他' && a.CONTENT1 ? '其他（' + a.CONTENT1 + '）' : a.dep_approval_timeliness],
        ['租赁地点', [...location, l.roomCode].map(displayName).filter(Boolean).join(' ')],
        ['租赁面积', unit(l.rentalArea, '㎡')],
        ['租赁时间', [l.startDate, l.endDate].filter(Boolean).join(' 至 ')],
        ['租期', unit(l.totalMonth, '个月')],
        ['付款周期', { 1: '月付', 3: '季付', 6: '半年付', 12: '年付' }[l.termType] || unit(l.termType, '个月')],
        ['租金单价', unit(l.rentPrice, rate)],
        ['每月租金', unit(l.totalRent)],
        ['租赁保证金', unit(l.rentalDeposit)],
        ['物业费单价', unit(price('propertyPrice', p.totalProperty), rate)],
        ['每月物业费', unit(p.totalProperty)],
        ['已付租赁保证金', unit(l.rentalDepositPaid)],
        ['排污费', unit(price('sewagePrice', p.totalSewage), rate)],
        ['排污保证金', unit(fee('sewageDeposit'))],
        ['预买电', unit(p.prepaidElectricity ?? l.prepaidElectricity)],
        ['免费车位', unit(l.freeParking ?? p.freeParking, '辆')],
        ['电梯费（月费折算）', unit(annual, '元/年')],
        ['免费用电容量', unit(l.electrical, 'kVA')]
      ]
    }
  },
  watch: {
    creator: {
      immediate: true,
      async handler(id) {
        this.creatorName = ''
        if (!isId(id)) return
        try {
          const response = await this.$api['reception.getUsername']({ id })
          const user = response?.data ?? response
          const name = typeof user === 'string' ? user : user?.username || user?.userName || user?.name
          if (this.creator === id) this.creatorName = displayName(name) || ''
        } catch {
          // 姓名查询失败时保留空值，避免展示用户 ID。
        }
      }
    }
  }
}
</script>

<style scoped>
section {
  background: white;
}
h2 {
  font-size: 16px;
  text-align: center;
  margin: 12px;
}
dl {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  background: #e4e7ed;
  padding: 1px;
  margin: 0;
}
div {
  display: flex;
  background: white;
  font-size: 13px;
  line-height: 20px;
}
dt,
dd {
  margin: 0;
  padding: 7px 10px;
}
dt {
  background: #f5f7fa;
  color: #606266;
  flex: 0 0 108px;
}
dd {
  overflow-wrap: anywhere;
  color: #303133;
}
@media (max-width: 960px) {
  dl {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  dl {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
