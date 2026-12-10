import { request } from '../utils/request'

/** 注册参数 */
export interface RegisterParams {
  phone: string
  code: string
  password: string
}

// 注册：手机号 + 验证码 + 密码，成功后返回 token
export const register = (body: RegisterParams): Promise<{ token: string }> => {
  return request<{ token: string }>('/auth/register', { method: 'post', data: body })
}

/** 登录参数：密码登录传 password，验证码登录传 code */
export interface LoginParams {
  phone: string
  password?: string
  code?: string
}

// 登录：手机号 + 密码 / 手机号 + 短信验证码，成功后返回 token
export const login = (body: LoginParams): Promise<{ token: string }> => {
  return request<{ token: string }>('/auth/login', { method: 'post', data: body })
}

// 发送短信验证码：传入手机号，验证码由服务端下发
export const sendSmsCode = (phone: string): Promise<void> => {
  return request<void>('/auth/sms-code', { method: 'post', data: { phone } })
}

/** 重置密码参数：手机号 + 短信验证码 + 新密码 + 确认新密码 */
export interface ResetPasswordParams {
  phone: string
  code: string
  newPassword: string
  confirmPassword: string
}

// 重置密码：验证短信验证码后更新密码
export const resetPassword = (body: ResetPasswordParams): Promise<void> => {
  return request<void>('/auth/reset-password', { method: 'post', data: body })
}

/** 当前登录用户的账号信息 */
export interface UserProfile {
  id: number
  phone: string
  nickname: string
  avatar: string
  currentJob: string
  location: string
  experience: string
  reportCount: number
  averageScore: number
  favoriteCount: number
}

// 获取当前登录用户信息（需 Authorization）
export const getUserProfile = (): Promise<UserProfile> => {
  return request<UserProfile>('/user/profile')
}

interface JobPosition {
  id: number
  job_name: string
  company: string
  /** 薪资展示文案，如 17-22K；面议时为「面议」 */
  salary_desc?: string
  /** 面议时 salary_min / salary_max 为 null */
  salary_min: number | null
  salary_max: number | null
  experience: string
  degree?: string
  /** 岗位的全部标签（技能 + 描述片段），列表和详情统一用这个字段 */
  tags_all: string[]
}

/** 岗位详情：GET /home/jobDetail 返回的完整字段 */
export interface JobDetail extends JobPosition {
  city: string
  district: string | null
  source_url?: string | null
  /** 岗位描述正文；缺失时前端回退到 tags_all 中的长文本 */
  jd?: string | null
  /** 岗位抓取时间，用于计算「发布于 x 天前」 */
  crawled_at: string | null
  /** 当前登录用户是否已收藏；未登录固定为 false */
  favorited: boolean
}

export interface PersonalInfo {
  education: string
  experience: string
  skills: string[]
  city: string
  currentSalary: number | undefined
  expectedSalary: number | undefined
  /** 意向岗位名称 */
  jobTitle?: string
  /** 求职状态，如「在职，考虑机会」 */
  jobStatus?: string
}

/** 可更新的账号资料字段 */
export interface ProfileUpdate {
  nickname?: string
  avatar?: string
  currentJob?: string
  location?: string
}

// 更新账号资料（昵称 / 头像 / 目前职业 / 所在地），返回更新后的完整信息
export const updateUserProfile = (body: ProfileUpdate): Promise<UserProfile> => {
  return request<UserProfile>('/user/profile', { method: 'put', data: body })
}

// 上传头像：返回可直接用于 img src 的地址
export const uploadAvatar = (file: File): Promise<{ url: string }> => {
  const data = new FormData()
  data.append('file', file)
  return request<{ url: string }>('/user/avatar', { method: 'post', data })
}

/** 岗位列表分页参数 */
export interface JobListParams {
  page: number
  size: number
  city: string
  experienceMin: string
  experienceMax: string
  salaryMin: string
  salaryMax: string
  keyword: string
  jobName: string
  /** 首屏不传；翻页时原样带回首屏返回的 seed，否则每页顺序会重算 */
  seed?: string | number
}

export interface JobListResult {
  list: JobPosition[]
  /** 后端已按上限截断的总数（min(总数, 5000)），分页按它渲染不会有空白页 */
  total: number
  /** 分页随机种子：刷新页面不传 seed 时由后端重新生成 */
  seed: string | number
}

// 获取岗位数据
export const getJobList = (params: JobListParams): Promise<JobListResult> => {
  return request<JobListResult>('/home/jobList', { params })
}

// 获取岗位详情（带合法 token 时额外返回 favorited）
export const getJobDetail = (id: number | string): Promise<JobDetail> => {
  return request<JobDetail>('/home/jobDetail', { params: { id } })
}

