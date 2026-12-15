export async function loadContractEnterprises(api) {
  const params = {
    sqlParam: {},
    reportId: '70ea54fff5864756956d',
    reportParam: {},
    router: 'EnterpriseDirectory',
    code: 'enterpriseDirectoryList',
    permissionVo: { router: 'EnterpriseDirectory', resourceId: '' },
    page: { current: 1, size: 100, orders: [] }
  }
  const companies = new Map()
  while (true) {
    const result = await api['baseData.EnterpriseName'](params)
    if (!Array.isArray(result?.records)) throw new Error('企业数据格式异常')
    const previousCount = companies.size
    for (const row of result.records) {
      if (row.ID != null) companies.set(String(row.ID), row)
    }
    if (companies.size === previousCount || companies.size >= result.total || (result.total == null && result.records.length < params.page.size)) return companies
    params.page.current++
  }
}
