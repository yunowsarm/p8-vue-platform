<template>
  <div class="container" :style="{ '--opinion-height': opinionHeight + 'px' }">
    <div class="approveContent">
      <common-tabs class="custom-tabs"
                   type="border-card"
                   :active-tabs="activeTabs"
                   :hasFullScreen="true"
                   :keepBottom="true"
                   @tab-click="tabsClick"
                   @isFullScreen="isFullScreen"
                   :tabs-data="tabs">
        <template #approval>
          <component ref="approveContent"
                     class="approveComponent"
                     :style="{ height: tabsHeight }"
                     :is="componentUrl"
                     :searchParams="searchParams"
                     v-if="componentsParams"
                     :code="componentsParams.code"
                     :data-view-id="componentsParams.dataViewId"
                     :record="{ desformCode: componentsParams.codeForm }"
                     :permission-vo="componentsParams.permissionVo"
                     :layout-config="componentsParams"
                     v-bind="formCompProp"
                     :kanban-config="componentsParams" />
          <component ref="approveContent"
                     :style="{ height: tabsHeight }"
                     :searchParams="searchParams"
                     :selected-approval="selectedApproval"
                     :curr-entity-id="currEntityId"
                     v-else-if="formComp != null && formComp != ''"
                     :is="componentLoader"
                     v-bind="formCompProp"
                     :approval-result="formData.approvalResult"
                     @approve-submit="approveSubmit"
                     @selection-ids="selectionIdsByApprovalResult" />
        </template>
        <template #bpmn>
          <bpm-view v-if="selectedApproval.processDefId !== '' && activeTabs == 'bpmn'"
                    :style="{ height: tabsHeight, margin: '0px 0px 2px -333px !important;'}"
                    :isSmartForm="true"
                    :process-obj="{
              processDefinitionId: selectedApproval.processDefId,
              processInstanceId: selectedApproval.processInstId
            }"
                    @getIsWarnApprove="getIsWarnApprove"></bpm-view>
        </template>
        <template #history>
          <ProcessHistoryList v-if="processInstId && activeTabs == 'history'"
                              :table-api="historyDataApi"
                              :columns="historyColumns"
                              :process-inst-id="processInstId"
                              :business-key="businessKey"
                              ref="ProcessHistory"
                              :style="{ height: historyHeight + 'px' }"
                              :table-flex="tableFlex"></ProcessHistoryList>
        </template>
      </common-tabs>
    </div>
    <div class="opinion-divider"
         role="separator"
         tabindex="0"
         aria-label="调整审批意见区高度"
         :aria-valuemin="150"
         :aria-valuemax="maxOpinionHeight"
         :aria-valuenow="opinionHeight"
         title="上下拖动调整审批意见区高度，双击恢复默认"
         @pointerdown="startResize"
         @pointermove="resizeOpinion"
         @lostpointercapture="finishResize"
         @keydown.up.prevent="adjustHeight(opinionHeight + 20)"
         @keydown.down.prevent="adjustHeight(opinionHeight - 20)"
         @dblclick="adjustHeight(227)"></div>
    <div class="approveTitle">
      <template title="填写审批意见">
        <div class="contentTitle">
          <i class="el-icon-edit-outline"></i>
          填写审批意见{{ signText }}
          <previous-opinions v-if="selectedApproval.processInstId"
                             :key="selectedApproval.processInstId + '-' + selectedApproval.processTaskId"
                             :approval="selectedApproval" />
          <el-button v-for="department in leaseOpinionDepartments"
                     :key="department"
                     type="text"
                     size="mini"
                     @click="insertLeaseOpinion(department)">插入{{ department }}模板</el-button>
        </div>
        <div class="opinion-form">
          <form-list v-if="formValidate"
                     ref="form"
                     label-width="120px"
                     @rendered="rendered"
                     @saved="saved"
                     :data-source="dataSource"
                     :exist-default-btn="false"
                     :api="saveApi"
                     :is-custom-validate="isCustomValidate"
                     @custom-validate="customValidate"
                     :form="formData"
                     @form-data-change="formDataChange">
            <template #uploadFiles>
              <div class="edit-outputdata-view">
                <ul class="file-list">
                  <li v-for="item in formData.uploadFiles"
                      :key="item.id">
                    <p>
                      <span class="filename"
                            @click="downloadOutputRequsetFile(item)">
                        {{ item.fileName }}
                      </span>
                    </p>
                  </li>
                </ul>
              </div>
            </template>
          </form-list>
        </div>
      </template>
      <el-row>
        <!-- <el-col :span="20" class="flex-left">
                  {{selectedApproval.processName}}{{selectedApproval.startTime}}
              </el-col> -->
        <el-col :span="24"
                style="text-align: right">
          <el-button style="margin: 8px 10px 0 0"
                     type="primary"
                     @click="handleSubmit">提交审批</el-button>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script>
