export const DEFAULT_TEMPLATE_KIND = 'factory_lease'

export const TEMPLATE_KINDS = ['factory_lease', 'factory_property', 'office_lease', 'office_property', 'elevator_lease']

export const FIELD_DEFINITIONS = {
  code: { label: '合同编号' },
  company: { label: '乙方公司' },
  building: { label: '所属楼栋' },
  region: { label: '所属区域' },
  floor: { label: '所属楼层' },
  roomId: { label: '房间号' },
  rentalArea: { label: '租赁面积', unit: '平方米', type: 'number' },
  startDate: { label: '租赁开始时间', type: 'date' },
  endDate: { label: '租赁结束时间', type: 'date' },
  totalMonth: { label: '租期', unit: '月', type: 'integer' },
  rentalDeposit: { label: '租赁保证金', required: true, unit: '元', type: 'number' },
  rentPrice: { label: '租金单价', required: true, unit: '元/月/平方米', type: 'number' },
  totalRent: { label: '每月租金合计', required: true, unit: '元', type: 'number' },
  includingVat: { label: '增值税租金', required: true, unit: '元', type: 'number' },
  termType: { label: '租金结算周期', unit: '个月' },
  electrical: { label: '电容量合计', unit: 'KVA', type: 'number' },
  freeParking: { label: '免费车位', unit: '辆', type: 'integer' },
  rStartDate: { label: '装修开始时间', type: 'date' },
  rEndDate: { label: '装修结束时间', type: 'date' },
  riod: { label: '装修期', unit: '月', type: 'integer' },
  capacity: { label: '免费供电容量标准', unit: 'KVA/m²', type: 'number' },
  rentalFee: { label: '超出供电量费', required: true, unit: '元/KVA/年', type: 'number' },
  unitArea: { label: '停车标准', unit: '平方米', type: 'number' },
  occupancyFee: { label: '永久设施搭建场地占用费标准', required: true, unit: '元/月/平方米', type: 'number' },
  pFee: { label: '生产需要搭建场地占用费标准', required: true, unit: '元/月/平方米', type: 'number' },
  rentalDepositPaid: { label: '已付保证金', required: true, unit: '元', type: 'numericText' },
  rentalDepositBalance: { label: '保证金差额', required: true, unit: '元', type: 'numericText' },
  signDate: { label: '签订日期', type: 'date' },
  tenantAddress: { label: '乙方地址' },
  tenantPhone: { label: '乙方电话' },
  mainContractCode: { label: '租赁主合同编号' },
  mainContractSignDate: { label: '租赁主合同签订日期', type: 'date' },
  propertyPrice: { label: '物业费标准', required: true, unit: '元/月/平方米', type: 'number' },
  sewagePrice: { label: '排污费标准', required: true, unit: '元/月/平方米', type: 'number' },
  sewageDeposit: { label: '排污保证金', required: true, unit: '元', type: 'number' },
  totalProperty: { label: '月物业费', required: true, unit: '元', type: 'number' },
  totalSewage: { label: '月排污费', required: true, unit: '元', type: 'number' },
  prepaidElectricity: { label: '预交电费', required: true, unit: '元', type: 'numericText' },
  tenantPostcode: { label: '乙方邮编' },
  totalElevator: { label: '月客梯运行维护费', unit: '元', type: 'number' },
  lessorName: { label: '甲方名称' },
  commercialTermsTitle: { label: '商务条款标题' },
  generalTermsTitle: { label: '通用条款标题' },
  streetNumber: { label: '门牌号' },
  buildingNumber: { label: '楼号' },
  propertyCertificateYear: { label: '不动产权证年份' },
  propertyCertificateNumber: { label: '不动产权证号' },
  registeredFactoryNumber: { label: '证载厂房号' },
  rentalPurpose: { label: '租赁用途' },
  renewalNoticeMonths: { label: '续租通知期限', unit: '月' },
  depositMonths: { label: '保证金对应月数', unit: '月' },
  utilityServiceCompany: { label: '公用设施服务公司' },
  propertyServiceCompany: { label: '物业服务公司' },
  designatedPropertyCompany: { label: '指定物业公司' },
  lessorSigner: { label: '甲方签字人' },
  lesseeSigner: { label: '乙方签字人' },
  signLocation: { label: '签约地点' },
  electricityUnitPrice: { label: '电度电价', unit: '元/度', type: 'numericText' },
  capacityElectricityFee: { label: '容量电费', unit: '元/KVA/月', type: 'numericText' },
  electricityPaymentDays: { label: '电费付款期限', unit: '天' },
  lateFeePercentText: { label: '滞纳金比例' },
  signYear: { label: '签约年份' },
  signMonth: { label: '签约月份' },
  signDay: { label: '签约日' },
  elevatorType: { label: '电梯类型' },
  elevatorCount: { label: '电梯数量', unit: '台', type: 'integer' },
  elevatorStops: { label: '电梯停靠楼层' },
  elevatorLoad: { label: '电梯载重', unit: '吨', type: 'number' },
  elevatorPrice: { label: '电梯租金单价', unit: '元/月/平方米', type: 'number' },
  elevatorFirstStartDate: { label: '首期开始日期', type: 'date' },
  elevatorFirstEndDate: { label: '首期结束日期', type: 'date' },
  elevatorFirstMonths: { label: '首期月数', unit: '月', type: 'integer' },
  elevatorLessorSigner: { label: '甲方签字人' },
  elevatorLesseeSigner: { label: '乙方签字人' },
  elevatorLeaseArea: { label: '电梯租赁区域' },
  elevatorAnnualRent: { label: '电梯年租金', required: true, unit: '元', type: 'number' },
  DepositCHN: { label: '租赁保证金大写' },
  rentCHN: { label: '每月租金大写' },
  VatCHN: { label: '增值税租金大写' },
  propertyCHN: { label: '月物业费大写' },
  sewageCHN: { label: '月排污费大写' },
  elevatorCHN: { label: '月电梯费大写' },
  elevatorAnnualRentCHN: { label: '电梯年租金大写' }
}