// 收藏岗位：返回 { added, favoriteCount }，重复收藏不会重复计数
export const addFavorite = (jobId: number): Promise<{ added: boolean, favoriteCount: number }> => {
  return request<{ added: boolean, favoriteCount: number }>('/user/favorite', { method: 'post', data: { jobId } })
}

// 取消收藏：返回 { removed, favoriteCount }，jobId 放在请求体里
export const removeFavorite = (jobId: number): Promise<{ removed: boolean, favoriteCount: number }> => {
  return request<{ removed: boolean, favoriteCount: number }>('/user/favorite', {
    method: 'delete',
    data: { jobId },
  })
}

/** 已保存的岗位匹配报告 */
export interface MatchReport {
  score: number
  content: string
  updateTime: string
}

// 获取当前用户对某个岗位的匹配报告；没生成过会返回 404
export const getMatchReport = (jobId: number): Promise<MatchReport> => {
  return request<MatchReport>('/user/match-report', { params: { jobId } })
}

// 保存匹配报告：分数由服务端从正文解析，同一岗位重复保存会覆盖旧报告
export const saveMatchReport = (jobId: number, content: string): Promise<{ score: number }> => {
  return request<{ score: number }>('/user/match-report', {
    method: 'post',
    data: { jobId, content },
  })
}

// 删除匹配报告（取消保存）：只能删当前用户自己的报告
export const deleteMatchReport = (jobId: number): Promise<{ deleted: number, missing: number[] }> => {
  return request<{ deleted: number, missing: number[] }>('/user/match-report', {
    method: 'delete',
    params: { jobId },
  })
}

/** 分析报告列表项，含正文，点开即可直接展示 */
export interface MatchReportListItem {
  reportId: number
  jobId: number
  jobName: string
  company: string
  location: string
  experience: string
  skillCoverage: number
  salaryDeviation: number
  score: number
  saveTime: string
  /** 报告正文，列表接口直接返回，点开即可展示 */
  content: string
}

// 当前用户已保存的分析报告列表，按最后更新时间倒序
export const getMatchReportList = (): Promise<{ list: MatchReportListItem[], total: number }> => {
  return request<{ list: MatchReportListItem[], total: number }>('/user/match-report/list')
}

/** 收藏岗位列表项 */
export interface FavoriteJobItem {
  id: number
  company: string
  jobName: string
  city: string
  district: string
  salaryMin: number
  salaryMax: number
  experience: string
  skillTags: string[]
  publishDate: string
  favoriteTime: string
}

// 当前用户收藏的岗位列表，按收藏时间倒序
export const getFavoriteList = (): Promise<{ list: FavoriteJobItem[], total: number }> => {
  return request<{ list: FavoriteJobItem[], total: number }>('/user/favorite/list')
}

// 获取薪资分布数据
// 注意：后端 SQL 的列别名是 salary_range（下划线），不是 salaryRange
export const getSalaryRange = (): Promise<{ salary_range: string; jobCount: number }[]> => {
  return request<{ salary_range: string; jobCount: number }[]>('/home/salaryRange')
}

// 获取技术栈热度数据
export const getSkillTags = (): Promise<{ skill_tag: string; hot_count: number }[]> => {
  return request<{ skill_tag: string; hot_count: number }[]>('/home/skillTags')
}

// 获取地方岗位数量数据
export const getDistrict = (): Promise<{ area_name: string; job_count: number }[]> => {
  return request<{ area_name: string; job_count: number }[]>('/home/district')
}

// 获取工作经验对应平均薪资数据
export const getExperienceSalary = (): Promise<{ experience: string; avg_salary: number }[]> => {
  return request<{ experience: string; avg_salary: number }[]>('/home/experienceSalary')
}

// 获取城市数据
export const getCity = (): Promise<{ city: string }[]> => {
  return request<{ city: string }[]>('/home/city')
}

// 获取技术关键词（后端直接返回字符串数组）
export const getKeywords = (): Promise<string[]> => {
  return request<string[]>('/home/keywords')
}

// 获取客户端 IP（浏览器读不到本机 IP，由服务端根据请求来源返回）
export const getClientIp = (): Promise<{ ip: string }> => {
  return request<{ ip: string }>('/ip')
}
// 判断当前 IP 是否已填写过问卷（服务端按请求来源判断，无需前端传 IP）
export const getSurveyStatus = (): Promise<{ filled: boolean }> => {
  return request<{ filled: boolean }>('/surveyStatus')
}
// 将用户基础信息存入数据库（ip 由服务端从请求中获取，无需前端传）
export const setPersonalInfo = (body: PersonalInfo): Promise<{ id: string }> => {
  return request<{ id: string }>('/setPersonalInfo', { method: 'post', data: body })
}
// 获取当前 IP 已提交的个人信息，用于表单回显（未提交过返回 null）
export const getPersonal = (): Promise<PersonalInfo | null> => {
  return request<PersonalInfo | null>('/getPersonal')
}
