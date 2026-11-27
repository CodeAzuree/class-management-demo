const { createApp, computed, nextTick, onMounted, reactive, ref, watch } = Vue
const { ElMessage, ElMessageBox } = ElementPlus

const menu = [
  { label: '首页', icon: 'home-filled' },
  { label: '数据看板', icon: 'document-copy' },
  { label: '题库管理', icon: 'document-copy', children: true },
  { label: '作业管理', icon: 'reading', children: true },
  { label: '班级管理', icon: 'school', active: true },
  { label: '入学测试', icon: 'tickets', children: true },
  { label: '学员管理', icon: 'user', children: true },
  { label: '教学资料', icon: 'folder', children: true },
  { label: '系统管理', icon: 'setting', children: true },
  { label: '基础设施', icon: 'monitor', children: true }
]

const teachingRoles = [
  { key: 'headTeacherName', role: '任课教师' },
  { key: 'academicAssistantName', role: '学术助教' }
]

const assignmentTypes = [
  { value: 'bank', label: '题库作业', content: '题库' },
  { value: 'group', label: '题型训练', content: '题组' },
  { value: 'mock', label: '整套模考', content: '试卷' },
  { value: 'custom', label: '自定义作业' }
]
const assignmentContents = {
  bank: [
    { id: 'bank-1', title: '剑桥雅思19 Test 2 Section 1 (Guitar Group)', subject: '听力', count: 10 },
    { id: 'bank-2', title: '2026年11月 Reading · 摘要填空', subject: '阅读', count: 13 },
    { id: 'bank-3', title: '剑桥雅思18 Test 1 Section 2 · 地图题', subject: '听力', count: 10 }
  ],
  group: [
    { id: 'group-1', title: '听力表格填空专项', subject: '听力', count: 10 },
    { id: 'group-2', title: '阅读判断题专项', subject: '阅读', count: 13 }
  ],
  mock: [
    { id: 'mock-1', title: '剑桥雅思19 Test 2', subject: '听力、阅读', count: 80 },
    { id: 'mock-2', title: '11月阶段测试 · 雅思听读', subject: '听力、阅读', count: 40 }
  ]
}

const finishLabels = ['未开始', '进行中', '已完成']
const finishTags = ['info', 'warning', 'success']
const pageSizes = [10, 20, 50]
const matrixPageSizes = [5, 10, 20]
const calendarMonth = new Date(2026, 10, 1)
const compactBody = { padding: '10px' }
const emptyAdvancedFilters = () => ({ finish: null, grading: null, subjectCateName: null, typeName: null, dateField: 'endTime', dates: null })
const defaultFilters = () => ({ title: '', creator: null, attribute: null, ...emptyAdvancedFilters() })
const matrixFinishFilters = [
  { value: 'pending', label: '有学员待完成' },
  { value: 'none', label: '未完成' },
  { value: 'partial', label: '部分完成' },
  { value: 'all', label: '全部完成' }
]
const matrixGradingFilters = [
  { value: 'pending', label: '有学员待批改' },
  { value: 'none', label: '未批改' },
  { value: 'partial', label: '部分批改' },
  { value: 'all', label: '已批改' }
]

function classOptionLabel({ classNo, className }) {
  return className ? classNo + ' · ' + className : classNo
}

function scoreText(score) {
  if (score === null || score === undefined || score === '') return '--'
  const number = Number(score)
  if (Number.isNaN(number)) return String(score)
  return Number.isInteger(number) ? String(number) : number.toFixed(2)
}

function completedRecord(assignment, student) {
  return assignment.records[student.studentId] ?? {
    ...student,
    userId: student.studentId,
    studentSno: student.studentNo,
    finishStatus: 0,
    gradingStatus: 0,
    score: null,
    homeworkRecordId: null
  }
}

function summarize(assignment, students) {
  const result = { total: students.length, finished: 0, graded: 0, awaitingGrading: 0 }
  for (const student of students) {
    const record = assignment.records[student.studentId]
    if (record?.finishStatus === 2) {
      result.finished++
      if (record.gradingStatus !== 2) result.awaitingGrading++
    }
    if (record?.gradingStatus === 2) result.graded++
  }
  return result
}