export const AMOUNT_SOURCE = {
  DepositCHN: 'rentalDeposit',
  rentCHN: 'totalRent',
  VatCHN: 'includingVat',
  propertyCHN: 'totalProperty',
  sewageCHN: 'totalSewage',
  elevatorCHN: 'totalElevator',
  elevatorAnnualRentCHN: 'elevatorAnnualRent'
}

const ENTITY_FIELDS = {
  rentPrice: 'rentalPrice',
  includingVat: 'totalRentIncludingVat',
  rStartDate: 'renovationStartDate',
  rEndDate: 'renovationEndDate',
  riod: 'totalRenovationPeriod',
  capacity: 'powerSupplyCapacity',
  electrical: 'totalElectricalCapacity',
  rentalFee: 'equipmentFacilityFee',
  unitArea: 'unitParkingArea',
  occupancyFee: 'ordinarySiteOccupancyFee',
  pFee: 'productionSiteOccupancyFee'
}

export function splitClause(content) {
  const text = String(content ?? '')
  const placeholders = /\$\{([a-zA-Z][a-zA-Z0-9_]*)\}/g
  const segments = []
  let offset = 0
  let match
  while ((match = placeholders.exec(text)) !== null) {
    if (match.index > offset) segments.push({ text: text.slice(offset, match.index) })
    const field = match[1] === 'contractCode' ? 'code' : match[1]
    segments.push(Object.prototype.hasOwnProperty.call(FIELD_DEFINITIONS, field) || Object.prototype.hasOwnProperty.call(AMOUNT_SOURCE, field) ? { field } : { text: match[0] })
    offset = placeholders.lastIndex
  }
  if (offset < text.length) segments.push({ text: text.slice(offset) })
  return segments
}

export function recordField(record, key) {
  const legacyKey = key.replace(/[A-Z]/g, (character) => '_' + character).toUpperCase()
  return record[key] ?? record[legacyKey] ?? record[legacyKey.toLowerCase()]
}

export function contractRecordId(record) {
  return String(record.ID || record.id || record.CONTRACT_ID || record.contractId || record.contract_id || '').trim()
}

export async function queryContractRecord(api, id) {
  const records = await api['yqRequestApi.getContractDetailsApi']({ id })
  if (!Array.isArray(records) || !records[0]) throw new Error('未找到合同详情')
  return records[0]
}

export function propertyContractLink(record) {
  const id = String(recordField(record, 'propertyContractId') ?? '').trim()
  const status = String(recordField(record, 'hasPropertyContract') ?? '')
    .trim()
    .toLowerCase()
  const exists = ['1', 'true'].includes(status) ? true : ['0', 'false'].includes(status) ? false : undefined
  return { id, exists }
}

function parseTemplateValues(value) {
  try {
    return (typeof value === 'string' ? JSON.parse(value) : value) || {}
  } catch {
    return {}
  }
}

export function dateText(value) {
  const date = String(value ?? '').match(/^\d{4}-\d{2}-\d{2}(?=$|[T\s])/)
  return date ? date[0] : ''
}

function isWritableTemplateField(field) {
  return field !== 'code' && field !== 'company' && Object.prototype.hasOwnProperty.call(FIELD_DEFINITIONS, field) && !FIELD_DEFINITIONS[field].derived
}

