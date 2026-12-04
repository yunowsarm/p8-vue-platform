export function getOfficeRegions(buildings) {
  const officeBuilding = buildings.find(({ CODE, NAME }) => [CODE, NAME].some((label) => /(?:^|[^0-9])16\s*(?:号|栋|#|$)/.test(label)))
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
