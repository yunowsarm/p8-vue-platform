<template>
  <list-layout :header-visible="false">
    <template #center>
      <div class="container" :class="{ 'comparison-only': compareWithTemplate }">
        <div v-if="!readOnly" class="draggable-group">
          <div class="draggable" :draggable="canEdit" @dragstart="startDrag" title="拖到正文中新增条款">文本输入框</div>
          <hint-button type="primary" :loading="saveAction === 'save'" :reason="editReason" @click="saveTemplate()">保存合同</hint-button>
          <hint-button type="primary" plain :loading="saveAction === 'close'" :reason="editReason" @click="saveTemplate(true)">保存并关闭</hint-button>
        </div>

        <el-drawer v-if="elevatorOpen" :visible.sync="elevatorOpen" title="电梯租赁协议" size="100%" custom-class="lease-list-editor" append-to-body :wrapper-closable="false">
          <elevator-contract :row="[savedElevator || savedLease]" @agreement-saved="rememberAgreement" @close="elevatorOpen = false" />
        </el-drawer>
        <section class="contract-preview" :aria-label="contractTitle + '正文'">
          <div class="template-header">
            <h2 class="template-title">{{ contractTitle }}</h2>
            <span v-if="!isElevator && readOnly && !compareWithTemplate && !loading && !loadError" class="template-premises-label">{{ premisesType === 'office' ? '办公室' : '厂房' }}</span>
            <el-radio-group
              v-if="!readOnly && !isElevator"
              class="template-premises"
              :value="premisesType"
              size="small"
              :disabled="isEditMode || saving || receptionDetailLoading || Boolean(boundPremisesType) || Boolean(copySource)"
              aria-label="房产类型"
              @input="changePremisesType">
              <el-radio-button label="factory">厂房</el-radio-button>
              <el-radio-button label="office">办公室</el-radio-button>
            </el-radio-group>
            <el-select
              v-if="showReceptionPicker"
              class="template-reception"
              :value="receptionId"
              size="small"
              :disabled="isEditMode || saving || loading"
              :loading="receptionOptionsLoading || receptionDetailLoading"
              placeholder="关联线索（可选）"
              aria-label="关联线索（可选）"
              clearable
              filterable
              @change="selectReception"
              @visible-change="loadReceptionOptions">
              <el-option v-for="option in receptionOptions" :key="option.value" :label="option.label" :value="option.value" :disabled="option.disabled" />
            </el-select>
            <hint-button
              v-if="isEditMode && !compareWithTemplate && !loading && !loadError"
              size="small"
              icon="el-icon-download"
              :loading="downloading"
              :reason="saving ? '正在保存合同' : downloading ? '正在下载合同' : ''"
              @click="downloadSaved">
              下载已保存版本
            </hint-button>
            <el-button v-if="savedLease && canEdit" size="small" @click="elevatorOpen = true">电梯租赁协议</el-button>
            <span v-if="receptionConflict" class="template-reception-conflict" role="status">{{ receptionConflict }}，已自动取消关联</span>
          </div>
          <el-alert v-if="loadError" :title="loadError" type="error" :closable="false">
            <el-button size="mini" type="text" @click="loadContract">重新加载</el-button>
          </el-alert>
          <slot v-if="!loading && !loadError" name="approval-summary" :attributes="contractAttribute" :values="values" :display="displayFieldValue" />
          <ul v-loading="loading" ref="preview" class="drop-list" :tabindex="compareWithTemplate ? 0 : undefined" @drop.prevent="drop" @dragover.prevent="onDragOver" @dragleave="onDragLeave">
            <li
              v-for="(clause, index) in clauses"
              :key="clause.item.renderKey"
              class="drop-item"
              :class="{ 'insert-before': dragInsertIndex === index }"
              @click="selectClause(clause.item)"
              @dblclick="editClause(clause.item)">
              <textarea
                v-if="editingClause === clause.item"
                ref="clauseEditor"
                v-model="clause.item.content"
                class="clause-editor"
                :class="{ modified: clause.modified }"
                aria-label="条款原文"
                @blur="editingClause = null"
                @keydown.esc.prevent="editingClause = null" />
              <div v-else class="clause" :class="[{ modified: clause.modified }, 'clause-type-' + clause.item.type]" :title="clause.modified && compareWithTemplate ? '与原模板不同' : undefined">
                <template v-for="(part, partIndex) in clause.parts">
                  <template v-if="part.field">
                    <span
                      v-if="readOnly || isDerived(part.field)"
                      :key="partIndex"
                      class="calculated-field"
                      :class="{ 'field-highlight': isHighlighted(part.field) }"
                      :data-contract-field="part.field">
                      {{ displayFieldValue(part.field, '\u00a0') }}
                    </span>
                    <contract-inline-field
                      v-else
                      :key="partIndex"
                      :data-contract-field="part.field"
                      :label="fieldDefinitions[part.field].label"
                      :value="fieldValue(part.field)"
                      :options="fieldOptions(part.field)"
                      :highlighted="isHighlighted(part.field)"
                      :disabled="!canEdit || (isEditMode && part.field === 'code') || isBoundField(part.field)"
                      @input="updateField(part.field, $event)"
                      @focus="highlightFields([part.field])" />
                  </template>
                  <span v-else :key="partIndex">{{ part.text }}</span>
                </template>
              </div>
            </li>
            <li v-if="dragInsertIndex === items.length" class="insert-marker"></li>
          </ul>
        </section>

        <aside v-if="readOnly && !compareWithTemplate && !loading && !loadError" class="prop-panel readonly-properties" aria-label="合同属性">
          <h3>合同属性</h3>
          <dl>
            <div v-for="field in readOnlyFields" :key="field.key" class="readonly-property">
              <dt>{{ field.label }}</dt>
              <dd>
                {{ field.value === '' ? '—' : field.value }}
                <span v-if="field.unit && field.value !== ''">{{ field.unit }}</span>
              </dd>
            </div>
          </dl>
        </aside>

        <div v-if="!readOnly" class="prop-panel">
          <el-tabs v-model="activeName" @input="highlightFields([])">
            <el-tab-pane label="文本属性" name="first">
              <el-form v-if="selected" :disabled="!canEdit" label-width="80px">
                <el-form-item label="文本内容">
                  <el-input v-model="selected.content" type="textarea" :autosize="{ minRows: 2, maxRows: 8 }" />
                </el-form-item>
                <el-form-item label="文本类型">
                  <el-select v-model="selected.type" class="full-width" placeholder="请选择文本类型">
                    <el-option label="章节标题" :value="0" />
                    <el-option label="正文" :value="1" />
                    <el-option label="居中标题" :value="2" />
                    <el-option label="签章分隔段落" :value="3" />
                  </el-select>
                </el-form-item>
                <hint-button size="small" :reason="editReason" @click="removeItem">文本删除</hint-button>
              </el-form>
              <p v-else class="select-hint">点击左侧条款可编辑文本属性</p>
            </el-tab-pane>
            <el-tab-pane label="合同属性" name="second">
              <el-form class="contract-form" :model="contractAttribute" label-width="140px" size="medium" :disabled="!canEdit">
                <template v-for="key in attributeKeys">
                  <el-form-item v-if="key === 'code'" :key="key" label="合同编号" for="contract-attribute-code" required>
                    <el-input
                      id="contract-attribute-code"
                      :value="contractAttribute.code"
                      placeholder="请输入合同编号"
                      maxlength="32"
                      clearable
                      :disabled="isEditMode"
                      @input="updateField('code', $event)"
                      @focus="locateFields(['code'])" />
                  </el-form-item>
                  <el-form-item v-else-if="key === 'company'" :key="key" label="乙方公司" for="contract-attribute-company" :required="!isEditMode && !isElevator">
                    <el-select
                      id="contract-attribute-company"
                      :value="contractAttribute.company"
                      placeholder="请选择乙方公司"
                      class="full-width"
                      :disabled="isBoundField('company')"
                      clearable
                      filterable
                      @input="updateField('company', $event)"
                      @focus="locateFields(['company'])">
                      <el-option v-for="company in companyList" :key="company.value" :label="company.label" :value="company.value" />
                    </el-select>
                  </el-form-item>
                  <el-form-item v-else-if="key === 'location'" :key="key" :label="premisesType === 'office' ? '租赁区域' : '租赁位置'">
                    <el-cascader
                      :value="locationPath"
                      :options="locationTree"
                      :props="cascaderProps"
                      :show-all-levels="premisesType !== 'office'"
                      :placeholder="premisesType === 'office' ? '请选择区域' : '请选择楼栋、区域或楼层'"
                      class="full-width"
                      clearable
                      filterable
                      @input="updateLocation"
                      @focus="locateFields(locationFields)" />
                  </el-form-item>
                  <el-form-item
                    v-else-if="premisesType === 'office' && (key === 'buildingNumber' || key === 'roomId')"
                    :key="key"
                    :label="fieldDefinitions[key].label"
                    :for="'contract-attribute-' + key">
                    <el-select
                      :id="'contract-attribute-' + key"
                      :value="fieldValue(key)"
                      :loading="key === 'roomId' && roomsLoading"
                      :placeholder="'请选择' + fieldDefinitions[key].label"
                      class="full-width"
                      filterable
                      clearable
                      @focus="locateFields([key])"
                      @visible-change="key === 'roomId' && loadRooms($event)"
                      @input="updateField(key, $event)">
                      <el-option v-for="option in fieldOptions(key)" :key="option.value" :value="option.value" :label="option.label" />
                    </el-select>
                  </el-form-item>
                  <el-form-item v-else :key="key" :label="fieldDefinitions[key].label" :for="'contract-attribute-' + key" :required="key === 'mainContractCode' || fieldDefinitions[key].required">
                    <el-date-picker
                      v-if="fieldDefinitions[key].type === 'date'"
                      :id="'contract-attribute-' + key"
                      :value="fieldValue(key)"
                      :readonly="isBoundField(key) || isDerived(key)"
                      type="date"
                      value-format="yyyy-MM-dd"
                      :placeholder="'请选择' + fieldDefinitions[key].label"
                      class="full-width"
                      clearable
                      @input="updateField(key, $event)"
                      @focus="locateFields([key])" />
                    <el-input
                      v-else
                      :id="'contract-attribute-' + key"
                      :value="fieldValue(key)"
                      :disabled="isBoundField(key)"
                      :readonly="isDerived(key)"
                      :placeholder="key === 'freeParking' && values.unitArea ? '按租赁面积计算' : '请输入' + fieldDefinitions[key].label"
                      @input="updateField(key, $event)"
                      @focus="locateFields([key])">
                      <template v-if="fieldDefinitions[key].unit" slot="append">{{ fieldDefinitions[key].unit }}</template>
                    </el-input>
                  </el-form-item>
                </template>
              </el-form>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
    </template>
  </list-layout>
