import { createHash } from 'crypto'
import { DateTime } from 'luxon'
import Database from '@ioc:Adonis/Lucid/Database'
import HiringPost from 'App/Models/HiringPost'
import HiringPostLike from 'App/Models/HiringPostLike'
import HiringPostComment from 'App/Models/HiringPostComment'
import HiringPostSave from 'App/Models/HiringPostSave'
import HiringPostAnalyticsEvent from 'App/Models/HiringPostAnalyticsEvent'
import User from 'App/Models/User'
import { userHasPermission } from 'App/Helpers/permissions'
import { serializeHiringPostPublic, userAvatarUrl } from 'App/Helpers/serializers'

function isPubliclyVisible(post: HiringPost) {
  if (post.status !== 'published') return false
  if (post.lastApplicationDate && post.lastApplicationDate.endOf('day') < DateTime.now()) {
    return false
  }
  return true
}

async function requirePublicPost(postId: number) {
  const post = await HiringPost.findOrFail(postId)
  if (!isPubliclyVisible(post)) {
    throw Object.assign(new Error('Post is not available'), { status: 404 })
  }
  return post
}

function normalizeViewerKey(raw?: string | null, userId?: number | null) {
  if (userId) return `u:${userId}`
  const value = (raw || '').trim().slice(0, 128)
  if (!value) return null
  return createHash('sha256').update(value).digest('hex').slice(0, 64)
}

export type EngagementSummary = {
  likeCount: number
  commentCount: number
  saveCount: number
  likedByMe: boolean
  savedByMe: boolean
}

export default class HiringFeedEngagementService {
  public static async engagementSummary(
    postId: number,
    userId?: number | null
  ): Promise<EngagementSummary> {
    const map = await this.engagementSummariesBatch([postId], userId)
    return (
      map.get(postId) ?? {
        likeCount: 0,
        commentCount: 0,
        saveCount: 0,
        likedByMe: false,
        savedByMe: false,
      }
    )
  }

  public static async engagementSummariesBatch(
    postIds: number[],
    userId?: number | null
  ): Promise<Map<number, EngagementSummary>> {
    const result = new Map<number, EngagementSummary>()
    if (!postIds.length) return result

    const uniqueIds = Array.from(new Set(postIds))
    for (const id of uniqueIds) {
      result.set(id, {
        likeCount: 0,
        commentCount: 0,
        saveCount: 0,
        likedByMe: false,
        savedByMe: false,
      })
    }

    const [likeCounts, commentCounts, saveCounts, myLikes, mySaves] = await Promise.all([
      Database.from('hiring_post_likes')
        .whereIn('hiring_post_id', uniqueIds)
        .groupBy('hiring_post_id')
        .select('hiring_post_id')
        .count('* as total'),
      Database.from('hiring_post_comments')
        .whereIn('hiring_post_id', uniqueIds)
        .whereNull('deleted_at')
        .groupBy('hiring_post_id')
        .select('hiring_post_id')
        .count('* as total'),
      Database.from('hiring_post_saves')
        .whereIn('hiring_post_id', uniqueIds)
        .groupBy('hiring_post_id')
        .select('hiring_post_id')
        .count('* as total'),
      userId
        ? Database.from('hiring_post_likes')
            .whereIn('hiring_post_id', uniqueIds)
            .where('user_id', userId)
            .select('hiring_post_id')
        : Promise.resolve([]),
      userId
        ? Database.from('hiring_post_saves')
            .whereIn('hiring_post_id', uniqueIds)
            .where('user_id', userId)
            .select('hiring_post_id')
        : Promise.resolve([]),
    ])

    for (const row of likeCounts) {
      const entry = result.get(Number(row.hiring_post_id))
      if (entry) entry.likeCount = Number(row.total)
    }
    for (const row of commentCounts) {
      const entry = result.get(Number(row.hiring_post_id))
      if (entry) entry.commentCount = Number(row.total)
    }
    for (const row of saveCounts) {
      const entry = result.get(Number(row.hiring_post_id))
      if (entry) entry.saveCount = Number(row.total)
    }
    for (const row of myLikes) {
      const entry = result.get(Number(row.hiring_post_id))
      if (entry) entry.likedByMe = true
    }
    for (const row of mySaves) {
      const entry = result.get(Number(row.hiring_post_id))
      if (entry) entry.savedByMe = true
    }

    return result
  }

