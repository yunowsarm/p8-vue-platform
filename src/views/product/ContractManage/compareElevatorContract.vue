<template>
  <section class="elevator-approval" aria-label="电梯协议审批">
    <contract-editor v-if="agreementId" :key="agreementId" contract-type="elevator" :row="[{ id: agreementId }]" read-only compare-with-template>
      <template #approval-summary="{ attributes, values, display }">
        <div class="agreement-summary">
          <dl>
            <div>
              <dt>协议编号</dt>
              <dd>{{ attributes.code }}</dd>
            </div>
            <div>
              <dt>租赁主合同编号</dt>
              <dd>{{ values.mainContractCode || '—' }}</dd>
            </div>
            <div>
              <dt>乙方公司</dt>
              <dd>{{ companyName(display('company'), attributes.company) }}</dd>
            </div>
            <div>
              <dt>租赁区域</dt>
              <dd>{{ display('elevatorLeaseArea') || '—' }}</dd>
            </div>
            <div>
              <dt>租赁时间</dt>
              <dd>{{ values.startDate || '—' }} 至 {{ values.endDate || '—' }}</dd>
            </div>
            <div>
              <dt>电梯年租金</dt>
              <dd>{{ display('elevatorAnnualRent') ? display('elevatorAnnualRent') + ' 元' : '—' }}</dd>
            </div>
          </dl>
          <p>
            <span />
            浅黄色标注的条款与原模板不同
          </p>
        </div>
      </template>
    </contract-editor>
    <el-empty v-else description="未找到电梯协议 ID" />
  </section>
</template>

<script>
import ContractEditor from './shared/ContractEditor.vue'
import { contractRecordId, recordField } from './shared/contractTemplate'

export default {
  name: 'CompareElevatorContract',
  components: { ContractEditor },
  props: {
    row: { type: Array, default: () => [] },
    elevatorContractId: { type: [String, Number], default: '' },
    businessKey: { type: [String, Number], default: '' },
    businessId: { type: [String, Number], default: '' },
    currEntityId: { type: [String, Number], default: '' },
    selectedApproval: { type: Object, default: () => ({}) },
    beforehandParams: { type: Object, default: () => ({}) }
  },
  computed: {
    agreementId() {
      const record = this.row[0] || {}
      return String(
        this.elevatorContractId ||
          this.beforehandParams?.elevatorContractId ||
          recordField(record, 'elevatorContractId') ||
          this.businessKey ||
          this.businessId ||
          this.selectedApproval?.businessKey ||
          this.currEntityId ||
          contractRecordId(record)
      ).trim()
    }
  },
  methods: {
    companyName(label, id) {
      return label && label !== id ? label : recordField(this.row[0] || {}, 'enterpriseFullname') || this.beforehandParams?.enterpriseFullname || '—'
    }
  }
}
</script>

<style lang="scss" scoped>
.elevator-approval {
  height: calc(100vh - 110px);
  max-height: 100%;
  padding: 8px 12px 16px;
  box-sizing: border-box;
  overflow: auto;
  > :first-child {
    height: 100%;
    min-height: 420px;
    margin: 0;
  }
  ::v-deep .list-main {
    padding: 0;
  }
}
.agreement-summary {
  padding: 10px 14px;
  border-bottom: 1px solid #ebeef5;
  font-size: 14px;
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 10px 16px;
    margin: 0;
  }
  dl > div {
    display: flex;
  }
  dt {
    flex: none;
    color: #606266;
  }
  dd {
    margin-left: 10px;
    overflow-wrap: anywhere;
  }
  p {
    margin: 10px 0 0;
    font-size: 12px;
    color: #606266;
  }
  span {
    display: inline-block;
    background: #fff8e1;
    border: 1px solid #eac967;
    width: 12px;
    height: 10px;
    margin-right: 6px;
  }
}
</style>
