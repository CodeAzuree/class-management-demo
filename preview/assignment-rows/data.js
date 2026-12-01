// 班级名称演示教务来源字段。所有班级、班号及人员均为示例。
const demoData = (() => {
  const attributes = [
    { value: 'normal', label: '常规作业' },
    { value: 'stage', label: '阶段测试' }
  ]
  const teachers = [
    { id: 'demo-t-1', name: '林晓彤' },
    { id: 'demo-t-2', name: '周明远' },
    { id: 'demo-t-3', name: '陈雨桐' }
  ]
  const classes = [
    {
      classId: 'demo-class-1', classNo: 'VYQHZDNT261102', className: '雅思听读训练 1102 班',
      orgName: '北京学校', campusName: '中关村校区', businessModeName: '雅思',
      headTeacherName: '林晓彤、周明远', academicAssistantName: '沈雨禾'
    },
    {
      classId: 'demo-class-2', classNo: 'VYQHZDNT261109', className: '雅思阅读强化 1109 班',
      orgName: '北京学校', campusName: '国贸校区', businessModeName: '雅思',
      headTeacherName: '陈雨桐', planningAssistantName: '许亦凡'
    },
    {
      classId: 'demo-class-3', classNo: 'VYJJZDNT261201',
      orgName: '北京学校', campusName: '中关村校区', businessModeName: '雅思',
      headTeacherName: '周明远'
    },
    {
      classId: 'demo-class-4', classNo: 'VYJJZDNT261207',
      orgName: '北京学校', campusName: '国贸校区'
    }
  ]

  const studentsByClass = [
    '许嘉言 林予安 陈景然 叶书宁 唐可心 周思源 沈清禾 罗子昕 郑明轩 方语桐 顾书瑶 程以诺 宋沐辰 韩亦宁',
    '苏明哲 蔡可晴 秦若溪 夏宇辰 温可然',
    '陆星然 沈知微 徐乐言 白予涵',
    ''
  ].map((names, classIndex) => names.split(' ').filter(Boolean).map((studentName, index) => ({
    studentId: `demo-stu-${classIndex + 1}-${index + 1}`,
    studentName,
    studentNo: `00261${classIndex + 1}${String(index + 1).padStart(3, '0')}`
  })))

  classes.forEach((item, index) => {
    item.students = studentsByClass[index]
  })

  // 仅在原作业参与名单中保留一位历史学员，用于演示作业详情与当前在班统计的口径。
  const historicalStudent = {
    studentId: 'demo-historical-1', studentName: '程星川', studentNo: '002611015'
  }

  const definitions = [
    ['109', 0, '雅思听力专项 · 表格填空', 'normal', 2, '听力', '2026-12-03', 'N X N N N N N N N N N N N N', { createTime: '2026-11-23 09:00' }],
    ['108', 0, '剑桥雅思19 Test 2 Section 1 (Guitar Group)', 'normal', 0, '听力', '2026-11-24', '8.5 P S 7 N 6.5 S 8.5 N 7.5 8 N P 6', { endTime: '2026-11-26 23:59' }],
    ['107', 0, '2026年11月第3套 Reading / Router · Complete the Summary', 'normal', 1, '阅读', '2026-11-22', '7 7.5 0 P S 8 N 6.5 7 N 8 P 6.5 S', { createTime: '2026-11-18 08:00' }],
    ['106', 0, '雅思听读阶段测试 · 剑桥雅思12 Test 6', 'stage', 0, '听力、阅读', '2026-11-20', '6.5 7 7.5 8 6.5 7 S 7.5 P 8 7 N S 7'],
    ['105', 0, '剑桥雅思14 / Test 1 – Part 2 · 配对练习', 'normal', 2, '听力', '2026-11-18', '8 X P 7 X 0 7.5 X N 6.5 X 8.5 S X', { typeName: '题型训练', endTime: '2026-11-23 23:59' }],
    ['104', 0, '剑桥雅思19 Test 1 Section 1 (Hinchbrook Country Park)', 'normal', 0, '听力', '2026-11-16', '8 6.5 7 7.5 6.5 8 7 8 7.5 7 7 8 7.5 7.5'],
    ['103', 0, '2026年11月第2套 Reading · 判断题与定位练习', 'normal', 1, '阅读', '2026-11-14', '6.5 7.5 7 8 S 6.5 7 8 S 6.5 8 7.5 7 7', { typeName: '题型训练', subjectCateName: '留学预备' }],
    ['102', 0, '雅思阅读阶段测试 · 剑桥雅思17 Test 2', 'stage', 1, '阅读', '2026-11-11', '7.5 7 6.5 7 8 6.5 7.5 8 7 7.5 6.5 8 7 7'],
    ['101', 0, '剑桥雅思18 Test 1 Section 2 · 地图题练习', 'normal', 2, '听力', '2026-11-05', '7 7 7.5 S 6.5 7 7 7 7.5 8 7 7 7 7'],
    ['203', 1, '剑桥雅思18 Test 4 Section 1 · 表格填空', 'normal', 2, '听力', '2026-11-23', '7.5 S N 6.5 P'],
    ['202', 1, '雅思阅读阶段测试 · 剑桥雅思16 Test 2', 'stage', 1, '阅读', '2026-11-19', '7 7.5 6 8 S'],
    ['201', 1, '剑桥雅思17 Test 1 Section 2 · 单选练习', 'normal', 2, '听力', '2026-11-13', '8 7 7.5 7 6']
  ]

  const stageSubjectScores = [
    [6, 7], [7, 7], [7, 8], [8, 8], [7, 6], [6.5, 7.5], [7.5, null],
    [7, 8], [], [8, 8], [7.5, 6.5], [], [0, null], [7, 7]
  ]

  function recordFor(student, code, homeworkId, subject, date, index) {
    const finishStatus = code === 'N' ? 0 : code === 'P' ? 1 : 2
    const completed = finishStatus === 2
    const graded = completed && code !== 'S'
    const score = graded ? Number(code) : null
    const hasExamRecord = completed && !(homeworkId === 'demo-hw-108' && index === 2)
    const subjectNames = subject.split('、')
    const scores = homeworkId === 'demo-hw-106' ? stageSubjectScores[index] : [score]
    return {
      ...student,
      userId: student.studentId,
      studentSno: student.studentNo,
      finishStatus,
      gradingStatus: graded ? 2 : 0,
      score: homeworkId === 'demo-hw-106' && index === 6 ? 7.5 : score,
      finishTime: completed ? `${date} 20:${String(10 + index).padStart(2, '0')}` : '',
      gradingTime: graded ? `${date} 21:35` : '',
      homeworkRecordId: completed ? `${homeworkId}-${student.studentId}` : null,
      recordId: hasExamRecord ? `exam-${homeworkId}-${student.studentId}` : null,
      subjectScores: hasExamRecord ? subjectNames.map((subjectName, subjectIndex) => ({
        subjectName,
        score: scores[subjectIndex],
        gradingStatus: scores[subjectIndex] == null ? 0 : 2
      })) : []
    }
  }

  const assignments = definitions.map(([number, classIndex, title, attribute, teacherIndex, subject, date, statuses, overrides]) => {
    const { classId, classNo, students } = classes[classIndex]
    const id = `demo-hw-${number}`
    const people = number === '104' ? [...students, historicalStudent] : students
    const codes = statuses.split(' ')
    const assignedStudents = people.filter((_, index) => codes[index] !== 'X')
    const records = Object.fromEntries(people.flatMap((student, index) => {
      const code = codes[index] ?? 'N'
      // 尚无答题记录的已布置学员由展示层根据布置名单回填。
      return code === 'X' || code === 'N' ? [] : [[student.studentId, recordFor(student, code, id, subject, date, index)]]
    }))

    return {
      id, classId, classNo, title, attribute, attributeName: attributes.find(option => option.value === attribute).label,
      creator: teachers[teacherIndex].id, creatorName: teachers[teacherIndex].name,
      teacherNames: [teachers[(teacherIndex + 1) % teachers.length].name],
      subject, subjectCateName: '雅思', typeName: '题库作业', questionCount: attribute === 'stage' ? 20 : 10,
      countdown: attribute === 'stage' ? '30 分钟' : '不限制', publishStatus: 1,
      createTime: `${date} 09:00`, startTime: `${date} 18:00`, endTime: `${date} 23:59`,
      assignedStudents, records,
      ...overrides
    }
  })

  return { attributes, teachers, classes, assignments }
})()