  public static async trackView(
    postId: number,
    opts: { userId?: number | null; viewerKey?: string | null }
  ) {
    await requirePublicPost(postId)
    const key = normalizeViewerKey(opts.viewerKey, opts.userId)
    const dayStart = DateTime.now().startOf('day').toSQL()!
    if (key) {
      const existing = await HiringPostAnalyticsEvent.query()
        .where('hiring_post_id', postId)
        .where('event_type', 'view')
        .where('viewer_key', key)
        .where('created_at', '>=', dayStart)
        .first()
      if (existing) {
        return { recorded: false }
      }
    }
    await HiringPostAnalyticsEvent.create({
      hiringPostId: postId,
      eventType: 'view',
      userId: opts.userId ?? null,
      viewerKey: key,
    })
    return { recorded: true }
  }

  public static async trackContactClick(
    postId: number,
    opts: { userId?: number | null; viewerKey?: string | null }
  ) {
    await requirePublicPost(postId)
    await HiringPostAnalyticsEvent.create({
      hiringPostId: postId,
      eventType: 'contact_click',
      userId: opts.userId ?? null,
      viewerKey: normalizeViewerKey(opts.viewerKey, opts.userId),
    })
    return { recorded: true }
  }

  /**
   * Share tracking: records that the user activated Share/copy successfully.
   * Cannot prove the recipient opened or shared the URL further.
   * Dedupes the same viewer_key within 5 minutes for the same post.
   */
  public static async trackShare(
    postId: number,
    opts: { userId?: number | null; viewerKey?: string | null }
  ) {
    await requirePublicPost(postId)
    const key = normalizeViewerKey(opts.viewerKey, opts.userId)
    const since = DateTime.now().minus({ minutes: 5 }).toSQL()!
    if (key) {
      const recent = await HiringPostAnalyticsEvent.query()
        .where('hiring_post_id', postId)
        .where('event_type', 'share')
        .where('viewer_key', key)
        .where('created_at', '>=', since)
        .first()
      if (recent) return { recorded: false }
    }
    await HiringPostAnalyticsEvent.create({
      hiringPostId: postId,
      eventType: 'share',
      userId: opts.userId ?? null,
      viewerKey: key,
    })
    return { recorded: true }
  }

  public static async like(user: User, postId: number) {
    await requirePublicPost(postId)
    try {
      await HiringPostLike.create({ hiringPostId: postId, userId: user.id })
    } catch (err: any) {
      // Unique constraint — concurrent duplicate like
      if (err?.code !== 'ER_DUP_ENTRY' && !String(err?.message || '').includes('UNIQUE')) {
        throw err
      }
    }
    return this.engagementSummary(postId, user.id)
  }

  public static async unlike(user: User, postId: number) {
    await requirePublicPost(postId)
    await HiringPostLike.query().where('hiring_post_id', postId).where('user_id', user.id).delete()
    return this.engagementSummary(postId, user.id)
  }

  public static async save(user: User, postId: number) {
    await requirePublicPost(postId)
    try {
      await HiringPostSave.create({ hiringPostId: postId, userId: user.id })
    } catch (err: any) {
      if (err?.code !== 'ER_DUP_ENTRY' && !String(err?.message || '').includes('UNIQUE')) {
        throw err
      }
    }
    return this.engagementSummary(postId, user.id)
  }

  public static async unsave(user: User, postId: number) {
    await requirePublicPost(postId)
    await HiringPostSave.query().where('hiring_post_id', postId).where('user_id', user.id).delete()
    return this.engagementSummary(postId, user.id)
  }

  public static async listSaved(user: User, page = 1) {
    const result = await HiringPostSave.query()
      .where('user_id', user.id)
      .preload('post', (q) => q.preload('creator'))
      .orderBy('created_at', 'desc')
      .paginate(page, 12)

    const visiblePosts = result.all().filter((row) => row.post && isPubliclyVisible(row.post))
    const summaries = await this.engagementSummariesBatch(
      visiblePosts.map((row) => row.post.id),
      user.id
    )
    const data: Record<string, unknown>[] = visiblePosts.map((row) => ({
      ...serializeHiringPostPublic(row.post),
      ...summaries.get(row.post.id),
    }))
    return { data, meta: result.getMeta() }
  }