function matchesMatrixStatus(filter, count, total, pending) {
  if (!filter) return true
  if (filter === 'pending') return pending > 0
  if (!total) return false
  if (!count) return filter === 'none'
  return filter === (count === total ? 'all' : 'partial')
}

function detailHref(assignment) {
  return `#/homework/detail/${encodeURIComponent(assignment.id)}`
}

function reportRecordId(assignment, record) {
  if (record?.finishStatus !== 2) return null
  return assignment.typeName === '自定义作业' ? record.homeworkRecordId : record.recordId
}

function reportHref(assignment, record) {
  const id = reportRecordId(assignment, record)
  return id ? `#/homework/report/${encodeURIComponent(assignment.id)}/${encodeURIComponent(id)}` : ''
}

function tooltipSubjectScores(record) {
  const scores = record.subjectScores ?? []
  const overall = scoreText(record.score)
  if (scores.length === 1 && overall !== '--' && overall === scoreText(scores[0].score)) return []
  return scores.filter(subject => scoreText(subject.score) !== '--' || subject.gradingStatus === 0)
}

function subjectScoreText(subject) {
  const score = scoreText(subject.score)
  if (score !== '--') return score
  return subject.gradingStatus === 0 ? '待批改' : '—'
}

function recordTitle(assignment, student, record) {
  const grade = record.gradingStatus === 2 ? '已批改' : '未批改'
  const score = scoreText(record.score)
  return `${student.studentName} · ${assignment.title} · ${finishLabels[record.finishStatus]} · ${grade}${score === '--' ? '' : ' · 得分 ' + score}`
}

function readRoute() {
  const hash = location.hash
  const [path, query] = hash.slice(1).split('?')
  const detail = path.match(/^\/homework\/detail\/([a-zA-Z0-9-]+)$/)
  if (detail) return { hash, view: 'detail', id: detail[1], student: new URLSearchParams(query).get('student') }
  const report = path.match(/^\/homework\/report\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9-]+)$/)
  if (report) return { hash, view: 'report', id: report[1], reportId: report[2] }
  return { hash, view: 'class', id: null }
}

function emptyAssignForm() {
  return {
    subjectCateName: '雅思', type: 'bank', title: '', attribute: 'normal', classId: null,
    scope: 'all', studentIds: [], lesson: null, grader: 'demo-t-1',
    dates: ['2026-11-25 18:00', '2026-11-26 23:59'], contentId: '', customContent: ''
  }
}

