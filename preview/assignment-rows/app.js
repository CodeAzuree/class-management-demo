const { createApp, computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } = Vue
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
  { keys: ['headTeacherName'], role: '授课老师' },
  { keys: ['planningAssistantName', 'academicAssistantName'], role: '助教' }
]
const classSearchHistoryKey = '4r-class-management-recent-searches'
const classSearchHistoryLimit = 5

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

const finishLabels = ['未开始', '待完成', '已完成']
const finishTags = ['info', 'warning', 'success']
const matrixCellStates = {
  graded: { label: '8.50', explanation: '学员已完成作业，老师已批改。无成绩时显示「—」。' },
  'not-open': { label: '未开始', explanation: '尚未到作业开始时间，整行显示「未开始」。' },
  'is-started': { label: '待完成', explanation: '已到开始时间，学员尚未完成作业。' },
  'needs-grading': { label: '待批改', explanation: '学员已完成作业，老师尚未批改。' },
  unassigned: { label: '未布置', explanation: '该学员未收到这份作业。' }
}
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
  { value: 'all', label: '全部批改' }
]
const matrixSortOptions = [
  { value: 'created-desc', label: '默认排序', field: 'createTime', direction: -1 },
  { value: 'deadline-desc', label: '截止时间 ↓', field: 'endTime', direction: -1 },
  { value: 'deadline-asc', label: '截止时间 ↑', field: 'endTime', direction: 1 },
  { value: 'start-desc', label: '开始时间 ↓', field: 'startTime', direction: -1 },
  { value: 'start-asc', label: '开始时间 ↑', field: 'startTime', direction: 1 }
]
const creationTimeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23'
})
const currentShanghaiYear = creationTimeFormat.format(new Date()).slice(0, 4)

function compareAssignmentTime(first, second, { field, direction }) {
  const firstTime = first[field]
  const secondTime = second[field]
  if (!firstTime || !secondTime) return Number(!!secondTime) - Number(!!firstTime)
  return direction * firstTime.localeCompare(secondTime)
}

function formatAssignmentDeadline(value) {
  if (value.slice(0, 4) !== currentShanghaiYear) return value.slice(2, 10)
  const clock = value.slice(11, 16).replace(':', '：')
  return clock ? value.slice(5, 10) + ' ' + clock : value.slice(5, 10)
}

function classOptionLabel({ classNo, className }) {
  return className ? classNo + ' · ' + className : classNo
}

function readClassSearchHistory(classesById) {
  try {
    const saved = JSON.parse(localStorage.getItem(classSearchHistoryKey) ?? '[]')
    if (Array.isArray(saved)) {
      return [...new Set(saved.filter(id => classesById.has(id)))].slice(0, classSearchHistoryLimit)
    }
  } catch {
    // 存储不可用时，本次打开页面仍可使用最近搜索。
  }
  return []
}

function scoreText(score) {
  if (score === null || score === undefined || score === '') return '--'
  const number = Number(score)
  if (Number.isNaN(number)) return String(score)
  return Number.isInteger(number) ? String(number) : number.toFixed(2)
}

function isRecordGraded(record) {
  return record.finishStatus === 2 && record.gradingStatus === 2
}

function gradedScoreText(record) {
  return isRecordGraded(record) ? scoreText(record.score) : '--'
}

function hasAssignmentStarted(assignment, now) {
  return !assignment.startTime || assignment.startTime.replace('T', ' ') <= now
}