  public static async listComments(postId: number, page = 1) {
    await requirePublicPost(postId)
    const result = await HiringPostComment.query()
      .where('hiring_post_id', postId)
      .whereNull('deleted_at')
      .preload('user')
      .orderBy('created_at', 'desc')
      .paginate(page, 20)

    return {
      data: result.all().map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt?.toISO() ?? undefined,
        author: c.user
          ? {
              id: c.user.id,
              name: c.user.name,
              gender: c.user.gender || undefined,
              avatarUrl: userAvatarUrl(c.user),
            }
          : undefined,
      })),
      meta: result.getMeta(),
    }
  }

  public static async createComment(user: User, postId: number, body: string) {
    await requirePublicPost(postId)
    const text = body.trim()
    if (!text) {
      throw Object.assign(new Error('Comment cannot be empty'), { status: 422 })
    }
    if (text.length > 1000) {
      throw Object.assign(new Error('Comment must be at most 1000 characters'), { status: 422 })
    }
    const comment = await HiringPostComment.create({
      hiringPostId: postId,
      userId: user.id,
      body: text,
    })
    await comment.load('user')
    return {
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt?.toISO() ?? undefined,
      author: {
        id: user.id,
        name: user.name,
        gender: user.gender || undefined,
        avatarUrl: userAvatarUrl(user),
      },
      ...(await this.engagementSummary(postId, user.id)),
    }
  }

  public static async deleteComment(user: User, commentId: number) {
    const comment = await HiringPostComment.findOrFail(commentId)
    const isOwner = comment.userId === user.id
    const isAdmin = user.role === 'admin'
    if (!isOwner && !isAdmin) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }
    if (!comment.deletedAt) {
      comment.deletedAt = DateTime.now()
      await comment.save()
    }
    return {
      ...(await this.engagementSummary(comment.hiringPostId, user.id)),
      deleted: true,
    }
  }

  /**
   * Editor analytics for a post they own.
   * CTR = contact_clicks / views * 100 (0 if no views).
   * likes/comments/saves in the selected period use created_at on relational tables
   * (activity in period). Current totals are also returned separately.
   */
  public static async analytics(
    user: User,
    postId: number,
    range?: { from?: string; to?: string }
  ) {
    if (!userHasPermission(user, 'hiring_feed.manage')) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }
    const post = await HiringPost.query().where('id', postId).where('created_by', user.id).firstOrFail()

    const from = range?.from
      ? DateTime.fromISO(range.from).startOf('day')
      : DateTime.now().minus({ days: 30 }).startOf('day')
    const to = range?.to ? DateTime.fromISO(range.to).endOf('day') : DateTime.now().endOf('day')

    const fromSql = from.toSQL()!
    const toSql = to.toSQL()!

    const [views, uniqueRows, contactClicks, shares, periodLikes, periodComments, periodSaves, current] =
      await Promise.all([
        HiringPostAnalyticsEvent.query()
          .where('hiring_post_id', post.id)
          .where('event_type', 'view')
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        Database.from('hiring_post_analytics_events')
          .where('hiring_post_id', post.id)
          .where('event_type', 'view')
          .whereBetween('created_at', [fromSql, toSql])
          .whereNotNull('viewer_key')
          .countDistinct({ total: 'viewer_key' }),
        HiringPostAnalyticsEvent.query()
          .where('hiring_post_id', post.id)
          .where('event_type', 'contact_click')
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        HiringPostAnalyticsEvent.query()
          .where('hiring_post_id', post.id)
          .where('event_type', 'share')
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        HiringPostLike.query()
          .where('hiring_post_id', post.id)
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        HiringPostComment.query()
          .where('hiring_post_id', post.id)
          .whereNull('deleted_at')
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        HiringPostSave.query()
          .where('hiring_post_id', post.id)
          .whereBetween('created_at', [fromSql, toSql])
          .count('* as total'),
        this.engagementSummary(post.id),
      ])

    const viewCount = Number(views[0].$extras.total)
    const contactClickCount = Number(contactClicks[0].$extras.total)
    const uniqueViewers = Number((uniqueRows[0] as any).total ?? uniqueRows[0].$extras?.total ?? 0)
    const clickThroughRate = viewCount > 0 ? Number(((contactClickCount / viewCount) * 100).toFixed(2)) : 0

    return {
      postId: post.id,
      slug: post.slug,
      title: post.title,
      from: from.toISODate(),
      to: to.toISODate(),
      period: {
        views: viewCount,
        uniqueViewers,
        likes: Number(periodLikes[0].$extras.total),
        comments: Number(periodComments[0].$extras.total),
        saves: Number(periodSaves[0].$extras.total),
        shares: Number(shares[0].$extras.total),
        contactClicks: contactClickCount,
        /**
         * CTR = contact_clicks / views * 100.
         * Share actions are not included in CTR.
         */
        clickThroughRate,
      },
      currentTotals: {
        likeCount: current.likeCount,
        commentCount: current.commentCount,
        saveCount: current.saveCount,
      },
      notes: {
        shares:
          'Share count is button activations (native share or copy-link success), not confirmed recipient opens.',
        uniqueViewers:
          'Unique viewers use opaque viewer_key (user id or client UUID hash). No raw IPs stored.',
        periodVsCurrent:
          'period.* is activity in the date range; currentTotals are live relational totals.',
      },
    }
  }
}
