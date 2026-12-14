/** 岗位薪资字段：面议时后端返回 salary_desc = '面议' 且 salary_min / salary_max 为 null */
export interface SalaryFields {
  salary_desc?: string | null
  salary_min?: number | null
  salary_max?: number | null
}

/**
 * 薪资展示文案
 * 优先使用后端返回的 salary_desc（如「17-22K」「面议」），
 * 缺失时回退到 salary_min–salary_max，两者都拿不到则显示「面议」
 */
export const formatSalary = (salary: SalaryFields): string => {
  const desc = salary.salary_desc?.trim()
  if (desc) return desc

  const { salary_min: min, salary_max: max } = salary
  if (min == null || max == null) return '面议'
  return `${min}–${max}K`
}

/** 标签展示的最大字符数，超出截断（tags_all 里含「接受无人力资源专员/助理经验」这类长标签） */
export const MAX_TAG_LENGTH = 30

/**
 * 职位描述区域的内容行
 * 只认后端返回的 jd 正文，按行拆分；没有 jd 时返回空数组，由页面显示空态。
 * tags_all 是技能/经验标签，不能当作描述兜底（否则 SpringCloud、JavaScript 这类标签会被当成正文）。
 */
export const toDescriptionLines = (jd?: string | null): string[] =>
  (jd ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

/** 标签展示文案：超过 MAX_TAG_LENGTH 截断并加省略号 */
export const formatTag = (tag: string): string =>
  tag.length > MAX_TAG_LENGTH ? `${tag.slice(0, MAX_TAG_LENGTH - 3)}...` : tag
