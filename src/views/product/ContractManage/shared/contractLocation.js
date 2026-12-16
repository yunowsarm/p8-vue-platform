export function officeBuildingNumber({ NAME, CODE }) {
  for (const label of [NAME, CODE]) {
    const number = String(label ?? '')
      .trim()
      .match(/(?:^|[^0-9])([0-9]+)\s*(?:号|栋|#|楼|$)/)?.[1]
    if (number) return number
  }
  return ''
}

export function getOfficeRegions(buildings, buildingNumber = '16') {
  const number = String(buildingNumber).trim()
  const officeBuilding = number && buildings.find((building) => officeBuildingNumber(building) === number)
  return officeBuilding ? officeBuilding.children || [] : []
}

async function loadLocationRecords(request, params = {}) {
  const records = []
  for (let pageNo = 1; ; pageNo++) {
    const page = await request({ ...params, pageNo, pageSize: 200 })
    if (Array.isArray(page)) return page
    if (!Array.isArray(page?.records) || Number(page.current) !== pageNo) throw new Error('位置列表分页数据异常')
    records.push(...page.records)
    if (!page.records.length || pageNo >= Number(page.pages ?? 1)) return records
  }
}

export async function loadOfficeBuildingList(api) {
  const rows = await loadLocationRecords(api['yqRequestApi.getBuildingListApi'], { type: '办公楼' })
  return rows
    .filter((row) => (row.type ?? row.TYPE ?? '办公楼') === '办公楼')
    .map((row) => ({ ID: String(row.id ?? row.ID ?? '').trim(), NAME: row.name ?? row.NAME, CODE: row.code ?? row.CODE }))
    .filter((row) => row.ID)
}

export async function loadContractLocationTree(api, { useFloorLocation = false } = {}) {
  const result = await api['baseData.BuildingData']({
    id: '3191c90fd08541d10307f6fbe8ba475f',
    param: {},
    sqlParam: {},
    reportParam: {},
    permissionVo: { router: 'zhuwangxinxiguanli', resourceId: '31d581710253b3b0a403f120a71002eb' }
  })
  const rows = Array.isArray(result) ? result : result && result.data
  if (!Array.isArray(rows)) throw new Error('楼栋数据格式异常')

  const roots = []
  const nodes = new Map(rows.filter(({ ID }) => ID != null).map((node) => [String(node.ID), { ...node, ID: String(node.ID), children: undefined }]))
  nodes.forEach((node) => {
    const parent = nodes.get(String(node.PARENTID))
    if (parent) {
      if (!parent.children) parent.children = []
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  })
  if (useFloorLocation) {
    const floors = roots.flatMap((building) => (building.children || []).flatMap((region) => region.children || []))
    if (floors.some((floor) => floor.LOCATION == null || floor.LOCATION === '')) {
      const records = await loadLocationRecords(api['yqRequestApi.getFloorListApi'])
      for (const row of records) {
        const floor = nodes.get(String(row.id ?? row.ID))
        if (floor && !floor.LOCATION) floor.LOCATION = row.location ?? row.LOCATION
      }
    }
    for (const floor of floors) {
      floor.NAME = String(floor.LOCATION ?? '').trim() || floor.NAME
    }
  }
  return roots
}

export async function loadOfficeRooms(api) {
  const records = await loadLocationRecords(api['yqRequestApi.getRoomListApi'])
  return records
    .map((record) => ({
      id: String(record.id ?? record.roomId ?? record.ID ?? '').trim(),
      name: String(record.name ?? '').trim(),
      floorId: String(record.floorId ?? '')
    }))
    .filter(({ id, name }) => id && name)
}