export function normalizeTemplateDefaults(defaults) {
  const values = {}
  Object.entries(defaults || {}).forEach(([field, value]) => {
    if (!isWritableTemplateField(field) || !['string', 'number'].includes(typeof value)) return
    const text = String(value).trim()
    if (!text || /^[_＿\s]+$/.test(text)) return

    const { type } = FIELD_DEFINITIONS[field]
    if (type === 'date') {
      const date = dateText(text)
      const utcDate = new Date(`${date}T00:00:00Z`)
      if (date && Number.isFinite(utcDate.getTime()) && utcDate.toISOString().slice(0, 10) === date) values[field] = date
      return
    }
    if ((type === 'integer' || field === 'termType') && !/^\d+$/.test(text)) return
    if (['number', 'integer', 'numericText'].includes(type) && (!/^\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(Number(text)))) return
    values[field] = type === 'number' || type === 'integer' ? Number(text) : text
  })
  return values
}

export function contractFormFromRecord(record = {}) {
  const templateValues = parseTemplateValues(recordField(record, 'templateValues'))
  const templateKind = recordField(record, 'templateKind')
  const receptionId = recordField(record, 'receptionId')
  const values = {}
  Object.keys(FIELD_DEFINITIONS).forEach((field) => {
    if (field === 'code' || field === 'company') return
    const value = recordField(record, ENTITY_FIELDS[field] || field) ?? recordField(record, field) ?? templateValues[field]
    if (value == null) return

    const { type } = FIELD_DEFINITIONS[field]
    if (type === 'date') {
      values[field] = dateText(value)
    } else if (type === 'number' || type === 'integer') {
      values[field] = value
    } else {
      values[field] = String(value)
    }
  })
  return {
    code: String(recordField(record, 'code') ?? recordField(record, 'contractCode') ?? ''),
    company: String(recordField(record, 'relativePerson') ?? recordField(record, 'company') ?? ''),
    templateKind: TEMPLATE_KINDS.includes(templateKind) ? templateKind : '',
    receptionId: receptionId == null ? undefined : String(receptionId),
    values
  }
}

export function buildValueList(values, fields) {
  const valueList = {}
  fields.forEach((field) => {
    if (!isWritableTemplateField(field)) return
    const { type } = FIELD_DEFINITIONS[field]
    const value = String(values[field] ?? '').trim()
    if (type === 'number' || type === 'integer') {
      const number = Number(value)
      const isValid = type === 'integer' ? Number.isInteger(number) : Number.isFinite(number)
      valueList[field] = value && isValid ? number : null
    } else {
      valueList[field] = type === 'date' ? dateText(value) : value
    }
  })
  return valueList
}

const AMOUNT_DIGITS = '零壹贰叁肆伍陆柒捌玖'
const DIGIT_UNITS = ['', '拾', '佰', '仟']
const GROUP_UNITS = ['', '万', '亿', '兆']

function integerAmount(number) {
  if (number === 0) return '零'
  let result = ''
  let missingGroup = false
  const digits = String(number)
  const groups = digits.padStart(Math.ceil(digits.length / 4) * 4, '0').match(/.{4}/g)
  groups.forEach((group, index) => {
    if (group === '0000') {
      missingGroup = true
      return
    }
    if (result && (missingGroup || group.startsWith('0'))) result += '零'
    missingGroup = false
    const reducedGroup = group.replace(/^0+|0+$/g, '')
    const highestUnit = String(Number(group)).length - 1
    result += Array.from(reducedGroup, (digit, position) => (digit === '0' ? '零' : AMOUNT_DIGITS[digit] + DIGIT_UNITS[highestUnit - position]))
      .join('')
      .replace(/零+/g, '零')
    result += GROUP_UNITS[groups.length - 1 - index]
  })
  return result
}

export function amountInChinese(value) {
  if (value == null || String(value).trim() === '') return ''
  const amount = Number(value)
  if (!Number.isFinite(amount)) return ''
  const [digits, exponent = '0'] = String(Math.abs(amount)).split('e')
  const cents = Math.round(Number(`${digits}e${Number(exponent) + 2}`))
  if (!Number.isSafeInteger(cents)) return ''

  const jiao = Math.floor((cents % 100) / 10)
  const fen = cents % 10
  const prefix = amount < 0 && cents !== 0 ? '负' : ''
  const yuan = integerAmount(Math.floor(cents / 100)) + '元'
  const jiaoText = jiao ? AMOUNT_DIGITS[jiao] + '角' : ''
  const fenText = fen ? (jiao ? '' : '零') + AMOUNT_DIGITS[fen] + '分' : '整'
  return prefix + yuan + jiaoText + fenText
}