</template>

<script>
import HintButton from './HintButton.vue'
import { P8ListLayout as ListLayout } from 'p8-components-ui'
import moment from 'moment'
import { normalizeLead } from '@/views/components/intentionInquiry/analysisData'
import { saveAs } from 'file-saver'
import { loadContractEnterprises } from './contractEnterprise'
import { downloadContract } from './contractDownload'
import ContractInlineField from './ContractInlineField.vue'
import { compareClauseOrder, insertClauseOrder, normalizeClauseIndex } from './clauseOrder'
import { loadContractLocationTree, loadOfficeBuildingList, loadOfficeRooms, officeBuildingNumber } from './contractLocation'
import {
  AMOUNT_SOURCE,
  FIELD_DEFINITIONS,
  TEMPLATE_KINDS,
  amountInChinese,
  buildValueList,
  contractFormFromRecord,
  contractRecordId,
  normalizeTemplateDefaults,
  propertyContractLink,
  queryContractRecord,
  recordField,
  splitClause
} from './contractTemplate'

const signParts = ['signYear', 'signMonth', 'signDay']
const signers = ['lessorSigner', 'lesseeSigner', 'elevatorLessorSigner', 'elevatorLesseeSigner']
const attributeKey = (field) => (signParts.includes(field) ? 'signDate' : AMOUNT_SOURCE[field] || field)

function floorLabel(floor) {
  const digits = '零一二三四五六七八九'
  for (const value of [floor?.NAME, floor?.CODE]) {
    const text = String(value || '').trim()
    const chinese = text.match(/([一二三四五六七八九十]+)[楼层]?$/)
    if (chinese) return chinese[1] + '层'
    const match = text.match(/(?:^|[-－])0*(\d{1,2})(?:层|楼|F)?$/i)
    if (!match || !Number(match[1])) continue
    const n = Number(match[1])
    if (n < 10) return digits[n] + '层'
    return (n >= 20 ? digits[Math.floor(n / 10)] : '') + '十' + (n % 10 ? digits[n % 10] : '') + '层'
  }
  return ''
}

const elevatorFields = [
  'mainContractCode',
  'building',
  'region',
  'floor',
  'rentalArea',
  'startDate',
  'endDate',
  'totalMonth',
  'elevatorType',
  'elevatorCount',
  'elevatorStops',
  'elevatorLoad',
  'elevatorPrice',
  'elevatorFirstStartDate',
  'elevatorFirstEndDate',
  'elevatorFirstMonths',
  'tenantAddress',
  'tenantPhone',
  'elevatorLessorSigner',
  'elevatorLesseeSigner',
  'elevatorLeaseArea',
  'elevatorAnnualRent'
]
const matchesType = (kind, type) => (kind === 'elevator_lease' ? type === 'elevator' : kind.endsWith('_' + type))
const LEASE_RECEPTION_CONFLICT = '该线索已签约或已关联租赁合同'
const LEASE_RECEPTION_STORAGE_PREFIX = 'park:created-lease:'
const createdLeaseReceptions = new Set()
const pendingLeaseReceptions = new Set()
const locationFields = ['building', 'region', 'floor']
const receptionLeaseFields = ['rentalArea', 'startDate', 'endDate', 'rentPrice', 'totalRent', 'termType', 'electrical']
const receptionPremisesFields = {
  factory: [...locationFields, 'rStartDate', 'rEndDate', 'capacity', 'rentalFee'],
  office: ['region', 'roomId', 'tenantAddress', 'tenantPhone']
}
const leaseCalculationFields = ['rentPrice', 'totalRent', 'includingVat', 'capacity', 'rentalFee', 'electrical', 'unitArea', 'freeParking']
const feeFields = ['propertyPrice', 'totalProperty', 'sewagePrice', 'totalSewage', 'sewageDeposit']
const areaCalculations = [
  ['totalRent', 'rentPrice'],
  ['electrical', 'capacity'],
  ['totalProperty', 'propertyPrice'],
  ['totalSewage', 'sewagePrice']
]
const inheritedFields = [...locationFields, 'roomId', 'rentalArea', 'startDate', 'endDate', 'totalMonth']
const propertyValueFields = [
  'mainContractCode',
  'mainContractSignDate',
  'signDate',
  'rentalArea',
  'startDate',
  'endDate',
  'totalMonth',
  'region',
  'totalProperty',
  'totalSewage',
  'prepaidElectricity',
  'tenantAddress',
  'tenantPhone',
  'tenantPostcode'
]

class LeaseReceptionConflict extends Error {
  constructor(message = LEASE_RECEPTION_CONFLICT) {
    super(message)
  }
}

function hasCreatedLease(receptionId) {
  if (createdLeaseReceptions.has(receptionId)) return true
  try {
    return window.sessionStorage.getItem(LEASE_RECEPTION_STORAGE_PREFIX + receptionId) === '1'
  } catch {
    return false
  }
}

function rememberCreatedLease(receptionId) {
  createdLeaseReceptions.add(receptionId)
  try {
    window.sessionStorage.setItem(LEASE_RECEPTION_STORAGE_PREFIX + receptionId, '1')
  } catch {
    // 存储不可用时，当前页面仍通过内存记录拦截重复创建。
  }
}