import BpmView from '@/views/components/processDialogView/ApprovalDiagram'
import PreviousOpinions from '@/views/components/processDialogView/PreviousOpinions'
// import { axiosRequestSucessFunc } from '@/config/interceptors/axios'
import { P8Form as FormList, Row, Col, Button, P8TreeSelect as TreeSelect, P8Dialog as CommonDialog, P8Tabs as CommonTabs } from 'p8-components-ui'
import ProcessHistoryList from '@/views/Framework/BusinessActivity/ProcessApproval/processHistoryList.vue'
import leaseOpinion from '@/views/Framework/BusinessActivity/ProcessApproval/leaseOpinion'
export default {
  mixins: [leaseOpinion],
  name: 'Approval',
  components: {
    PreviousOpinions,
    TreeSelect,
    FormList,
    BpmView,
    'el-row': Row,
    'el-col': Col,
    'el-button': Button,
    CommonDialog,
    ProcessHistoryList,
    CommonTabs
  },
  props: {
    searchParams: {
      type: Object,
      default: () => { }
    },
    selectedApproval: {
      type: Object,
      default: () => { }
    }
  },
  data () {
    return {
      panelHeight: document.documentElement.clientHeight - 60,
      preferredHeight: 227,
      fullScreen: false,
      saveApi: 'PersonalProcessApproval.saveResult',
      formComp: '',
      currEntityId: '',
      formCompProp: {},
      businessId: '',
      formValidate: false,
      isCustomValidate: true,
      processKey: '',
      taskId: '',
      ar: ['domainCoordination', 'planCoordination', 'planApproveRelease'],
      updatePlanDataSource: ['domainCoordination', 'planCoordination', 'planApproveRelease'],
      historyDataApi: undefined,
      historyColumns: undefined,
      historyColumnsTemp: [
        {
          title: '序号',
          type: 'index',
          align: 'center',
          headerAlign: 'center'
        },
        {
          title: '计划名称',
          dataIndex: 'businessChildName',
          sortable: false,
          align: 'left'
        },
        {
          title: '审批意见',
          dataIndex: 'opinion',
          sortable: false,
          align: 'left'
        },
        {
          title: '审批结果',
          dataIndex: 'yesOrNo',
          sortable: false,
          width: '100px',
          align: 'center'
        },
        {
          title: '审批人',
          dataIndex: 'approveUser',
          sortable: false,
          width: '100px',
          align: 'center'
        },
        {
          title: '审批节点',
          dataIndex: 'processTaskName',
          sortable: false,
          align: 'center'
        },
        {
          title: '审批时间',
          dataIndex: 'approvalTime',
          sortable: false,
          width: '140px',
          align: 'center'
        }
      ],
      isWarnApprove: '',
      taskNodeList: [],
      planInfoArray: [],
      approvalResultText: '操作',
      dialogConfig: {
        beforeClose: this.handleCancel,
        destroyOnClose: 'true',
        modal: false
      },
      saveParams: {},
      sourceTemplate: {
        processInstanceEl: {
          type: 'text',
          labelText: '审批流程',
          fieldName: 'businessName',
          disabled: true,
          colLayout: 'singleCol',
          fieldConfig: {
            disabled: true
          }
        },
        approveNode: {
          type: 'select',
          labelText: '审批节点',
          fieldName: 'nextTaskNodeId',
          options: [],
          multiple: false,
          disabled: true,
          placeholder: '选择节点',
          colLayout: 'doubleCol',
          fieldConfig: {
            disabled: true
          }
        },
        approveNodeUsers: {
          type: 'treeSelect',
          labelText: '审批人',
          fieldName: '',
          placeholder: '选择节点审批人',
          colLayout: 'doubleCol',
          treeData: []
        }
      },
      formData: {
        taskId: '',
        processInstance: '',
        approvalResult: '',
        processKey: '',
        officeResult: '',
        officeResultText: '',
        approvalParams: '',
        sendMsg: '',
        businessKey: '',
        approveData: {},
        approvalComment: undefined,
        uploadFiles: []
      },
      processInstId: '',
      businessKey: '',
      signText: '',
      dataSource: [],
      dataSourceDefault: [
        {
          type: 'radio', // 控件类型
          labelText: '审批结果', // 控件显示的文本
          fieldName: 'approvalResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            },
            {
              label: '驳回',
              value: '0'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'textarea',
          labelText: '审批意见',
          fieldName: 'approvalComment',
          colLayout: 'singleCol',
          placeholder: '请输入审批意见'
        }
      ],
      dataSourceDefaultPlan: [
        {
          type: 'radio', // 控件类型
          labelText: '审批结果', // 控件显示的文本
          fieldName: 'approvalResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            },
            {
              label: '完善计划',
              value: '0'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'textarea',
          labelText: '审批意见',
          fieldName: 'approvalComment',
          colLayout: 'singleCol',
          placeholder: '请输入审批意见'
        }
      ],
      dataSourceSign: [
        {
          type: 'radio', // 控件类型
          labelText: '会签结果', // 控件显示的文本
          fieldName: 'approvalResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'textarea',
          labelText: '会签意见',
          fieldName: 'approvalComment',
          colLayout: 'singleCol',
          placeholder: '请输入会签意见'
        }
      ],
      dataSourceTemp: [
        {
          type: 'radio', // 控件类型
          labelText: '审批结果', // 控件显示的文本
          fieldName: 'approvalResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            },
            {
              label: '完善计划',
              value: '0'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'textarea',
          labelText: '审批意见',
          fieldName: 'approvalComment',
          colLayout: 'singleCol',
          placeholder: '请输入审批意见'
        },
        {
          type: 'radio',
          labelText: '所长办公会审议',
          fieldName: 'officeResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            },
            {
              label: '不通过',
              value: '0'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'upload',
          labelText: '上传附件',
          fieldName: 'uploadFiles',
          colLayout: 'singleCol',
          uploadConfig: {
            // drag: true// 上传附件按钮形式：单击或拖动到某区域上传设置为'drag:true'，单击按钮上传不做设置
          },
          listType: 'text' // 带密级的上传附件为'secret'，不带密级的listType分为'text'、'picture'、'picture-card'
        }
      ],
      dataSourceTempView: [
        {
          type: 'radio', // 控件类型
          labelText: '审批结果', // 控件显示的文本
          fieldName: 'approvalResult',
          colLayout: 'singleCol',
          options: [
            {
              label: '通过',
              value: '1'
            },
            {
              label: '完善计划',
              value: '0'
            }
          ],
          rules: [
            {
              required: true,
              message: '必填'
            }
          ]
        },
        {
          type: 'textarea',
          labelText: '审批意见',
          fieldName: 'approvalComment',
          colLayout: 'singleCol',
          placeholder: '请输入审批意见'
        },
        {
          type: 'view',
          labelText: '所长办公会审议',
          fieldName: 'officeResultText',
          colLayout: 'singleCol'
        },
        {
          type: 'blank',
          labelText: '型号调度上传文件',
          fieldName: 'uploadFiles',
          slotName: 'uploadFiles',
          colLayout: 'singleCol'
        }
      ],
      tabs: [
        {
          label: '审批内容',
          name: 'approval',
          icon: 'icon-shenpineirong'
        },
        {
          label: '流程跟踪视图',
          name: 'bpmn',
          icon: 'icon-liuchenggenzongshitu'
        },
        {
          label: '审批历史',
          name: 'history',
          icon: 'icon-shenpilishi'
        }
      ],
      activeTabs: 'approval',
      tableFlex: 315,
      componentsParams: null,
      asyncComponents: ''
    }
  },
  computed: {
    maxOpinionHeight () {
      return Math.max(150, this.panelHeight - 260)
    },
    opinionHeight () {
      return Math.min(this.preferredHeight, this.maxOpinionHeight)
    },
    tabsHeight () {
      return Math.max(100, this.panelHeight - this.opinionHeight - 70) + 'px'
    },
    historyHeight () {
      return this.fullScreen ? document.documentElement.clientHeight - 100 : Math.max(140, this.panelHeight - this.opinionHeight - 110)
    },
    componentLoader () {
      const comp = this.formComp

      return () => import('@/views/' + comp)
    },
    componentUrl () {
      if (this.asyncComponents) {
        return () => import(`@/views/${this.asyncComponents}.vue`)
      }
    }
  },
  watch: {
    selectedApproval: {
      deep: true,
      handler: function (newV, oldV) {
        this.formComp = ''
        this.processInstId = newV.processInstId
        this.businessKey = newV.businessKey
        this.processKey = newV.processKey
        this.taskId = newV.processTaskId

        if (this.ar.indexOf(this.processKey) !== -1) {
          this.historyColumns = this.historyColumnsTemp
          this.historyDataApi = 'PersonalProcessApproval.customHistoryList'
        } else {
          this.historyColumns = undefined
          this.historyDataApi = 'PersonalProcessApproval.processHistoryList'
        }

        this.approvalResultText = '操作'
        this.loadFormKey()
        this.loadApprovalForm()
      }
    }
  },
  created () {
    this.loadFormKey()
    this.loadApprovalForm()
  },
  mounted () {
    this.panelObserver = new ResizeObserver(([entry]) => {
      this.panelHeight = entry.contentRect.height
    })
    this.panelObserver.observe(this.$el)
    this.processKey = this.selectedApproval.processKey
    if (this.ar.indexOf(this.processKey) !== -1) {
      this.historyDataApi = 'PersonalProcessApproval.customHistoryList'
      this.historyColumns = this.historyColumnsTemp
    } else {
      this.historyDataApi = undefined
      this.historyColumns = undefined
    }
    this.processInstId = this.selectedApproval.processInstId
    this.businessKey = this.selectedApproval.businessKey
    this.taskId = this.selectedApproval.processTaskId
  },
  beforeDestroy () {
    this.panelObserver.disconnect()
  },
  methods: {
    startResize (event) {
      if (event.button !== 0 || !event.isPrimary) return
      event.currentTarget.setPointerCapture(event.pointerId)
      this.resizeOrigin = this.opinionHeight + event.clientY
    },
    resizeOpinion (event) {
      if (event.currentTarget.hasPointerCapture(event.pointerId) && this.resizeOrigin != null) {
        this.preferredHeight = Math.min(this.maxOpinionHeight, Math.max(150, this.resizeOrigin - event.clientY))
      }
    },
    finishResize () {
      this.resizeOrigin = null
      this.$nextTick(() => {
        const history = this.$refs.ProcessHistory
        if (history?.$refs.table) history.getPages(this.historyHeight)
      })
    },
    adjustHeight (height) {
      this.preferredHeight = Math.min(this.maxOpinionHeight, Math.max(150, height))
      this.finishResize()
    },
    isFullScreen (flag) {
      this.fullScreen = flag
      this.finishResize()
    },
    tabsClick (val) {
      this.activeTabs = val.name
    },
    getIsWarnApprove (isWarnApprove) {
      this.isWarnApprove = isWarnApprove
    },
    handleSubmit (e) {
      if (!this.formData.approvalResult) {
        this.$message({ message: '请选择审批结果', type: 'warning' })
        return
      }
      if (this.formData.approvalParams && this.formData.approvalParams === 'canEdit' && !this.formData.officeResult) {
        this.$message({ message: '请选择所长办公会审议结果', type: 'warning' })
        return
      }

      const msg = '确定' + this.approvalResultText + '吗？'
      if (this.approvalResultText === '通过') {
        // 需求管理校验
        if (this.$refs.approveContent.formType) {
          this.$refs.approveContent.handleSubmit()
          if (!this.$refs.approveContent.saveType) {
            return
          }
        }
      }
      if (this.approvalResultText === '驳回') {
        // 需求管理校验
        if (this.$refs.approveContent.formType) {
          this.$refs.approveContent.handleSubmit('驳回')
        }
      }
      const this_ = this

      if (this_.$refs.approveContent.approveCommitVerification instanceof Function) {
        this_.$refs.approveContent.approveCommitVerification(e, msg)
      } else {
        this_
          .$confirm(msg, '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          })
          .then(() => {
            this.$refs.form.handleSubmit(e)
            // let count = this.$store.getters.approvalTotalMsg
            // this.$store.dispatch('setApprovalMessageCount', --count)
            // this.$emit('userCatalogCount')
          })
          .catch(() => { })
      }
    },
    approveSubmit (e, msg) {
      if (msg) {
        this.$confirm(msg, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
          .then(() => {
            this.$refs.form.handleSubmit(e)
          })
          .catch(() => { })
      } else {
        this.$refs.form.handleSubmit(e)
      }
    },
    customValidate (saveParams) {
      this.saveParams = this.leaseOpinionParams(saveParams)
      this.$refs.form.submitForm(this.saveParams, this.saveApi)
    },
    rendered () {
      // this.$refs.form.setViewFields({ 'none': 'none' })
      this.formData.taskId = this.selectedApproval.processTaskId
      this.formData.processInstance = this.selectedApproval.processInstId
    },
    saved (result) {
      const this_ = this
      if (result && result.isComplete === false) {
        const formCompTemp = this.formComp
        this.formComp = null
        this.formComp = formCompTemp
      } else {
        this_.$emit('approved', this_.formData.taskId)
      }
    },
    isUpdatePlanDataSource () {
      let result = false
      const processKey = this.selectedApproval.processKey
      if (this.updatePlanDataSource.indexOf(processKey) !== -1) {
        result = true
      }
      return result
    },
    loadFormKey () {
      const this_ = this
      if (this.isUpdatePlanDataSource()) {
        this_.dataSource = this_.dataSourceDefaultPlan
      } else {
        this_.dataSource = this_.dataSourceDefault
      }
      this_.formData.approvalParams = ''
      this_.formData.sendMsg = ''
      this_.signText = ''
      this.$api['PersonalProcessApproval.getApproveContentViewUrl']({ taskId: this.selectedApproval.processTaskId }).then((res) => {
        if (res && res.length > 0) {
          const page = {}
          let inputProp = {}
          this.currEntityId = this.selectedApproval.businessKey
          res.forEach((o) => {
            if (o.variableName === 'approveContentView') {
              page.url = o.value.url

              this_.formComp = o.value.url
              page.code = o.value.code
              const canEnd = o.value.canEnd
              const canEdit = o.value.canEdit
              const canView = o.value.canView
              const sendMsg = o.value.sendMsg
              const sign = o.value.sign
              this_.formData.sendMsg = sendMsg
              if (canEnd && canEnd === 'canEnd') {
                this_.formData.approvalParams = canEnd
              }
              if (canEdit && canEdit === 'canEdit') {
                this_.dataSource = this_.dataSourceTemp
                this_.formData.approvalParams = canEdit
              }
              if (canView && canView === 'canView') {
                this_.dataSource = this_.dataSourceTempView
                this_.formData.approvalParams = canView
              }
              if (sign && sign === 'sign') {
                this_.dataSource = this_.dataSourceSign
                this_.signText = '(会签)'
              }
              this_.loadApprovalFormData()
              inputProp = { ...inputProp, ...o.value }
            }
            inputProp[o.variableName] = o.value
          })

          this_.formCompProp = { ...inputProp, ...page, ...{ taskId: this_.taskId, tableFlex: this.tableFlex, headerVisible: false, pageType: 'view' } }
          if (this_.formCompProp.approveContentView) {
            if (this_.formCompProp.approveContentView.codeForm) {
              this_.componentsParams = this_.formCompProp.approveContentView
            } else {
              this_.componentsParams = this_.formCompProp.approveContentView.formSelector ? JSON.parse(this_.formCompProp.approveContentView.formSelector) : null
            }
            if (this_.componentsParams) {
              this_.asyncComponents = ''
              this_.componentsParams.dataViewId = this_.formCompProp.customBusinessKey ? this_.formCompProp.customBusinessKey : this_.formCompProp.businessKey
              this_.asyncComponents = this_.componentsParams.url
            }
          }
        }
        this_.formValidate = true
      })
    },
    loadApprovalForm () {
      this.formData.approvalComment = this.initialApprovalComment()
      this.formData.approvalResult = this.dataSource[0].options.length === 1 ? '1' : ''
      this.formData.taskId = this.selectedApproval.processTaskId
      this.formData.processInstance = this.selectedApproval.processInstId
      this.formData.processKey = this.selectedApproval.processKey
      this.formData.businessKey = this.selectedApproval.businessKey
    },
    loadApprovalFormData () {
      const this_ = this
      if (this_.formData.approvalParams && (this_.formData.approvalParams === 'canView' || this_.formData.approvalParams === 'canEdit')) {
        this_.$api['ProjectApply.getWholeCopyClearly']({ wholeDescribeId: this_.selectedApproval.businessKey }).then((res) => {
          if (res) {
            this_.formData.officeResult = res.officeResult
            this_.formData.officeResultText = res.officeResultText
            this_.formData.uploadFiles = res.uploadFiles
          }
        })
      } else {
        this_.formData.officeResult = ''
        this_.formData.officeResultText = ''
        this_.formData.uploadFiles = []
      }
    },
    downloadOutputRequsetFile (item) {
      // 输出要求-文件下载
      if (item.id) {
        this.$download(item.id, item.fileName)
      }
    },
    formDataChange (formSub) {
      if (formSub.formData.approvalResult === '1') {
        this.approvalResultText = '通过'
      }
      if (formSub.formData.approvalResult === '0') {
        if (this.isUpdatePlanDataSource()) {
          this.approvalResultText = '完善计划'
        } else {
          this.approvalResultText = '驳回'
        }
      }

      if (formSub.formData.approvalResult === '0' && (this.formData.approvalComment === undefined || this.formData.approvalComment === this.$store.state.project.baseConfig.defaultCommentYes)) {
        // this.formData.approvalComment = this.$store.state.project.baseConfig.defaultCommentNo
        if (this.$store.state.project.baseConfig.defaultCommentNo) {
          this.formData = Object.assign({}, this.formData, { approvalComment: this.$store.state.project.baseConfig.defaultCommentNo })
        }
      }
      if (formSub.formData.approvalResult === '1' && (this.formData.approvalComment === undefined || this.formData.approvalComment === this.$store.state.project.baseConfig.defaultCommentNo)) {
        // this.formData.approvalComment = this.$store.state.project.baseConfig.defaultCommentYes
        if (this.$store.state.project.baseConfig.defaultCommentYes) {
          this.formData = Object.assign({}, this.formData, { approvalComment: this.$store.state.project.baseConfig.defaultCommentYes })
        }
      }
    },
    selectionIdsByApprovalResult (approveData) {
      this.formData.approveData = approveData
    }
  }
}
</script>

<style lang="scss" scoped>
$paddingLeft: 10px;
.container {
  height: 100%;
  z-index: 1;

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) 10px var(--opinion-height);

  .opinion-divider {
    display: grid;
    place-items: center;
    cursor: ns-resize;
    touch-action: none;
    user-select: none;
    background: #f4f9ff;
    &::after {
      content: '';
      width: 46px;
      height: 3px;
      border-radius: 2px;
      background: #a6b9cd;
    }
    &:hover::after, &:focus::after, &:active::after {
      background: #1890ff;
    }
  }
  .approveTitle {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    padding-bottom: 6px;
  }
  .opinion-form {
    overflow: auto;
    ::v-deep .el-textarea__inner {
      min-height: max(50px, calc(var(--opinion-height) - 180px)) !important;
    }
  }
  .approveContent {
    overflow: auto;
    .bpmnDiagram {
      height: 500px;
    }
    .contentBody {
      height: 100%;
    }
  }
}
.approveComponent ::v-deep .formElement .el-col {
  height: unset !important;
}
.custom-tabs {
  height: 100% !important;
  ::v-deep .el-tabs {
    border: none;
    height: 100% !important;
  }
}
.custom-tabs.el-tabs--top {
  height: 100% !important;
  border: 0px;
  box-sizing: border-box;
  ::v-deep .el-tabs__content {
    padding: 0;
    overflow: auto;
  }
  ::v-deep .el-tabs__nav-wrap {
    margin-bottom: 0;
  }
  ::v-deep .el-tabs__nav.is-top {
    background: #f5f7fa;
  }
  ::v-deep .el-row.formBtn {
    border-top: 0px;
  }
}
.edit-outputdata-view {
  background-color: rgba(239, 239, 239, 0.5);
  position: relative;
  min-height: 40px;
  .file-list {
    li {
      box-sizing: border-box;
      list-style: decimal;
      padding: 0 10px;
      margin-left: 20px;
      p {
        margin: 0;
        padding: 0;
      }
      p span.filename {
        text-decoration: underline;
        cursor: pointer;
      }
    }
  }
}
.contentTitle {
  border-bottom: 1px solid #efefef;
  padding-left: $paddingLeft;
  min-height: 40px;
  width: 100%;
  background: #f4f9ff;
  line-height: 40px;
  font-size: 14px;
  box-sizing: border-box;
}
::v-deep .el-tabs--top .el-tabs__content {
  height: calc(100% - 40px);
}
::v-deep .main_content {
  height: 100% !important;
}
::v-deep .main-table {
  height: 100% !important;
}
</style>