function displayedFinishStatus(record, started) {
  if (record.finishStatus === 2) return 2
  return started ? 1 : 0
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
    if (record?.finishStatus !== 2) continue
    result.finished++
    if (record.gradingStatus === 2) result.graded++
    else result.awaitingGrading++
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
  if (!isRecordGraded(record)) return []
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
  const score = gradedScoreText(record)
  const result = score !== '--' ? '得分 ' + score : isRecordGraded(record) ? '暂无成绩' : matrixCellStates['needs-grading'].label
  return `${student.studentName} · ${assignment.title} · ${result}`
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
    const classesById = new Map(classes.map(item => [item.classId, item]))
    const selectedClassId = ref(classes[0]?.classId ?? null)
    const selectedClass = computed(() => classesById.get(selectedClassId.value))
    const selectedClassLabel = computed(() => selectedClass.value ? classOptionLabel(selectedClass.value) : '')
    const classSearchField = ref(null)
    const classSearchText = ref(selectedClassLabel.value)
    const recentClassIds = ref(readClassSearchHistory(classesById))
    const classSearchQuery = computed(() => {
      return classSearchText.value === selectedClassLabel.value ? '' : classSearchText.value.trim().toLowerCase()
    })
    const matchingClasses = computed(() => classes.filter(item => classOptionLabel(item).toLowerCase().includes(classSearchQuery.value)))
    const noClassMatches = computed(() => !!classSearchQuery.value && !matchingClasses.value.length)
    const classAffiliation = computed(() => {
      const { orgName, campusName, businessModeName } = selectedClass.value ?? {}
      return [orgName, campusName, businessModeName].filter(Boolean).join(' · ')
    })
    const activeTab = ref('homework')
    const clock = ref(creationTimeFormat.format(new Date()))
    const collapsed = ref(false)
    const roster = computed(() => selectedClass.value?.students ?? [])
    const teachingStaff = computed(() => teachingRoles
      .map(({ role, keys }) => {
        const names = keys.map(key => selectedClass.value?.[key]?.trim()).filter(Boolean)
        return { role, name: [...new Set(names)].join('、') }
      })
      .filter(({ name }) => name))

    const titleInput = ref('')
    const filters = reactive(defaultFilters())
    const matrixSort = ref(matrixSortOptions[0].value)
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
    const filteredAssignments = computed(() => {
      const { title, attribute, dates, dateField, subjectCateName, typeName, creator, finish, grading } = filters
      const sort = matrixSortOptions.find(item => item.value === matrixSort.value) ?? matrixSortOptions[0]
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
        .sort((first, second) => compareAssignmentTime(first, second, sort))
        .flatMap(assignment => {
          const students = assignment.assignedStudents.filter(student => currentIds.has(student.studentId))
          const { total, finished, graded, awaitingGrading } = summarize(assignment, students)
          const started = hasAssignmentStarted(assignment, clock.value)
          const awaitingCompletion = started ? total - finished : 0
          if (!matchesMatrixStatus(finish, finished, total, awaitingCompletion)
            || !matchesMatrixStatus(grading, graded, total, awaitingGrading)) return []
          const assignmentState = !started ? 'scheduled' : total > 0 && graded === total ? 'graded' : 'in-progress'
          return [{
            assignment,
            assignmentState,
            currentAssignedIds: new Set(students.map(student => student.studentId)),
            awaitingCompletion,
            awaitingGrading
          }]
        })
    })

    const overviewPage = ref(1)
    const overviewSize = ref(10)
    const matrixPage = ref(1)
    const matrixSize = ref(matrixPageSizes[0])
    const pageOf = (data, page, size) => data.slice((page - 1) * size, page * size)
    const overviewStudents = computed(() => pageOf(roster.value, overviewPage.value, overviewSize.value))
    const matrixTotal = computed(() => filteredAssignments.value.length)
    const matrixFirstAssignment = computed(() => (matrixPage.value - 1) * matrixSize.value + 1)
    const matrixLastAssignment = computed(() => Math.min(matrixPage.value * matrixSize.value, matrixTotal.value))
    const pageAssignments = computed(() => pageOf(filteredAssignments.value, matrixPage.value, matrixSize.value))
    const matrixRows = computed(() => pageAssignments.value.map(({ currentAssignedIds, ...row }) => {
      const { assignment, assignmentState } = row
      const cells = roster.value.map(student => {
        if (assignmentState === 'scheduled') return { student, state: 'not-open' }
        if (!currentAssignedIds.has(student.studentId)) return { student, state: 'unassigned' }
        const record = completedRecord(assignment, student)
        const state = record.finishStatus === 2 ? (isRecordGraded(record) ? 'graded' : 'needs-grading') : 'is-started'
        return {
          student,
          record,
          state,
          score: gradedScoreText(record),
          reportLink: reportHref(assignment, record),
          subjectScores: tooltipSubjectScores(record)
        }
      })
      return { ...row, cells }
    }))
    watch(overviewSize, () => { overviewPage.value = 1 })

    const content = ref(null)
    const matrixViewport = ref(null)
    const clippedAssignmentTitles = ref(new Set())
    const detailHeading = ref(null)
    const scrollLeftAvailable = ref(false)
    const scrollRightAvailable = ref(false)
    const hasHorizontalOverflow = computed(() => scrollLeftAvailable.value || scrollRightAvailable.value)
    const scrollPositions = { mainTop: 0, matrixLeft: 0 }
    const tabScroll = { homework: 0, overview: 0 }

    function updateMatrixScroll() {
      const viewport = matrixViewport.value
      scrollLeftAvailable.value = !!viewport && viewport.scrollLeft > 1
      scrollRightAvailable.value = !!viewport && viewport.scrollWidth - viewport.clientWidth - viewport.scrollLeft > 1
    }

    function updateClippedAssignmentTitles() {
      const titles = matrixViewport.value?.querySelectorAll('.assignment-title') ?? []
      clippedAssignmentTitles.value = new Set(Array.from(titles)
        .filter(title => title.scrollHeight > title.clientHeight)
        .map(title => title.dataset.assignmentId))
    }

    watch(matrixViewport, (viewport, previous, onCleanup) => {
      updateMatrixScroll()
      updateClippedAssignmentTitles()
      if (!viewport) return
      const observer = new ResizeObserver(() => {
        updateMatrixScroll()
        updateClippedAssignmentTitles()
      })
      observer.observe(viewport)
      observer.observe(viewport.querySelector('table'))
      onCleanup(() => observer.disconnect())
    })
    watch(
      () => JSON.stringify(pageAssignments.value.map(({ assignment }) => [assignment.id, assignment.title])),
      updateClippedAssignmentTitles,
      { flush: 'post' }
    )

    function resetMatrixPosition() {
      scrollPositions.matrixLeft = 0
      matrixViewport.value?.scrollTo(0, 0)
    }

    function changeMatrixPage(page) {
      matrixPage.value = page
      content.value?.scrollTo({ top: 0 })
    }

    function resetMatrixPage() {
      if (matrixPage.value !== 1) changeMatrixPage(1)
    }

    function changeMatrixSize(size) {
      matrixSize.value = size
      changeMatrixPage(1)
    }

    watch(filters, resetMatrixPage)
    watch(matrixSort, resetMatrixPage)
    watch(selectedClassId, onClassChange)
    watch(matrixTotal, total => {
      const lastPage = Math.max(1, Math.ceil(total / matrixSize.value))
      if (matrixPage.value > lastPage) changeMatrixPage(lastPage)
    })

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
      resetMatrixPosition()
    }

    function getClassSuggestions() {
      const options = (items, group) => items.map((item, index) => ({
        classId: item.classId,
        value: classOptionLabel(item),
        group: index === 0 ? group : undefined
      }))
      if (classSearchQuery.value) return options(matchingClasses.value)

      const recent = recentClassIds.value.map(id => classesById.get(id))
      const other = classes.filter(item => !recentClassIds.value.includes(item.classId))
      return [...options(recent, '最近搜索'), ...options(other, recent.length ? '其他班级' : '全部班级')]
    }

    function focusClassSearch(event) {
      if (!(event.target instanceof HTMLInputElement) || classSearchText.value !== selectedClassLabel.value) return
      event.target.select()
      if (event.type === 'click' && !classSearchField.value?.suggestions.length) {
        classSearchField.value?.getData(classSearchText.value)
      }
    }

    function restoreClassSearch() {
      classSearchText.value = selectedClassLabel.value
    }

    function selectClassSuggestion({ classId }) {
      selectedClassId.value = classId
      recentClassIds.value = [classId, ...recentClassIds.value.filter(id => id !== classId)].slice(0, classSearchHistoryLimit)
      try {
        localStorage.setItem(classSearchHistoryKey, JSON.stringify(recentClassIds.value))
      } catch {
        // 最近搜索仍保留在本次页面会话中。
      }
    }

    function clearClassSearch() {
      selectedClassId.value = null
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
    const detailRows = computed(() => {
      const assignment = detailAssignment.value
      if (!assignment) return []
      const started = hasAssignmentStarted(assignment, clock.value)
      return assignment.assignedStudents
        .map(student => {
          const record = completedRecord(assignment, student)
          return { ...record, shownFinishStatus: displayedFinishStatus(record, started) }
        })
        .filter(record => (detailFilters.finish == null || record.shownFinishStatus === detailFilters.finish)
          && (detailFilters.grading == null || record.gradingStatus === detailFilters.grading))
    })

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

    let clockTimer
    onMounted(() => {
      updateRoute({ initial: true })
      window.addEventListener('popstate', () => updateRoute())
      window.addEventListener('hashchange', () => updateRoute())
      clockTimer = window.setInterval(() => { clock.value = creationTimeFormat.format(new Date()) }, 1000)
    })
    onUnmounted(() => window.clearInterval(clockTimer))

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
        createTime: creationTimeFormat.format(new Date()),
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
      } else if (!filteredAssignments.value.some(({ assignment }) => assignment.id === newAssignment.id)) {
        ElMessage.success('已在演示中布置作业，重置筛选可查看')
      } else {
        ElMessage.success('已在演示中布置作业，可在班级作业查看')
      }
    }

    return {
      menu, classes, collapsed, selectedClass, selectedClassLabel, activeTab, roster, classAffiliation,
      classSearchField, classSearchText, noClassMatches, getClassSuggestions, focusClassSearch, restoreClassSearch,
      selectClassSuggestion, clearClassSearch,
      teachingStaff, overviewPage, overviewSize, overviewStudents, matrixPage, matrixSize,
      pageSizes, matrixPageSizes, changeMatrixSize, changeMatrixPage, calendarMonth, compactBody, onTabChange,
      titleInput, filters, attributes, teachers, searchHomework, clearHomeworkTitle, resetFilters, isFiltered, classAssignments,
      matrixSort, matrixSortOptions, formatAssignmentDeadline,
      advancedPopover, advancedFilterCount, resetAdvancedFilters, closeAdvancedFilters,
      matrixFinishFilters, matrixGradingFilters,
      subjectCategories, availableTypes,
      matrixEmptyText, matrixRows, matrixTotal, matrixFirstAssignment, matrixLastAssignment,
      finishLabels,
      matrixCellStates, finishTags, isRecordGraded, gradedScoreText, detailHref, reportHref, recordTitle, subjectScoreText,
      content, matrixViewport, hasHorizontalOverflow, clippedAssignmentTitles,
      scrollLeftAvailable, scrollRightAvailable, updateMatrixScroll,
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