export default {
  name: 'ContractEditor',
  components: { HintButton, ListLayout, ContractInlineField, ElevatorContract: () => import('../elevatorContract/index.vue') },
  props: {
    row: {
      type: Array,
      default: () => []
    },
    contractType: {
      type: String,
      default: 'lease',
      validator: (type) => ['lease', 'property', 'elevator'].includes(type)
    },
    parentLease: { type: Object, default: null },
    copySource: { type: Object, default: null },
    businessType: { type: String, default: '' },
    readOnly: Boolean,
    compareWithTemplate: Boolean
  },
  data() {
    return {
      items: [],
      nextRenderKey: 0,
      selected: null,
      editingClause: null,
      dragInsertIndex: null,
      activeName: 'second',
      highlightedFields: [],
      fieldDefinitions: FIELD_DEFINITIONS,
      locationFields,
      contractAttribute: { code: '', company: '' },
      values: {},
      templateKind: this.contractType === 'elevator' ? 'elevator_lease' : 'factory_' + this.contractType,
      boundLease: null,
      mainCodeLocked: false,
      downloading: false,
      savedLease: null,
      editingId: '',
      sourceCode: '',
      elevatorOpen: false,
      savedElevator: null,
      requestId: 0,
      loading: false,
      saveAction: '',
      loadError: '',
      isEditMode: Boolean(this.row.length),
      receptionId: '',
      receptionConflict: '',
      receptionOptions: null,
      receptionOptionsLoading: false,
      receptionDetailLoading: false,
      receptionRequestId: 0,
      receptionFill: [],
      companyList: [],
      floorTreeData: [],
      officeBuildings: null,
      rooms: null,
      roomsLoading: false,
      cascaderProps: { value: 'ID', label: 'NAME', children: 'children', checkStrictly: true }
    }
  },
  computed: {
    premisesType() {
      return this.templateKind.split('_')[0]
    },
    boundPremisesType() {
      return this.boundLease ? this.boundLease.templateKind.split('_')[0] : ''
    },
    saving() {
      return Boolean(this.saveAction)
    },
    editReason() {
      if (this.canEdit) return ''
      if (this.readOnly) return '合同处于只读状态'
      if (this.saving) return '正在保存合同'
      if (this.loadError) return '合同加载失败，请重新加载'
      return '正在加载合同信息'
    },
    canEdit() {
      return !this.readOnly && !this.loading && !this.saving && !this.receptionDetailLoading && !this.loadError
    },
    isElevator() {
      return this.contractType === 'elevator'
    },
    contractTitle() {
      return this.isElevator ? '电梯租赁协议' : this.contractType === 'property' ? '物业合同' : '租赁合同'
    },
    elevatorArea() {
      const path = this.findLocationPath('floor', this.values.floor)
      if (!path) return this.values.floor ? this.values.elevatorLeaseArea || '' : ''
      const [building, region, floor] = path
      const number = building.NAME?.match(/\d+/)?.[0] || building.CODE || building.NAME || ''
      return [
        number +
          String(region.NAME || '')
            .replace(/^.*号楼/, '')
            .replace(/区$/, ''),
        floorLabel(floor) || floor.NAME
      ].join(' ')
    },
    showReceptionPicker() {
      return !this.copySource && !this.readOnly && this.contractType === 'lease' && (!this.isEditMode || (!this.row.length && Boolean(this.receptionId)))
    },
    receptionFields() {
      return [...receptionLeaseFields, ...receptionPremisesFields[this.premisesType]]
    },
    clauses() {
      return this.items.map((item) => {
        const { originalClause } = item
        const modified = originalClause
          ? originalClause.modified || item.content !== originalClause.content || String(item.type) !== originalClause.type
          : originalClause === null || String(item.status) === '1'
        return { item, parts: splitClause(item.content), modified }
      })
    },
    fields() {
      const fields = new Set()
      this.clauses.forEach(({ parts }) => {
        parts.forEach(({ field }) => {
          if (field === 'elevatorLeaseArea' && this.isElevator) fields.add('floor')
          if (field) fields.add(attributeKey(field))
          if (AMOUNT_SOURCE[field]) fields.add(field)
        })
      })
      if (this.contractType === 'lease' && (this.receptionId || this.copySource)) {
        this.receptionFields.forEach((key) => {
          if (Object.prototype.hasOwnProperty.call(this.values, key)) fields.add(key)
        })
      }
      if (this.isElevator) return [...new Set([...fields, ...elevatorFields])]
      fields.add('signDate')
      fields.add('rentalArea')
      if (this.premisesType === 'factory') locationFields.forEach((key) => fields.add(key))
      if (this.premisesType === 'office') {
        fields.add('buildingNumber')
        fields.add('region')
        fields.add('roomId')
      }
      if (this.contractType === 'lease') {
        if (this.premisesType === 'office') {
          fields.add('rentalDepositPaid')
          fields.add('rentalDepositBalance')
        }
        leaseCalculationFields.forEach((key) => fields.add(key))
        feeFields.forEach((key) => fields.delete(key))
        fields.delete('propertyCHN')
        fields.delete('sewageCHN')
      } else {
        propertyValueFields.forEach((key) => fields.add(key))
        feeFields.forEach((key) => fields.add(key))
        if (this.premisesType === 'office') {
          fields.add('totalElevator')
        }
      }
      return [...fields]
    },
    attributeKeys() {
      // 同一占位符只显示一次，楼栋、区域和楼层共用一个级联选择器。
      const keys = new Set()
      for (const field of [...this.fields, 'code', 'company']) {
        if (!FIELD_DEFINITIONS[field] || signers.includes(field)) continue
        keys.add(locationFields.includes(field) ? 'location' : field)
      }
      return [...keys]
    },
    formFields() {
      return this.attributeKeys.filter((key) => !['code', 'company', 'location'].includes(key)).map((key) => ({ key, ...FIELD_DEFINITIONS[key] }))
    },
    readOnlyFields() {
      return this.attributeKeys.map((key) => {
        if (key === 'location') {
          const value = locationFields
            .filter((field) => this.fields.includes(field))
            .map((field) => this.displayFieldValue(field))
            .filter(Boolean)
            .join(' / ')
          return { key, label: this.premisesType === 'office' ? '租赁区域' : '租赁位置', value }
        }
        return { key, ...FIELD_DEFINITIONS[key], value: this.displayFieldValue(key) }
      })
    },
    buildingNumberOptions() {
      return (this.officeBuildings || [])
        .map((building) => ({ value: building.ID, label: officeBuildingNumber(building) || building.NAME }))
        .sort((a, b) => String(a.label).localeCompare(b.label, 'zh-CN', { numeric: true }))
    },
    selectedOfficeBuilding() {
      const value = String(this.values.buildingNumber ?? '').trim()
      if (!value) return null
      const selected = this.buildingNumberOptions.find((option) => option.value === value)
      if (selected) return selected
      const matches = this.buildingNumberOptions.filter((option) => option.label === value)
      return matches.length === 1 ? matches[0] : null
    },
    roomOptions() {
      const regions = this.officeRegions.filter((region) => !this.values.region || region.ID === this.values.region)
      const floors = new Set(regions.flatMap((region) => [region.ID, ...(region.children || []).map((floor) => floor.ID)]))
      const options = new Map()
      for (const room of this.rooms || []) {
        if (floors.has(room.floorId)) options.set(room.id, { value: room.id, label: room.name })
      }
      return [...options.values()].sort((a, b) => a.label.localeCompare(b.label, 'zh-CN', { numeric: true }))
    },
    officeRegions() {
      const id = this.selectedOfficeBuilding?.value
      return this.floorTreeData.find((building) => building.ID === id)?.children || []
    },
    locationTree() {
      if (this.premisesType !== 'office') return this.floorTreeData
      return this.officeRegions.map(({ ID, NAME }) => ({ ID, NAME }))
    },
    locationPath() {
      if (this.premisesType === 'office') return this.values.region ? [this.values.region] : []
      const path = this.findLocationPath('floor', this.values.floor) || this.findLocationPath('region', this.values.region) || this.findLocationPath('building', this.values.building)
      return path ? path.map(({ ID }) => ID) : []
    }
  },
  watch: {
    premisesType(type) {
      if (type === 'office') {
        this.loadRooms(true)
        this.loadOfficeBuildings()
      }
    }
  },
  mounted() {
    this.loadContract()
    if (!this.readOnly || this.row.length === 1) {
      this._floorLoading = this.getFloorData()
      this._enterpriseLoading = this.getEnterpriseData()
    }
    const route = this.$route
    const receptionId = route?.query?.receptionId
    if (this.showReceptionPicker && route?.path === '/zulinhetongguanli' && typeof receptionId === 'string' && receptionId.trim()) {
      this.selectReception(receptionId)
    }
  },
  beforeDestroy() {
    this.receptionRequestId++
    this.receptionOptionsLoading = false
  },
  methods: {
    async loadRooms(visible) {
      if (!visible || this.rooms || this.roomsLoading) return
      this.roomsLoading = true
      try {
        this.rooms = await loadOfficeRooms(this.$api)
      } catch (error) {
        this.$message.error(this.requestError(error, '房间列表加载失败，请重新打开下拉框重试'))
      } finally {
        this.roomsLoading = false
      }
    },
    loadContract() {
      if (this.readOnly && (this.row.length !== 1 || !this.row[0])) {
        this.loadError = '请选择一份合同查看'
        return
      }
      if (this.isEditMode || this.copySource) return this.loadSavedContract()
      if (this.parentLease && !this.boundLease) return this.loadParentLease()
      return this.switchTemplate(this.templateKind)
    },
    loadReceptionOptions(visible) {
      if (!visible || this.receptionOptions) return
      if (!this._receptionOptionsRequest) {
        this.receptionOptionsLoading = true
        this._receptionOptionsRequest = this.fetchReceptionOptions().finally(() => {
          this.receptionOptionsLoading = false
          this._receptionOptionsRequest = null
        })
      }
      return this._receptionOptionsRequest
    },
    async fetchReceptionOptions() {
      try {
        const response = await this.$api['reception.listSelectable']({ viewType: 0 })
        if (!this.receptionOptionsLoading) return
        const result = response?.result ?? response?.data?.result ?? response?.data ?? response
        const leads = Array.isArray(result) ? result : result?.records ?? result?.list ?? result?.rows
        if (!Array.isArray(leads)) throw new Error('可关联线索列表格式异常，请重新打开下拉框重试')

        const options = new Map()
        leads.forEach((lead) => {
          if (lead?.id == null || lead.id === '') return
          const value = String(lead.id)
          if (options.has(value)) return
          const label = lead.enterprise || value
          const disabled = Boolean(lead.leaseContractId || hasCreatedLease(value) || normalizeLead(lead).stage === 'CONTRACT_SIGNED')
          options.set(value, { value, label: disabled ? label + '（已有关联合同）' : label, disabled })
        })
        this.receptionOptions = [...options.values()]
      } catch (error) {
        if (this.receptionOptionsLoading) this.$message.error(this.requestError(error, '关联线索列表加载失败，请重新打开下拉框重试'))
      }
    },
    async selectReception(value) {
      const id = String(value ?? '').trim()
      const requestId = ++this.receptionRequestId
      this.restoreReceptionValues()
      this.receptionId = ''
      this.receptionConflict = ''
      this.receptionDetailLoading = Boolean(id)
      if (!id) return
      try {
        await this.loadReceptionOptions(true)
        if (requestId !== this.receptionRequestId || !this.receptionOptions) return
        const option = this.receptionOptions.find((item) => item.value === id)
        if (!option) throw new LeaseReceptionConflict('该线索不在可选列表中')
        if (option.disabled) throw new LeaseReceptionConflict()
        const { reception, latestRecord } = await this.getAvailableReception(id)
        if (requestId !== this.receptionRequestId) return
        const enterpriseLoaded = await this._enterpriseLoading
        if (requestId !== this.receptionRequestId) return

        const kind = latestRecord?.premisesType + '_lease'
        if (matchesType(kind, 'lease') && TEMPLATE_KINDS.includes(kind) && kind !== this.templateKind) {
          await this.switchTemplate(kind, this.contractAttribute.code)
        } else {
          await this._templateLoading
        }
        if (requestId !== this.receptionRequestId) return
        if (this.loadError) throw new Error(this.loadError)

        this.applyReceptionValues(reception, latestRecord, enterpriseLoaded)
        this.receptionId = id
        this.activeName = 'second'
      } catch (error) {
        if (requestId !== this.receptionRequestId) return
        if (error instanceof LeaseReceptionConflict) {
          this.receptionConflict = error.message
        } else {
          this.$message.error(this.requestError(error, '关联线索详情加载失败，请重新选择'))
        }
      } finally {
        if (requestId === this.receptionRequestId) this.receptionDetailLoading = false
      }
    },
    async getAvailableReception(id) {
      if (hasCreatedLease(id)) throw new LeaseReceptionConflict()
      const response = await this.$api['reception.queryByIdWithLatestRecord']({ id })
      const detail = response?.result ?? response?.data?.result ?? response?.data ?? response
      const { reception, latestRecord } = detail || {}
      if (!reception || String(reception.id ?? id) !== id) throw new Error('未找到对应线索')

      const leaseContractId = detail.leaseContractId ?? reception.leaseContractId
      if (hasCreatedLease(id) || latestRecord?.leadStatus === 'CONTRACT_SIGNED' || leaseContractId) throw new LeaseReceptionConflict()
      return { reception, latestRecord }
    },
    async saveNewReceptionLease(payload) {
      const { receptionId } = payload
      if (pendingLeaseReceptions.has(receptionId)) throw new Error('该线索的租赁合同正在保存，请稍后重试')
      pendingLeaseReceptions.add(receptionId)
      try {
        await this.getAvailableReception(receptionId)
        const available = await this.$api['baseData.checkReceptionId']({ receptionId })
        if (available === false) throw new LeaseReceptionConflict()
        if (available !== true) throw new Error('线索关联检查失败，请稍后重试')
        const saved = await this.$api['baseData.buildTemplate'](payload)
        if (saved === true) rememberCreatedLease(receptionId)
        return saved
      } finally {
        pendingLeaseReceptions.delete(receptionId)
      }
    },
    applyReceptionValues(reception, latestRecord, enterpriseLoaded) {
      const { values: leadValues } = contractFormFromRecord(latestRecord || {})
      if (!leadValues.tenantPhone && reception.contactPhone != null) leadValues.tenantPhone = String(reception.contactPhone)

      const keys = this.receptionFields.filter((key) => leadValues[key] != null && leadValues[key] !== '')
      const previousValues = { ...this.values }
      keys.forEach((key) => this.$set(this.values, key, leadValues[key]))
      keys.forEach((key) => this.updateCalculatedFields(key))
      // 已采集的合计值优先于根据单价或供电容量推算的值。
      keys.forEach((key) => this.$set(this.values, key, leadValues[key]))
      if (keys.includes('totalRent')) this.updateCalculatedFields('totalRent')
      this.receptionFill = Object.keys(this.values)
        .filter((key) => this.values[key] !== previousValues[key])
        .map((key) => ({ target: this.values, key, previous: previousValues[key], imported: this.values[key] }))

      const name = String(reception.enterprise ?? '').trim()
      const matches = name && enterpriseLoaded !== false ? this.companyList.filter(({ label }) => String(label ?? '').trim() === name) : []
      if (matches.length === 1 && this.contractAttribute.company !== matches[0].value) {
        const company = matches[0].value
        this.receptionFill.push({ target: this.contractAttribute, key: 'company', previous: this.contractAttribute.company, imported: company })
        this.contractAttribute.company = company
      }
      if (name && matches.length !== 1) this.$message.warning('企业目录中未找到唯一匹配的乙方公司，请手动选择')
    },
    restoreReceptionValues() {
      const unchanged = this.receptionFill.filter(({ target, key, imported }) => target[key] === imported)
      unchanged.forEach(({ target, key, previous }) => {
        if (previous === undefined) this.$delete(target, key)
        else this.$set(target, key, previous)
      })
      unchanged.forEach(({ target, key, recalculateFrom }) => {
        if (recalculateFrom) this.updateCalculatedFields(recalculateFrom, target, key)
      })
      this.receptionFill = []
    },
    changePremisesType(type) {
      if (type === this.premisesType) return
      this.receptionId = ''
      this.receptionConflict = ''
      this.receptionFill = []
      return this.switchTemplate(type + '_' + this.contractType)
    },
    requestError(error, fallback) {
      return error?.head?.message || error?.response?.data?.head?.message || error?.message || fallback
    },
    ensureClauses(items) {
      if (!Array.isArray(items) || !items.length) throw new Error('合同模板没有条款')
      return [...items].sort(compareClauseOrder).map((item) => ({ ...item, index: normalizeClauseIndex(item.index), renderKey: this.nextRenderKey++ }))
    },
    withOriginalClauses(items, templateByIndex = null) {
      return items.map((item) => {
        const original = templateByIndex ? templateByIndex.get(item.index) : item
        const originalClause = original ? { content: original.content, type: String(original.type), modified: !templateByIndex && String(item.status) === '1' } : null
        return { ...item, originalClause }
      })
    },
    async loadOriginalClauses(templateKind) {
      try {
        const items = await this.$api['baseData.getTemplate']({ templateKind })
        if (Array.isArray(items) && items.length) return new Map(items.map((item) => [normalizeClauseIndex(item.index), item]))
      } catch {
        // Saved clauses can still be edited when the original template is unavailable.
      }
      return null
    },
    async getContractForm(record) {
      const form = contractFormFromRecord(record)
      const id = contractRecordId(record)
      if (!id) return { ...form, propertyLink: propertyContractLink(record) }
      const detailRecord = await queryContractRecord(this.$api, id)
      const detail = contractFormFromRecord(detailRecord)
      return {
        id,
        source: detailRecord,
        code: detail.code || form.code,
        company: detail.company || form.company,
        templateKind: detail.templateKind || form.templateKind,
        receptionId: detail.receptionId ?? form.receptionId,
        values: { ...form.values, ...detail.values },
        propertyLink: propertyContractLink(detailRecord)
      }
    },
    async getSavedContractForm(record) {
      if (this.contractType !== 'property') return this.getContractForm(record)

      const selected = contractFormFromRecord(record)
      if (selected.templateKind.endsWith('_property')) return this.getContractForm(record)

      const { id, exists } = propertyContractLink(record)
      if (id) {
        const property = await this.getContractForm({ id })
        if (selected.code && property.values.mainContractCode?.trim() !== selected.code.trim()) throw new Error('关联物业合同与当前租赁合同不匹配')
        return { ...property, parentLease: selected }
      }

      if (exists === false) throw new Error('该租赁合同尚未绑定物业合同')
      if (exists || selected.templateKind.endsWith('_lease')) throw new Error('租赁合同报表未返回关联物业合同 ID')
      return this.getContractForm(record)
    },
    rememberAgreement(record) {
      this.savedElevator = record
      this.$emit('save-success')
    },
    async loadParentLease() {
      this.loading = true
      this.loadError = ''
      try {
        if (!this.parentLease) throw new Error('请从租赁合同列表选择一份要绑定的主合同')
        const lease = await this.getContractForm(this.parentLease)
        if (this.isElevator && lease.templateKind === 'elevator_lease') {
          this.isEditMode = true
          await this.loadSavedContract(lease)
          return
        }
        if (lease.templateKind && !matchesType(lease.templateKind, 'lease')) throw new Error('请选择租赁合同作为主合同')
        if (!lease.code.trim() || (!this.isElevator && !lease.company)) throw new Error('主合同缺少合同编号或乙方公司，无法绑定')
        this.boundLease = lease
      } catch (error) {
        this.loadError = this.requestError(error, '加载租赁主合同失败')
        return
      } finally {
        this.loading = false
      }
      return this.switchTemplate(this.isElevator ? 'elevator_lease' : (this.boundPremisesType || 'factory') + '_property')
    },
    isBoundField(field) {
      if (field === 'mainContractCode') return this.mainCodeLocked || Boolean(this.boundLease)
      if (this.isElevator && this.isEditMode && field === 'company') return true
      return Boolean(this.boundLease && (field === 'company' || (field === 'mainContractSignDate' && this.boundLease.values.signDate)))
    },
    switchTemplate(kind, defaultCode = '') {
      if (this.readOnly || this.isEditMode || this.saving || !TEMPLATE_KINDS.includes(kind) || !matchesType(kind, this.contractType)) return
      if (!this.isElevator && this.boundPremisesType && !kind.startsWith(this.boundPremisesType + '_')) return
      this._templateLoading = this.loadTemplateDraft(kind, defaultCode)
      return this._templateLoading
    },
    async loadTemplateDraft(kind, defaultCode) {
      const requestId = ++this.requestId
      this.templateKind = kind
      this.selected = null
      this.editingClause = null
      this.dragInsertIndex = null
      this.highlightFields([])
      this.loadError = ''
      this.loading = true
      this.items = []
      this.contractAttribute = { code: '', company: '' }
      this.values = {}
      try {
        const [items, defaults] = await Promise.all([this.$api['baseData.getTemplate']({ templateKind: kind }), this.$api['baseData.getTemplateFieldDefaults']({ templateKind: kind })])
        if (requestId !== this.requestId) return
        const values = normalizeTemplateDefaults(defaults)
        if (this.boundLease) {
          values.mainContractCode = this.boundLease.code
          if (!this.isElevator && this.boundLease.values.signDate) values.mainContractSignDate = this.boundLease.values.signDate
          const keys = [...inheritedFields, 'tenantAddress', 'tenantPhone']
          if (kind === 'office_property') keys.push('buildingNumber')
          keys.forEach((field) => {
            if (this.boundLease.values[field] != null) values[field] = this.boundLease.values[field]
          })
        }
        if (this.isElevator) {
          await this._floorLoading
          if (requestId !== this.requestId) return
          if (this.boundPremisesType === 'office' && !this.findLocationPath('floor', values.floor)) {
            const roomId = values.roomId || recordField(this.parentLease || {}, 'roomId')
            if (roomId) await this.loadRooms(true)
            if (requestId !== this.requestId) return
            const room = this.rooms?.find(({ id }) => id === String(roomId).trim())
            const path = this.officeRoomPath(values.region, room)
            if (path) {
              locationFields.forEach((key, index) => {
                values[key] = path[index].ID
              })
            } else {
              this.$message.warning('未匹配到办公室房间所属楼层，请手动选择租赁位置')
            }
          }
          values.elevatorStops = this.stopForFloor(values.floor)
        }
        this.items = this.withOriginalClauses(this.ensureClauses(items))
        this.contractAttribute = { code: defaultCode, company: this.boundLease?.company || '' }
        this.mainCodeLocked = this.contractType !== 'lease' && Boolean(values.mainContractCode?.trim())
        this.values = values
        if (this.isElevator && (values.elevatorFirstStartDate || values.elevatorFirstEndDate)) this.updateFirstMonths(values)
        this.fillMissingTotals()
        if (this.$refs.preview) this.$refs.preview.scrollTop = 0
      } catch (error) {
        if (requestId === this.requestId) this.loadError = this.requestError(error, '加载合同模板失败')
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    },
    resolveLeaseLabels({ labels, company, values }) {
      if (values.roomId) {
        this.loadRooms(true).then(() => {
          labels.room = this.rooms?.find(({ id }) => id === values.roomId)?.name || ''
        })
      }
      this._enterpriseLoading.then(() => {
        labels.company = this.companyList.find((option) => option.value === company)?.label || ''
      })
      this._floorLoading.then(() => {
        const names = new Map()
        const collect = (nodes) => {
          nodes.forEach((node) => {
            names.set(node.ID, node.NAME)
            if (node.children) collect(node.children)
          })
        }
        collect(this.floorTreeData)
        labels.location = locationFields.map((key) => names.get(values[key]) || values[key])
      })
    },
    async loadSavedContract(loadedForm) {
      this.loading = true
      this.loadError = ''
      const record = this.savedLease || this.copySource || this.row[0] || this.parentLease
      const emitLeaseDetails = this.compareWithTemplate && this.contractType === 'lease'
      let details = null
      try {
        const form = loadedForm || (await this.getSavedContractForm(record))
        if (this.isElevator && !this.readOnly && ['1', '2'].includes(String(recordField(record, 'elevatorApproveStatus') ?? form.source?.elevatorApproveStatus))) {
          throw new Error('电梯协议审批中或已通过，不能修改，请使用查看功能')
        }
        if (!form.code) throw new Error('合同编号不存在，无法加载编辑数据')
        if (form.templateKind && !matchesType(form.templateKind, this.contractType)) throw new Error('该合同与当前页面的类型不匹配')
        if (emitLeaseDetails) {
          form.labels = { company: '', location: [], room: '' }
          this.resolveLeaseLabels(form)
        }
        details = form
        if (this.compareWithTemplate && !this.isElevator) this.$emit(emitLeaseDetails ? 'lease-details' : 'property-details', { record, details })
        const clauseApi = this.compareWithTemplate ? 'baseData.compareTemplate' : 'baseData.getTemplateNew'
        const items = this.ensureClauses(await this.$api[clauseApi]({ code: form.code }))
        const kind = [form.templateKind, items[0].templateKind].find((value) => TEMPLATE_KINDS.includes(value)) || this.templateKind
        if (!matchesType(kind, this.contractType)) throw new Error('该合同与当前页面的类型不匹配')
        const originalClauses = this.readOnly ? null : await this.loadOriginalClauses(kind)
        this.templateKind = kind
        this.items = this.readOnly ? items : this.withOriginalClauses(items, originalClauses)
        // 续租和扩租只复用条款与属性，不继承原合同的编号、线索或子合同关联。
        const copying = this.copySource && !this.isEditMode
        this.editingId = copying ? '' : form.id || ''
        if (copying) this.sourceCode = form.code.trim()
        this.contractAttribute = { code: copying ? '' : form.code, company: form.company }
        if (this.contractType === 'lease' && !copying) {
          this.receptionId = form.receptionId || ''
          if (!this.readOnly) this.savedLease = { ...record, ...form.source }
        }
        if (!form.values.signDate && signParts.every((key) => form.values[key])) {
          const date = moment(signParts.map((key) => form.values[key]).join('-'), 'YYYY-M-D', true)
          if (date.isValid()) form.values.signDate = date.format('YYYY-MM-DD')
        }
        this.mainCodeLocked = this.contractType !== 'lease' && Boolean(form.values.mainContractCode?.trim())
        this.values = form.values
        if (this.isElevator && !this.readOnly && !this.values.elevatorFirstMonths) this.updateFirstMonths(this.values)
        this.boundLease = form.parentLease || null
      } catch (error) {
        this.loadError = this.requestError(error, '加载合同详情失败')
        if (emitLeaseDetails && !details) this.$emit('lease-details', { record, details: null })
      } finally {
        this.loading = false
      }
    },
    async downloadSaved() {
      if (this.downloading) return
      this.downloading = true
      try {
        const { blob, filename } = await downloadContract(this.$api, { code: this.contractAttribute.code, templateKind: this.templateKind })
        saveAs(blob, filename)
      } catch (error) {
        this.$message.error(this.requestError(error, '合同下载失败'))
      } finally {
        this.downloading = false
      }
    },
    isDerived(field) {
      return signParts.includes(field) || signers.includes(field)
    },
    fieldValue(field) {
      if (signParts.includes(field)) return this.values.signDate?.split('-')[signParts.indexOf(field)] || ''
      if (this.isElevator && field === 'elevatorLeaseArea') return this.values[field] ?? this.elevatorArea
      if (this.isElevator && ['elevatorAnnualRent', 'totalElevator'].includes(field)) {
        if (this.values[field] != null) return this.values[field]
        if (field === 'elevatorAnnualRent' && this.fields.includes('totalElevator')) {
          const monthly = this.fieldValue('totalElevator')
          return String(monthly).trim() && Number.isFinite(Number(monthly)) ? (monthly * 12).toFixed(2) : ''
        }
        const { elevatorPrice, rentalArea } = this.values
        if ([elevatorPrice, rentalArea].some((value) => !String(value ?? '').trim() || !Number.isFinite(Number(value)))) return ''
        return (elevatorPrice * rentalArea * (field === 'totalElevator' ? 1 : 12)).toFixed(2)
      }
      if (field === 'code' || field === 'company') return this.contractAttribute[field]
      if (AMOUNT_SOURCE[field]) return this.values[field] ?? amountInChinese(this.fieldValue(AMOUNT_SOURCE[field]))
      if (field === 'buildingNumber' && this.premisesType === 'office') return this.selectedOfficeBuilding?.value || ''
      if (field === 'region' && this.premisesType === 'office') return this.values.region ?? ''
      if (locationFields.includes(field)) return this.locationPath[locationFields.indexOf(field)] || this.values[field] || ''
      return this.values[field] ?? ''
    },
    displayFieldValue(field, emptyValue = '') {
      const value = this.fieldValue(field)
      if (field === 'buildingNumber' && this.premisesType === 'office') return this.selectedOfficeBuilding?.label || emptyValue
      if (field === 'roomId') return this.rooms?.find(({ id }) => id === value)?.name || emptyValue
      if (value === '') return emptyValue
      const options = this.fieldOptions(field)
      return options?.find((option) => option.value === value)?.label ?? value
    },
    updateField(field, value) {
      if (!this.canEdit || this.isDerived(field) || this.isBoundField(field) || (this.isEditMode && field === 'code')) return
      if (field === 'code' || field === 'company') {
        this.contractAttribute[field] = value || ''
        return
      }
      if (locationFields.includes(field)) {
        const path = this.findLocationPath(field, value)
        const level = this.premisesType === 'office' ? 0 : locationFields.indexOf(field)
        this.updateLocation(path ? path.map(({ ID }) => ID) : this.locationPath.slice(0, level))
        return
      }
      if (field === 'buildingNumber' && this.fieldValue(field) === value && value) return
      const previous = this.receptionFill.length ? { ...this.values } : null
      this.$set(this.values, field, value ?? '')
      if (field === 'buildingNumber' && this.premisesType === 'office') {
        this.$set(this.values, 'region', '')
        this.$set(this.values, 'roomId', '')
      }
      this.updateCalculatedFields(field)
      if (previous) {
        this.receptionFill.forEach((entry) => {
          if (entry.target === this.values && entry.key !== field && previous[entry.key] !== this.values[entry.key]) {
            entry.imported = this.values[entry.key]
            entry.recalculateFrom = field
          }
        })
      }
    },
    fillMissingTotals() {
      const missing = (key) => this.values[key] == null || this.values[key] === ''
      areaCalculations.forEach(([total, standard]) => {
        if (missing(total) && !missing(standard)) this.updateCalculatedFields(standard, this.values, total)
      })
      if (missing('includingVat') && !missing('totalRent')) this.updateCalculatedFields('totalRent')
    },
    updateCalculatedFields(field, values = this.values, onlyField) {
      const { startDate, endDate, rStartDate, rEndDate, rentalArea, unitArea } = values
      const shouldUpdate = (target, sources) => (!onlyField || target === onlyField) && sources.includes(field)
      const changed = new Set([field])
      if (this.isElevator && ['elevatorPrice', 'rentalArea'].includes(field)) {
        this.$delete(values, 'totalElevator')
        changed.add('totalElevator')
      }
      if (this.isElevator && changed.has('totalElevator')) {
        this.$delete(values, 'elevatorAnnualRent')
        changed.add('elevatorAnnualRent')
      }
      if (this.isElevator && shouldUpdate('elevatorFirstMonths', ['elevatorFirstStartDate', 'elevatorFirstEndDate'])) this.updateFirstMonths(values)
      if (shouldUpdate('totalMonth', ['startDate', 'endDate'])) this.updateMonths('totalMonth', startDate, endDate, values)
      if (shouldUpdate('riod', ['rStartDate', 'rEndDate'])) this.updateMonths('riod', rStartDate, rEndDate, values)
      areaCalculations.forEach(([total, standard]) => {
        if (this.contractType === 'lease' && feeFields.includes(total)) return
        if (!shouldUpdate(total, ['rentalArea', standard])) return
        if (values[standard] == null && field === 'rentalArea') return
        this.updateCalculation(total, rentalArea, values[standard], (area, rate) => (area * rate).toFixed(2), values)
        changed.add(total)
      })
      if (shouldUpdate('includingVat', ['totalRent', 'rentalArea', 'rentPrice']) && (field === 'totalRent' || values.rentPrice != null)) {
        this.updateCalculation('includingVat', values.totalRent, 0.05, (rent, rate) => ((rent / 1.05) * rate).toFixed(2), values)
        changed.add('includingVat')
      }
      // 仅在对应金额重新计算或被修改时恢复自动大写。
      for (const [text, source] of Object.entries(AMOUNT_SOURCE)) {
        if (changed.has(source)) this.$delete(values, text)
      }
      if (this.contractType === 'lease' && shouldUpdate('freeParking', ['rentalArea', 'unitArea'])) {
        this.updateCalculation('freeParking', rentalArea, unitArea, (area, space) => (area > 0 && space > 0 ? Math.max(1, Math.floor(area / space)) : 0), values)
      }
    },
    updateFirstMonths(values) {
      this.updateMonths('elevatorFirstMonths', values.elevatorFirstStartDate, values.elevatorFirstEndDate, values)
    },
    updateMonths(field, from, to, values) {
      const start = moment(from, 'YYYY-MM-DD', true)
      const end = moment(to, 'YYYY-MM-DD', true)
      if (start.isValid() && end.isValid() && !end.isBefore(start)) {
        this.$set(values, field, Math.max(1, Math.ceil(end.diff(start, 'months', true))))
      } else if (!from || !to || field === 'elevatorFirstMonths') {
        this.$set(values, field, '')
      }
    },
    updateCalculation(field, first, second, calculate, values) {
      if ([first, second].every((value) => value !== '' && value != null && Number.isFinite(Number(value)))) {
        this.$set(values, field, calculate(Number(first), Number(second)))
      } else if (Object.prototype.hasOwnProperty.call(values, field) && (first === '' || second === '')) {
        this.$set(values, field, '')
      }
    },
    fieldOptions(field) {
      if (field === 'company') return this.companyList
      if (field === 'buildingNumber' && this.premisesType === 'office') return this.buildingNumberOptions
      if (field === 'roomId' && this.premisesType === 'office') return this.roomOptions
      if (!locationFields.includes(field)) return
      const buildings = this.floorTreeData
      const selectedBuilding = buildings.find(({ ID }) => ID === this.locationPath[0])
      const regions = selectedBuilding ? selectedBuilding.children || [] : buildings.flatMap(({ children }) => children || [])
      const selectedRegion = regions.find(({ ID }) => ID === this.locationPath[1])
      const floors = selectedRegion ? selectedRegion.children || [] : regions.flatMap(({ children }) => children || [])
      const nodes = { building: buildings, region: this.premisesType === 'office' ? this.officeRegions : regions, floor: floors }
      return nodes[field].map(({ ID, NAME }) => ({ value: ID, label: NAME }))
    },
    findLocationPath(field, id) {
      if (!id) return
      if (this.premisesType === 'office') {
        const region = this.officeRegions.find(({ ID }) => ID === id)
        return region ? [region] : undefined
      }
      for (const building of this.floorTreeData) {
        if (field === 'building' && building.ID === id) return [building]
        for (const region of building.children || []) {
          if (field === 'region' && region.ID === id) return [building, region]
          const floor = (region.children || []).find(({ ID }) => field === 'floor' && ID === id)
          if (floor) return [building, region, floor]
        }
      }
    },
    officeRoomPath(regionId, room) {
      const direct = this.findLocationPath('floor', room?.floorId)
      if (direct) return !regionId || direct[1].ID === regionId ? direct : null
      const region = this.findLocationPath('region', regionId)
      // 房号末两位为室号，例如 509 对应五层、1203 对应十二层。
      const number = String(room?.name || '')
        .trim()
        .match(/^(\d{1,2})\d{2}室?$/)?.[1]
      if (!region || !number) return null
      const label = floorLabel({ NAME: number })
      const matches = region[1].children?.filter((floor) => label && floorLabel(floor) === label) || []
      return matches.length === 1 ? [...region, matches[0]] : null
    },
    stopForFloor(id) {
      return floorLabel(this.findLocationPath('floor', id)?.[2])
    },
    updateLocation(path) {
      if (!this.canEdit) return
      const previousRegion = this.values.region
      if (this.isElevator && this.values.floor !== path?.[2]) {
        this.$set(this.values, 'elevatorStops', this.stopForFloor(path?.[2]))
        this.$delete(this.values, 'elevatorLeaseArea')
      }
      const keys = this.premisesType === 'office' ? ['region'] : locationFields
      keys.forEach((key, index) => this.$set(this.values, key, (path && path[index]) || ''))
      if (this.premisesType === 'office' && previousRegion !== this.values.region && this.values.roomId && !this.roomOptions.some((room) => room.value === this.values.roomId)) {
        this.$set(this.values, 'roomId', '')
      }
    },
    highlightFields(fields) {
      this.highlightedFields = fields
    },
    isHighlighted(field) {
      return this.highlightedFields.includes(field) || this.highlightedFields.includes(attributeKey(field))
    },
    locateFields(fields) {
      this.highlightFields(fields)
      this.$nextTick(() => {
        const preview = this.$refs.preview
        if (!preview || this.highlightedFields !== fields) return
        const elements = Array.from(preview.querySelectorAll('[data-contract-field]'))
        const field = elements.find((element) => fields.includes(element.dataset.contractField)) || elements.find((element) => this.isHighlighted(element.dataset.contractField))
        if (field) {
          const offset = field.getBoundingClientRect().top - preview.getBoundingClientRect().top
          preview.scrollTop += offset - (preview.clientHeight - field.offsetHeight) / 2
        } else if (fields.includes('code')) {
          preview.scrollTop = 0
        }
      })
    },
    selectClause(item) {
      if (this.readOnly) return
      this.selected = item
      this.highlightFields([])
      this.activeName = 'first'
    },
    editClause(item) {
      if (!this.canEdit) return
      this.editingClause = item
      this.$nextTick(() => {
        const editor = this.$refs.clauseEditor && this.$refs.clauseEditor[0]
        if (editor) editor.focus()
      })
    },
    startDrag(event) {
      if (!this.canEdit) return
      event.dataTransfer.setData('application/x-contract-clause', 'text')
      event.dataTransfer.effectAllowed = 'copy'
    },
    drop(event) {
      if (!this.canEdit || event.dataTransfer.getData('application/x-contract-clause') !== 'text') return
      const position = this.dragInsertIndex ?? this.items.length
      const neighbor = this.items[position] || this.items[position - 1]
      this.dragInsertIndex = null
      let order
      try {
        order = insertClauseOrder(this.items, position)
      } catch (error) {
        this.$message.error(this.requestError(error, '无法在该位置插入条款'))
        return
      }
      order.updates.forEach(({ item, index }) => {
        item.index = index
      })
      const item = { index: order.index, renderKey: this.nextRenderKey++, content: '', type: 1, section: (neighbor && neighbor.section) || 'body', status: 1 }
      this.items.splice(position, 0, item)
      this.selectClause(item)
      this.editClause(item)
    },
    onDragOver(event) {
      if (!this.canEdit || !Array.from(event.dataTransfer.types).includes('application/x-contract-clause')) return
      const elements = Array.from(this.$refs.preview.querySelectorAll('.drop-item'))
      const position = elements.findIndex((element) => {
        const { top, height } = element.getBoundingClientRect()
        return event.clientY < top + height / 2
      })
      this.dragInsertIndex = position < 0 ? this.items.length : position
    },
    onDragLeave(event) {
      if (!this.$refs.preview.contains(event.relatedTarget)) this.dragInsertIndex = null
    },
    async removeItem() {
      if (!this.canEdit || !this.selected) return
      const selected = this.selected
      try {
        await this.$confirm('是否确认删除选中文本？', '提示', { type: 'warning' })
      } catch (error) {
        return
      }
      const index = this.items.indexOf(selected)
      if (index < 0 || !this.canEdit) return
      this.items.splice(index, 1)
      this.selected = null
    },
    async saveIdentity(code) {
      if (this.isEditMode) {
        if (!this.editingId) this.editingId = await this.resolveSavedId(code)
        if (!this.editingId) throw new Error('无法确认合同 ID，请刷新列表后重新打开合同')
        return { id: this.editingId }
      }
      if (!this.copySource) return { createOnly: true }
      const sourceContractId = contractRecordId(this.copySource)
      if (!sourceContractId || !['RENEW', 'EXPAND'].includes(this.businessType)) throw new Error('续租或扩租来源信息不完整，请重新打开合同')
      return { createOnly: true, sourceContractId, businessType: this.businessType }
    },
    // buildTemplate 新建成功只返回 true。继续保存时从主合同定位本次新建的合同，不能拿主合同 ID 修改子合同。
    async resolveSavedId(code) {
      const isLease = this.contractType === 'lease'
      const mainCode = isLease ? code : String(this.values.mainContractCode || '').trim()
      if (!mainCode) return ''
      let main
      let offset = 0
      for (let pageNo = 1; ; pageNo++) {
        const page = await this.$api['yqRequestApi.getContractListApi']({ code: mainCode, pageNo, pageSize: 100 })
        if (!Array.isArray(page?.records) || !page.records.length) return ''
        const matches = page.records.filter((row) => contractFormFromRecord(row).code.trim() === mainCode)
        if (matches.length > 1) return ''
        main = matches[0]
        offset += page.records.length
        if (main || offset >= Number(page.total || 0)) break
      }
      if (!main) return ''
      let id = contractRecordId(main)
      if (this.isElevator) id = main.elevatorContract?.id || recordField(main, 'elevatorContractId')
      if (this.contractType === 'property') id = propertyContractLink(main).id
      if (!id) return ''
      const detail = contractFormFromRecord(await queryContractRecord(this.$api, id))
      if (detail.code.trim() !== code || detail.templateKind !== this.templateKind) return ''
      return String(id)
    },
    async saveTemplate(closeAfterSave = false) {
      if (!this.canEdit) return
      this.saveAction = closeAfterSave ? 'close' : 'save'
      try {
        const code = String(this.contractAttribute.code).trim()
        const { company } = this.contractAttribute
        if (!code || code === '0' || code.length > 32) throw new Error('请输入有效的合同编号，最多 32 个字符')
        if (code === this.sourceCode) throw new Error('请填写与原租赁合同不同的新合同编号')
        if (!this.isEditMode && !this.isElevator && !company) throw new Error('请选择乙方公司')
        if (this.contractType !== 'lease' && !String(this.values.mainContractCode || '').trim()) throw new Error('请输入租赁主合同编号')
        if (this.contractType !== 'lease' && code === String(this.values.mainContractCode).trim()) throw new Error('合同编号不能与租赁主合同编号相同')
        if (!this.items.length || this.items.some(({ content }) => !content.trim())) throw new Error('请填写条款内容后再保存')
        const values = { ...this.values }
        for (const { key } of this.formFields) {
          if (AMOUNT_SOURCE[key] || (this.isElevator && ['elevatorLeaseArea', 'elevatorAnnualRent', 'totalElevator'].includes(key))) {
            values[key] = this.fieldValue(key)
          }
        }
        if (this.premisesType === 'office' && values.buildingNumber) {
          if (!this.selectedOfficeBuilding) throw new Error('请重新选择办公楼楼号')
          values.buildingNumber = this.selectedOfficeBuilding.value
        }
        this.validateFields(values)
        const fields = this.formFields.map(({ key }) => key)
        fields.push(...signers.filter((key) => this.fields.includes(key)))
        if (this.attributeKeys.includes('location')) fields.push(...(this.premisesType === 'office' ? ['region'] : locationFields))
        const valueList = buildValueList(
          values,
          [...new Set(fields)].filter((field) => Object.prototype.hasOwnProperty.call(values, field))
        )
        const list = this.items.map(({ index, type, content, section }) => ({ index, type, content, ...(section ? { section } : {}) }))
        if (!this.isEditMode) {
          const available = String(await this.$api['baseData.CheckCode']({ code }))
          if (available === '500') throw new Error('合同编号已存在，请更换其他编号')
          if (available !== '200') throw new Error('合同编号检查失败，请稍后重试')
        }
        const payload = {
          ...(await this.saveIdentity(code)),
          code,
          templateKind: this.templateKind,
          ...(company ? { company } : {}),
          ...(!this.isEditMode && this.contractType === 'lease' && this.receptionId ? { receptionId: this.receptionId } : {}),
          valueList,
          list
        }
        const saved = !this.isEditMode && payload.receptionId ? await this.saveNewReceptionLease(payload) : await this.$api['baseData.buildTemplate'](payload)
        if (saved !== true) throw new Error('保存失败')
        const snapshot = { id: this.editingId, code, relativePerson: company, templateKind: this.templateKind, templateValues: JSON.stringify(valueList) }
        if (this.contractType === 'lease') this.savedLease = { ...this.savedLease, ...snapshot }
        if (this.isElevator) this.$emit('agreement-saved', snapshot)
        this.contractAttribute.code = code
        this.isEditMode = true
        if (this.contractType !== 'lease') this.mainCodeLocked = true
        this.$message.success('保存成功')
        this.$emit(closeAfterSave ? 'close' : 'save-success')
      } catch (error) {
        if (error instanceof LeaseReceptionConflict) {
          this.restoreReceptionValues()
          this.receptionId = ''
          this.receptionConflict = error.message
        } else {
          this.$message.error(this.requestError(error, '保存失败'))
        }
        this.activeName = 'second'
      } finally {
        this.saveAction = ''
      }
    },
    validateFields(values = this.values) {
      this.formFields.forEach(({ key, type, label, required }) => {
        const value = String(values[key] ?? '').trim()
        if (required && !value) throw new Error('请填写' + label)
        if (!value) return
        if (type === 'date' && !moment(value, 'YYYY-MM-DD', true).isValid()) throw new Error(label + '请填写有效日期（年-月-日）')
        if (['number', 'numericText', 'integer'].includes(type) && (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)))) throw new Error(label + '请填写有效数字')
        if ((type === 'integer' || key === 'termType') && !/^\d+$/.test(value)) throw new Error(label + '请填写整数')
      })
      const { startDate, endDate, rStartDate, rEndDate, totalMonth, termType } = values
      if ((startDate && endDate && startDate > endDate) || (rStartDate && rEndDate && rStartDate > rEndDate)) throw new Error('开始日期不能晚于结束日期')
      if (this.isElevator && values.elevatorFirstStartDate && values.elevatorFirstEndDate && values.elevatorFirstStartDate > values.elevatorFirstEndDate)
        throw new Error('首期开始日期不能晚于首期结束日期')
      if (this.fields.includes('termType') && Number(totalMonth) > 0 && Number(termType) > Number(totalMonth)) throw new Error('租金结算周期不能超过租期')
    },
    async getEnterpriseData() {
      try {
        const companies = await loadContractEnterprises(this.$api)
        this.companyList = Array.from(companies, ([value, row]) => ({ value, label: row.ENTERPRISE_FULLNAME }))
        return true
      } catch (error) {
        this.$message.error(error.message || '获取企业信息失败')
        return false
      }
    },
    async loadOfficeBuildings() {
      if (this.officeBuildings) return
      try {
        this.officeBuildings = await loadOfficeBuildingList(this.$api)
      } catch (error) {
        this.$message.error(error.message || '获取办公楼信息失败')
      }
    },
    async getFloorData() {
      try {
        this.floorTreeData = await loadContractLocationTree(this.$api, { useFloorLocation: true })
      } catch (error) {
        this.$message.error(error.message || '获取楼栋信息失败')
      }
    }
  }
}
</script>

