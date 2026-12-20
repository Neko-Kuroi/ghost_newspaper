import { getArticle, ArticleSlugError, ArticleNotFoundError } from '../../../lib/getArticle'
import { createGhostClient } from '../../../lib/ghostClient'
import { createMockGhostClient } from '../../../lib/mockGhostClient'
import type { GhostClient } from '../../../lib/getIssue'

// MOCK_GHOST=true の場合は合成データを返す(号 API と同じ)
const useMock = process.env.MOCK_GHOST === 'true'

// Ghost クライアントは最初のリクエスト時に作る。
// 設定不足の例外をモジュール読み込み時ではなくリクエスト内で扱うため。
let ghost: GhostClient | undefined
function getGhost(): GhostClient {
  if (!ghost) {
    ghost = useMock
      ? createMockGhostClient()
      : createGhostClient({
          url: useRuntimeConfig().ghostUrl,
          contentApiKey: useRuntimeConfig().ghostContentApiKey
        })
  }
  return ghost
}

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') ?? ''

  try {
    return await getArticle(slug, getGhost())
  } catch (err) {
    if (err instanceof ArticleSlugError) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid article slug' })
    }
    if (err instanceof ArticleNotFoundError) {
      throw createError({ statusCode: 404, statusMessage: `Article "${slug}" not found` })
    }
    throw err
  }
})
