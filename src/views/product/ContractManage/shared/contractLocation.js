export function getOfficeRegions(buildings, buildingNumber = '16') {
  const number = String(buildingNumber).trim()
  const officeBuilding = buildings.find(({ CODE, NAME }) =>
    [CODE, NAME].some((label) => {
      if (!label || !number) return false
      return String(label) === number || String(label).match(/(?:^|[^0-9])([0-9]+)\s*(?:号|栋|#|$)/)?.[1] === number
    })
  )
  return officeBuilding ? officeBuilding.children || [] : []
}

export async function loadContractLocationTree(api) {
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
  return roots
}

export async function loadOfficeRooms(api) {
  const rooms = []
  for (let pageNo = 1; ; pageNo++) {
    const page = await api['yqRequestApi.getRoomListApi']({ pageNo, pageSize: 200 })
    if (!Array.isArray(page?.records) || Number(page.current) !== pageNo) throw new Error('房间列表分页数据异常')
    for (const record of page.records) {
      const name = String(record.name ?? '').trim()
      if (name) rooms.push({ name, floorId: String(record.floorId ?? '') })
    }
    if (!page.records.length || pageNo >= Number(page.pages)) return rooms
  }
}
