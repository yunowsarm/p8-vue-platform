/**
 * 园区平台自定义页面
 */

export const yqRequestApi = {
  yqRequestApi: [
    {
      name: 'parkTableApi',
      method: 'GET',
      path: '/jt/park/list',
      mockPath: '/jt/park/list',
      desc: '园区列表接口'
    },
    {
      name: 'addParkApi',
      method: 'POST',
      path: '/jt/park/add',
      mockPath: '/jt/park/add',
      desc: '添加园区接口'
    },
    {
      name: 'addDictionaryApi',
      method: 'POST',
      path: '/jt/park/addDictionary',
      mockPath: '/jt/park/addDictionary',
      desc: '添加字典接口'
    },
    {
      name: 'platAddDicApi',
      method: 'POST',
      path: '/framework/system/BpDictionary/saveDict',
      mockPath: '/framework/system/BpDictionary/saveDict',
      desc: '平台字典save接口'
    },
    {
      name: 'editParkApi',
      method: 'POST',
      path: '/jt/park/edit',
      mockPath: '/jt/park/edit',
      desc: '编辑园区接口'
    },
    {
      name: 'deleteParkApi',
      method: 'POST',
      path: '/jt/park/delete?id={id}',
      mockPath: '/jt/park/delete?id={id}',
      desc: '删除园区接口，参数 id 通过 query 拼接到 URL 末尾'
    },
    {
      name: 'queryParkByIdApi',
      method: 'POST',
      path: '/jt/park/queryById',
      mockPath: '/jt/park/queryById',
      desc: '园区详情接口'
    },
    {
      name: 'platformApi',
      method: 'POST',
      path: '/framework/report/apply',
      mockPath: '/framework/report/apply',
      desc: '平台接口'
    },
    {
      name: 'platSelectApi',
      method: 'POST',
      path: '/framework/selection/getSelectionData',
      mockPath: '/framework/selection/getSelectionData',
      desc: '平台selection接口'
    },
    {
      name: 'platGetDicApi',
      method: 'POST',
      path: '/framework/system/BpDictionary/list',
      mockPath: '/framework/system/BpDictionary/list',
      desc: '查询数据字典接口'
    },
    {
      name: 'platGetDicListApi',
      method: 'POST',
      path: '/framework/system/BpDictionary/getDicList',
      mockPath: '/framework/system/BpDictionary/getDicList',
      desc: '查询数据字典接口2'
    },
    {
      name: 'getBuildingListApi',
      method: 'GET',
      path: '/jt/building/list',
      mockPath: '/jt/building/list',
      desc: '查询楼栋列表'
    },
    {
      name: 'getRegionListApi',
      method: 'GET',
      path: '/jt/region/list',
      mockPath: '/jt/region/list',
      desc: '查询区域列表'
    },
    {
      name: 'getFloorListApi',
      method: 'GET',
      path: '/jt/floor/list',
      mockPath: '/jt/floor/list',
      desc: '查询楼层列表'
    },
    {
      name: 'getRoomListApi',
      method: 'GET',
      path: '/jt/room/list',
      mockPath: '/jt/room/list',
      desc: '查询房间列表'
    },
    {
      name: 'editFloorStatusApi',
      method: 'POST',
      path: '/jt/floor/editStatus',
      mockPath: '/jt/floor/editStatus',
      desc: '修改楼层租赁状态列表'
    },
    {
      name: 'getContractListApi',
      method: 'GET',
      path: '/jt/contract/list',
      mockPath: '/jt/contract/list',
      desc: '租赁主合同分页查询'
    },
    {
      name: 'getContractDetailsApi',
      method: 'GET',
      path: '/jt/contract/queryById',
      mockPath: '/jt/contract/queryById',
      desc: '查询合同详情'
    },
    {
      name: 'getMeetingListApi',
      method: 'GET',
      path: '/jt/meeting/list',
      mockPath: '/jt/meeting/list',
      desc: '查询会议列表'
    },
    {
      name: 'addMeetingApi',
      method: 'POST',
      path: '/jt/meeting/add',
      mockPath: '/jt/meeting/add',
      desc: '新增会议'
    },
    {
      name: 'editMeetingApi',
      method: 'POST',
      path: '/jt/meeting/edit',
      mockPath: '/jt/meeting/edit',
      desc: '编辑会议'
    },
    {
      name: 'deleteMeetingApi',
      method: 'POST',
      path: '/jt/meeting/delete?id={id}',
      mockPath: '/jt/meeting/delete?id={id}',
      desc: '删除会议'
    },
    {
      name: 'queryMeetingAttachmentsApi',
      method: 'GET',
      path: '/jt/meeting/queryById',
      mockPath: '/jt/meeting/queryById',
      desc: '查询会议附件'
    },
    {
      name: 'exportInventoryApi',
      method: 'POST',
      path: '/jt/asset/storehouse/export',
      mockPath: '/jt/asset/storehouse/export',
      desc: '库存导出'
    },
    {
      name: 'getCompanyListaApi',
      method: 'GET',
      path: '/enterprise/queryById',
      mockPath: '/enterprise/queryById',
      desc: '查询企业信息'
    }
  ]
}