<style lang="scss" scoped>
::v-deep .list-layout {
  margin: 0 !important;
}

.container {
  box-sizing: border-box;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  height: calc(100vh - 92px);
  min-height: 320px;
  padding: 8px 12px 12px;
  overflow: auto;
}

.draggable-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;

  .el-button {
    margin-left: 0;
  }
}

.draggable {
  cursor: grab;
  padding: 8px 12px;
  background: #f5f5f5;
  border: 1px dashed #c0c4cc;
  border-radius: 4px;
  user-select: none;
  white-space: nowrap;
}

.contract-preview {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 300px;
  height: 100%;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
}

.comparison-only {
  height: 100%;
  min-height: 0;
  padding: 0;
  overflow: hidden;

  .contract-preview {
    flex: 1;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }

  .drop-list {
    scrollbar-gutter: stable;

    &:focus-visible {
      outline: 2px solid #409eff;
      outline-offset: -2px;
    }
  }
}

.template-header {
  box-sizing: border-box;
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  min-height: 48px;
  padding: 6px 14px;
  border-block-end: 1px solid #ebeef5;
  border-radius: 5px 5px 0 0;
  background: #f8fafc;
}

.template-title {
  margin: 0;
  color: #303133;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
}

.template-premises {
  flex: none;
}

.template-reception {
  width: 228px;
  max-width: 100%;
}