const app = createApp({
  setup() {
    const { classes, attributes } = demoData
    const assignments = ref([...demoData.assignments])
    const selectedClassId = ref(classes[0].classId)
    const selectedClass = computed(() => classes.find(item => item.classId === selectedClassId.value))
    const classAffiliation = computed(() => {
      const { orgName, campusName, businessModeName } = selectedClass.value ?? {}
      return [orgName, campusName, businessModeName].filter(Boolean).join(' · ')
    })
    const activeTab = ref('homework')
    const collapsed = ref(false)
    const roster = computed(() => selectedClass.value?.students ?? [])
    const teachingStaff = computed(() => teachingRoles
      .map(({ role, key }) => ({ role, name: selectedClass.value?.[key] }))
      .filter(({ name }) => name))

    const titleInput = ref('')
    const filters = reactive(defaultFilters())
    const advancedPopover = ref(null)
    const advancedFilterCount = computed(() => [
      filters.finish, filters.grading, filters.subjectCateName, filters.typeName, filters.dates?.length
    ].filter(Boolean).length)
    const isFiltered = computed(() => !!(filters.title || filters.creator || filters.attribute || advancedFilterCount.value))
    const classAssignments = computed(() => assignments.value
      .filter(item => item.classId === selectedClassId.value && item.publishStatus === 1))
    const teachers = computed(() => {
      const creators = new Set(classAssignments.value.map(item => item.creator))
      return demoData.teachers.filter(teacher => creators.has(teacher.id))
    })
    const subjectCategories = computed(() => [...new Set(classAssignments.value.map(item => item.subjectCateName).filter(Boolean))])
    const availableTypes = computed(() => [...new Set(classAssignments.value.map(item => item.typeName).filter(Boolean))])
    const matrixEmptyText = computed(() => {
      if (!roster.value.length) return '暂无在班学员'
      return classAssignments.value.length ? '没有符合筛选条件的作业' : '该班级暂无作业'
    })
    const matrixColumns = computed(() => {
      const { title, attribute, dates, dateField, subjectCateName, typeName, creator, finish, grading } = filters
      const keyword = title.toLowerCase()
      const currentIds = new Set(roster.value.map(student => student.studentId))
      return classAssignments.value
        .filter(assignment => {
          const date = assignment[dateField]?.slice(0, 10)
          return (!keyword || assignment.title.toLowerCase().includes(keyword))
            && (!attribute || assignment.attribute === attribute)
            && (!dates?.length || (date >= dates[0] && date <= dates[1]))
            && (!subjectCateName || assignment.subjectCateName === subjectCateName)
            && (!typeName || assignment.typeName === typeName)
            && (!creator || assignment.creator === creator)
        })
        .sort((first, second) => second.startTime.localeCompare(first.startTime))
        .flatMap(assignment => {
          const students = assignment.assignedStudents.filter(student => currentIds.has(student.studentId))
          const { total, finished, graded, awaitingGrading } = summarize(assignment, students)
          const awaitingCompletion = total - finished
          if (!matchesMatrixStatus(finish, finished, total, awaitingCompletion)
            || !matchesMatrixStatus(grading, graded, total, awaitingGrading)) return []
          return [{
            assignment,
            currentAssignedIds: new Set(students.map(student => student.studentId)),
            awaitingCompletion,
            awaitingGrading
          }]
        })
    })

    const overviewPage = ref(1)
    const overviewSize = ref(10)
    const matrixPage = ref(1)
    const matrixSize = ref(10)
    const pageOf = (data, page, size) => data.slice((page - 1) * size, page * size)
    const overviewStudents = computed(() => pageOf(roster.value, overviewPage.value, overviewSize.value))
    const matrixFirstStudent = computed(() => (matrixPage.value - 1) * matrixSize.value + 1)
    const matrixLastStudent = computed(() => Math.min(matrixPage.value * matrixSize.value, roster.value.length))
    const matrixRows = computed(() => pageOf(roster.value, matrixPage.value, matrixSize.value).map(student => ({
      student,
      cells: matrixColumns.value.map(({ assignment, currentAssignedIds }) => {
        const record = currentAssignedIds.has(student.studentId) ? completedRecord(assignment, student) : null
        return {
          assignment,
          record,
          reportLink: reportHref(assignment, record),
          subjectScores: record ? tooltipSubjectScores(record) : []
        }
      })
    })))
    watch(overviewSize, () => { overviewPage.value = 1 })

    const content = ref(null)
    const matrixViewport = ref(null)
    const detailHeading = ref(null)
    const scrollLeftAvailable = ref(false)
    const scrollRightAvailable = ref(false)
    const hasHorizontalOverflow = computed(() => scrollLeftAvailable.value || scrollRightAvailable.value)
    const scrollPositions = { mainTop: 0, matrixLeft: 0 }
    const tabScroll = { homework: 0, overview: 0 }

    function updateColumnNavigation() {
      const viewport = matrixViewport.value
      scrollLeftAvailable.value = !!viewport && viewport.scrollLeft > 1
      scrollRightAvailable.value = !!viewport && viewport.scrollWidth - viewport.clientWidth - viewport.scrollLeft > 1
    }

    function scrollColumns(direction) {
      const viewport = matrixViewport.value
      const column = viewport?.querySelector('.assignment-heading')
      if (!column) return
      viewport.scrollBy({
        left: direction * column.offsetWidth,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      })
    }

    watch(matrixViewport, (viewport, previous, onCleanup) => {
      updateColumnNavigation()
      if (!viewport) return
      const observer = new ResizeObserver(updateColumnNavigation)
      observer.observe(viewport)
      observer.observe(viewport.querySelector('table'))
      onCleanup(() => observer.disconnect())
    })

    function resetMatrixPosition() {
      scrollPositions.matrixLeft = 0
      matrixViewport.value?.scrollTo(0, 0)
    }

    function resetMatrixPage() {
      matrixPage.value = 1
      resetMatrixPosition()
    }

    function changeMatrixPage(page) {
      matrixPage.value = page
      content.value?.scrollTo({ top: 0 })
    }

    function changeMatrixSize(size) {
      matrixSize.value = size
      changeMatrixPage(1)
    }

    watch(filters, resetMatrixPage)

    function onClassChange() {
      overviewPage.value = 1
      tabScroll.homework = 0
      tabScroll.overview = 0
      const classOptions = {
        creator: teachers.value.map(teacher => teacher.id),
        subjectCateName: subjectCategories.value,
        typeName: availableTypes.value
      }
      for (const [field, options] of Object.entries(classOptions)) {
        if (!options.includes(filters[field])) filters[field] = null
      }
      closeAdvancedFilters()
      if (activeTab.value === 'overview' && !selectedClass.value) activeTab.value = 'homework'
      content.value?.scrollTo(0, 0)
      resetMatrixPage()
    }

    function onTabChange(tab) {
      closeAdvancedFilters()
      tabScroll[tab === 'overview' ? 'homework' : 'overview'] = content.value?.scrollTop ?? 0
      if (tab === 'overview' && matrixViewport.value) scrollPositions.matrixLeft = matrixViewport.value.scrollLeft
      nextTick(() => {
        content.value?.scrollTo(0, tabScroll[tab])
        if (tab === 'homework') matrixViewport.value?.scrollTo(scrollPositions.matrixLeft, 0)
      })
    }

    function searchHomework(event) {
      if (event?.isComposing) return
      filters.title = titleInput.value.trim()
    }

    function clearHomeworkTitle() {
      titleInput.value = ''
      searchHomework()
    }

    function resetFilters() {
      titleInput.value = ''
      Object.assign(filters, defaultFilters())
      resetMatrixPage()
    }

    function resetAdvancedFilters() {
      Object.assign(filters, emptyAdvancedFilters())
    }

    function closeAdvancedFilters() {
      advancedPopover.value?.hide()
    }

    const route = ref(readRoute())
    const routeTitle = computed(() => ({
      class: '班级管理', detail: '作业详情', report: '作业详细报告'
    })[route.value.view])
    const detailFilters = reactive({ finish: null, grading: null })
    const detailAssignment = computed(() => assignments.value.find(item => item.id === route.value.id))
    const activeReport = computed(() => {
      const assignment = detailAssignment.value
      if (route.value.view !== 'report' || !assignment) return null
      return Object.values(assignment.records).find(record => reportRecordId(assignment, record) === route.value.reportId) ?? null
    })
    const reportBackLabel = computed(() => route.value.view === 'report' && history.state?.fromDetailDemo
      ? '返回作业详情' : '返回班级管理')
    const detailSummary = computed(() => summarize(detailAssignment.value, detailAssignment.value.assignedStudents))
    const detailRows = computed(() => (detailAssignment.value?.assignedStudents ?? [])
      .map(student => completedRecord(detailAssignment.value, student))
      .filter(record => (detailFilters.finish == null || record.finishStatus === detailFilters.finish)
        && (detailFilters.grading == null || record.gradingStatus === detailFilters.grading)))

    function resetDetailFilters() {
      detailFilters.finish = null
      detailFilters.grading = null
    }

    function detailRowClass({ row }) {
      return row.studentId === route.value.student ? 'focused-student' : ''
    }

    function updateRoute({ initial = false } = {}) {
      const next = readRoute()
      const previous = route.value
      if (!initial && next.hash === previous.hash) return
      if (!initial && !previous.id && next.id) {
        scrollPositions.mainTop = content.value?.scrollTop ?? 0
        if (matrixViewport.value) scrollPositions.matrixLeft = matrixViewport.value.scrollLeft
      }
      route.value = next
      if (next.view === 'detail' && previous.view !== 'report') resetDetailFilters()
      document.title = `${routeTitle.value} · 新航道4R系统`

      nextTick(() => {
        if (route.value.hash !== next.hash) return
        if (next.id) {
          content.value?.scrollTo(0, 0)
          detailHeading.value?.focus({ preventScroll: true })
          if (next.student) {
            requestAnimationFrame(() => {
              if (route.value.hash !== next.hash) return
              const rows = content.value?.querySelectorAll('[data-detail-student]') ?? []
              const focused = Array.from(rows).find(row => row.dataset.detailStudent === next.student)
              const viewport = content.value
              if (focused && viewport && focused.getBoundingClientRect().bottom > viewport.getBoundingClientRect().bottom) {
                focused.scrollIntoView({ block: 'nearest', inline: 'nearest' })
              }
            })
          }
        } else {
          content.value?.scrollTo(0, scrollPositions.mainTop)
          matrixViewport.value?.scrollTo(scrollPositions.matrixLeft, 0)
        }
      })
    }

    onMounted(() => {
      updateRoute({ initial: true })
      window.addEventListener('popstate', () => updateRoute())
      window.addEventListener('hashchange', () => updateRoute())
    })

    function openHomeworkPage(event, href) {
      if (!href || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (location.hash === href) return
      history.pushState({ fromClassDemo: !route.value.id, fromDetailDemo: route.value.view === 'detail' }, '', href)
      updateRoute()
    }

    function backToClass() {
      if (!route.value.id) return
      if (history.state?.fromClassDemo) {
        history.back()
      } else {
        history.replaceState(null, '', '#/class-management')
        updateRoute()
      }
    }

    function backFromReport() {
      if (history.state?.fromDetailDemo) history.back()
      else backToClass()
    }

    const assignVisible = ref(false)
    const assignForm = reactive(emptyAssignForm())
    const assignClass = computed(() => classes.find(item => item.classId === assignForm.classId))
    const assignStudents = computed(() => assignClass.value?.students ?? [])
    const assignmentContentLabel = computed(() => assignmentTypes.find(item => item.value === assignForm.type)?.content)
    const selectedContent = computed(() => assignmentContents[assignForm.type]?.find(item => item.id === assignForm.contentId))
    let nextDemoId = 300
    watch(() => assignForm.type, () => { assignForm.contentId = '' })

    function openAssign(source) {
      Object.assign(assignForm, emptyAssignForm(), {
        classId: source?.classId ?? selectedClassId.value,
        title: source?.title ?? '',
        attribute: source?.attribute ?? 'normal'
      })
      assignVisible.value = true
    }

    function onAssignClassChange() {
      assignForm.studentIds = []
      assignForm.lesson = null
    }

    function showAssignmentPreview(title) {
      if (!title?.trim()) {
        ElMessage.warning('请先填写作业标题')
        return
      }
      ElMessageBox.alert('此入口在实际系统中打开现有作业预览。', title, { confirmButtonText: '关闭' }).catch(() => {})
    }

    function validateAssignment(assignedStudents) {
      if (!assignForm.title.trim()) return '请输入作业标题'
      if (!assignClass.value) return '请选择班级'
      if (!assignedStudents.length) return '请至少选择一位在班学员'
      if (assignForm.attribute === 'stage' && !assignForm.lesson) return '阶段测试需要关联课程'
      if (!assignForm.grader) return '请选择批改老师'
      if (!assignForm.dates?.[0] || !assignForm.dates?.[1]) return '请选择作业起止时间'
      if (assignForm.type === 'custom' && !assignForm.customContent.trim()) return '请输入作业内容'
      if (assignForm.type !== 'custom' && !selectedContent.value) return `请选择${assignmentContentLabel.value}`
      return null
    }

    function publishAssignment() {
      const assignedStudents = assignForm.scope === 'all' ? [...assignStudents.value]
        : assignStudents.value.filter(student => assignForm.studentIds.includes(student.studentId))
      const error = validateAssignment(assignedStudents)
      if (error) {
        ElMessage.warning(error)
        return
      }
      const creator = demoData.teachers[0]
      const grader = demoData.teachers.find(teacher => teacher.id === assignForm.grader)
      const selection = selectedContent.value
      const [startTime, endTime] = assignForm.dates
      const newAssignment = {
        id: `demo-hw-${++nextDemoId}`,
        classId: assignForm.classId,
        classNo: assignClass.value.classNo,
        title: assignForm.title.trim(),
        attribute: assignForm.attribute,
        attributeName: attributes.find(option => option.value === assignForm.attribute).label,
        creator: creator.id,
        creatorName: creator.name,
        teacherNames: [grader.name],
        typeName: assignmentTypes.find(item => item.value === assignForm.type).label,
        subjectCateName: assignForm.subjectCateName,
        subject: selection?.subject ?? '—',
        questionCount: selection?.count ?? 0,
        startTime,
        endTime,
        publishStatus: 1,
        assignedStudents,
        records: {}
      }
      assignments.value.push(newAssignment)
      assignVisible.value = false

      if (newAssignment.classId !== selectedClassId.value) {
        ElMessage.success(`已在演示中布置至班级 ${newAssignment.classNo}，切换班级可查看`)
      } else if (!matrixColumns.value.some(column => column.assignment.id === newAssignment.id)) {
        ElMessage.success('已在演示中布置作业，重置筛选可查看')
      } else {
        ElMessage.success('已在演示中布置作业，可在班级作业查看')
      }
    }

    return {
      menu, classes, collapsed, selectedClassId, selectedClass, classOptionLabel, activeTab, roster, classAffiliation,
      teachingStaff, overviewPage, overviewSize, overviewStudents, matrixPage, matrixSize,
      pageSizes, matrixPageSizes, changeMatrixSize, changeMatrixPage, calendarMonth, compactBody, onClassChange, onTabChange,
      titleInput, filters, attributes, teachers, searchHomework, clearHomeworkTitle, resetFilters, isFiltered, classAssignments,
      advancedPopover, advancedFilterCount, resetAdvancedFilters, closeAdvancedFilters,
      matrixFinishFilters, matrixGradingFilters,
      subjectCategories, availableTypes,
      matrixEmptyText, matrixColumns, matrixRows, matrixFirstStudent, matrixLastStudent,
      finishLabels,
      finishTags, scoreText, detailHref, reportHref, recordTitle, subjectScoreText, content, matrixViewport, hasHorizontalOverflow,
      scrollLeftAvailable, scrollRightAvailable, updateColumnNavigation, scrollColumns,
      route, routeTitle, detailHeading, detailAssignment, detailSummary, detailRows, detailFilters, detailRowClass,
      activeReport, reportBackLabel, backFromReport, resetDetailFilters, openHomeworkPage, backToClass,
      showAssignmentPreview, openAssign,
      assignVisible, assignForm, assignStudents, assignmentTypes, assignmentContents,
      assignmentContentLabel, allTeachers: demoData.teachers, onAssignClassChange, publishAssignment
    }
  }
})

app.component('demo-icon', {
  props: { name: { type: String, required: true } },
  setup(props) {
    return () => {
      const icon = demoIcons[props.name]
      return Vue.h('svg', {
        class: 'demo-icon', viewBox: icon.box, innerHTML: icon.body, 'aria-hidden': 'true', focusable: 'false'
      })
    }
  }
})

app.use(ElementPlus, { locale: ElementPlusLocaleZhCn }).mount('#app')
