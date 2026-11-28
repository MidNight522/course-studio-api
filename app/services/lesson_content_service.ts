import sanitizeHtml from 'sanitize-html'

type ContentResult = { ok: true; content: string } | { ok: false; message: string }
type Mode = 'read' | 'write'
type SafeBlock = { id?: string; type: string; data: Record<string, unknown> }
interface SafeListItem {
  content: string
  meta: Record<string, boolean | number | string>
  items: SafeListItem[]
}
const MAX_BLOCKS = 500
const MAX_CONTENT_LENGTH = 1_000_000
const MAX_TEXT_LENGTH = 100_000
const IMAGE_FILE_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/i
const LIST_STYLES = new Set(['ordered', 'unordered', 'checklist'])
const COUNTER_TYPES = new Set([
  'numeric',
  'lower-roman',
  'upper-roman',
  'lower-alpha',
  'upper-alpha',
])

class InvalidContent extends Error {}
function invalid(message: string): never {
  throw new InvalidContent(message)
}
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function cleanText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['b', 'strong', 'i', 'em', 'u', 's', 'mark', 'code', 'br', 'a'],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
  })
}
function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length > MAX_TEXT_LENGTH) {
    invalid(field + ' must be a string of up to ' + MAX_TEXT_LENGTH + ' characters')
  }
  return value
}
function listMeta(value: unknown): SafeListItem['meta'] {
  if (!isObject(value)) return {}
  const result: SafeListItem['meta'] = {}
  if (typeof value.checked === 'boolean') result.checked = value.checked
  if (
    typeof value.start === 'number' &&
    Number.isInteger(value.start) &&
    value.start >= 1 &&
    value.start <= 1_000_000
  )
    result.start = value.start
  if (typeof value.counterType === 'string' && COUNTER_TYPES.has(value.counterType))
    result.counterType = value.counterType
  return result
}
function listItems(value: unknown, depth: number, budget: { remaining: number }): SafeListItem[] {
  if (!Array.isArray(value) || depth > 10)
    invalid('Invalid list items or nesting deeper than 10 levels')
  return value.map((item) => {
    budget.remaining -= 1
    if (budget.remaining < 0) invalid('A list cannot contain more than 1000 items')
    // Older Editor.js versions stored simple list entries as strings.
    if (typeof item === 'string')
      return { content: cleanText(text(item, 'List item')), meta: {}, items: [] }
    if (!isObject(item)) invalid('Invalid list item')
    const itemText = typeof item.content === 'string' ? item.content : item.text
    return {
      content: cleanText(text(itemText, 'List item content')),
      meta: listMeta(item.meta ?? item),
      items: item.items === undefined ? [] : listItems(item.items, depth + 1, budget),
    }
  })
}
function normalizeBlock(block: unknown, courseId: number, mode: Mode): SafeBlock {
  if (!isObject(block) || typeof block.type !== 'string' || !isObject(block.data)) {
    invalid('Invalid lesson block structure')
  }
  const source = block.data
  let data: Record<string, unknown>
  switch (block.type) {
    case 'paragraph':
      data = { text: cleanText(text(source.text, 'Paragraph text')) }
      break
    case 'header': {
      const validLevel =
        typeof source.level === 'number' &&
        Number.isInteger(source.level) &&
        source.level >= 1 &&
        source.level <= 6
      if (!validLevel && mode === 'write') invalid('Header level must be between 1 and 6')
      data = {
        text: cleanText(text(source.text, 'Header text')),
        level: validLevel ? source.level : 2,
      }
      break
    }
    case 'code':
      // This is literal source code, not HTML. React renders it as escaped text.
      data = { code: text(source.code, 'Code') }
      break
    case 'image': {
      if (!isObject(source.file) || typeof source.file.url !== 'string')
        invalid('Image must contain a file URL')
      const prefix = '/api/courses/' + courseId + '/lesson-images/'
      const url = source.file.url
      if (
        !Number.isSafeInteger(courseId) ||
        courseId < 1 ||
        !url.startsWith(prefix) ||
        !IMAGE_FILE_NAME.test(url.slice(prefix.length))
      ) {
        invalid('Image must use an uploaded file from this course')
      }
      if (mode === 'write' && source.caption !== undefined && typeof source.caption !== 'string')
        invalid('Image caption must be a string')
      data = {
        file: { url },
        caption:
          typeof source.caption === 'string'
            ? cleanText(text(source.caption, 'Image caption'))
            : '',
      }
      for (const field of ['withBorder', 'withBackground', 'stretched']) {
        if (mode === 'write' && source[field] !== undefined && typeof source[field] !== 'boolean')
          invalid('Image ' + field + ' must be a boolean')
        data[field] = source[field] === true
      }
      break
    }
    case 'list': {
      if (typeof source.style !== 'string' || !LIST_STYLES.has(source.style))
        invalid('Invalid list style')
      data = {
        style: source.style,
        meta: listMeta(source.meta),
        items: listItems(source.items, 0, { remaining: 1000 }),
      }
      break
    }
    default:
      invalid('Unsupported lesson block type: ' + block.type)
  }
  const result: SafeBlock = { type: block.type, data }
  if (typeof block.id === 'string' && block.id.length <= 100) result.id = block.id
  // Do not carry unknown attributes, Editor.js tunes, or arbitrary HTML into the editor.
  return result
}

/** Strict validation and sanitization for new or edited lessons. */
export function prepareLessonContent(raw: string, courseId: number): ContentResult {
  let blocks: unknown
  try {
    blocks = JSON.parse(raw)
  } catch {
    return { ok: false, message: 'Content must be valid JSON' }
  }
  if (!Array.isArray(blocks)) return { ok: false, message: 'Content must be an array of blocks' }
  if (raw.length > MAX_CONTENT_LENGTH || blocks.length > MAX_BLOCKS)
    return { ok: false, message: 'Lesson content is too large' }
  try {
    return {
      ok: true,
      content: JSON.stringify(blocks.map((block) => normalizeBlock(block, courseId, 'write'))),
    }
  } catch (error) {
    if (error instanceof InvalidContent) return { ok: false, message: error.message }
    throw error
  }
}

/**
 * Sanitize at the API boundary without rewriting the original database value.
 * Keep valid blocks even if another legacy block is malformed or unsupported.
 */
export function sanitizeStoredLessonContent(value: unknown, courseId: number): SafeBlock[] {
  let blocks = value
  // Accommodate legacy JSON strings, including an extra serialization layer.
  for (let attempt = 0; attempt < 2 && typeof blocks === 'string'; attempt++) {
    if (blocks.length > MAX_CONTENT_LENGTH) return []
    try {
      blocks = JSON.parse(blocks)
    } catch {
      return []
    }
  }
  if (isObject(blocks) && Array.isArray(blocks.blocks)) blocks = blocks.blocks
  if (!Array.isArray(blocks)) return []
  const result: SafeBlock[] = []
  for (const block of blocks.slice(0, MAX_BLOCKS)) {
    try {
      result.push(normalizeBlock(block, courseId, 'read'))
    } catch (error) {
      if (!(error instanceof InvalidContent)) throw error
    }
  }
  return result
}