.template-reception-conflict {
  color: #b42318;
  font-size: 12px;
  line-height: 1.5;
}

.template-premises-label {
  color: #606266;
}

.drop-list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 12px 14px;
  list-style: none;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.drop-item {
  position: relative;
  padding: 0 0 8px;
}

.drop-item.insert-before::before {
  content: '';
  position: absolute;
  inset: -2px 0 auto;
  border-top: 2px solid #409eff;
}

.insert-marker {
  border-top: 2px solid #409eff;
}

.clause {
  padding: 4px 6px;
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.clause-type-0,
.clause-type-2 {
  font-weight: 600;
}

.clause-type-2 {
  text-align: center;
}

.modified {
  background: #fff8e1;
}

.clause-editor {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 62px;
  padding: 6px;
  border: 1px solid #409eff;
  resize: vertical;
  font: inherit;
}

.calculated-field {
  display: inline-block;
  min-width: 2em;
  border-bottom: 1px solid #606266;
  text-align: center;
}

.field-highlight {
  background: #e1f0ff;
  border-color: #1976c4;
}

.prop-panel {
  flex: 0 0 min(36%, 450px);
  min-width: 270px;
  max-height: 100%;
  padding: 0 12px;
  border-left: 1px solid #ebeef5;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-block-start: 52px;

  > .el-tabs,
  ::v-deep .el-tabs__content {
    height: auto;
  }

  ::v-deep .el-tabs__header {
    position: sticky;
    top: 0;
    z-index: 2;
    background: #fff;
  }

  ::v-deep .el-tab-pane {
    padding-block-start: 12px;
  }

  .full-width {
    width: 100%;
  }
}

.contract-form {
  ::v-deep .el-form-item {
    margin-block-end: 14px;
  }

  ::v-deep .el-form-item__label {
    padding-block: 8px;
    line-height: 20px;
  }
}

.readonly-properties {
  h3 {
    margin: 8px 0 0;
    padding-bottom: 12px;
    border-bottom: 1px solid #ebeef5;
    font-size: 15px;
  }

  dl {
    margin: 0;
  }
}

.readonly-property {
  display: grid;
  grid-template-columns: minmax(0, 8em) minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #ebeef5;
  line-height: 1.5;
  overflow-wrap: anywhere;

  dt {
    color: #606266;
  }

  dd {
    margin: 0;
  }
}

.select-hint {
  color: #606266;
}

@media (max-width: 760px) {
  .container {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .draggable-group {
    flex-flow: row wrap;
    align-items: center;
    padding: 0;
  }

  .contract-preview {
    flex: none;
    min-width: 0;
    height: clamp(220px, 54vh, 480px);
  }

  .comparison-only .drop-list {
    overscroll-behavior-y: auto;
  }

  .prop-panel {
    flex: none;
    min-width: 0;
    max-height: none;
    padding: 0;
    border-left: 0;
    overflow: visible;
  }
}

@media (max-width: 480px) {
  .contract-form {
    ::v-deep .el-form-item__label {
      display: block;
      float: none;
      width: auto !important;
      padding: 0 0 6px;
      text-align: start;
    }

    ::v-deep .el-form-item__content {
      margin-left: 0 !important;
    }
  }
}
</style>
