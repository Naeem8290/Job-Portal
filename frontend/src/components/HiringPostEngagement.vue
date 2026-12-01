<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import UserAvatar from '@/components/UserAvatar.vue'
import * as hiringApi from '@/api/hiringFeed'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import type { HiringComment, HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{
  post: HiringPost
  expanded?: boolean
}>()

const emit = defineEmits<{
  update: [patch: Partial<HiringPost>]
}>()

const auth = useAuthStore()
const { isAuthenticated, user } = storeToRefs(auth)
const router = useRouter()
const toast = useToast()

const busy = ref<string | null>(null)
const showComments = ref(false)
const comments = ref<HiringComment[]>([])
const commentPage = ref(1)
const commentLastPage = ref(1)
const commentText = ref('')
const commentsLoading = ref(false)
const viewed = ref(false)

const commentInputId = computed(() => `hf-comment-${props.post.id}`)

function applyEngagement(state: {
  likeCount?: number
  commentCount?: number
  saveCount?: number
  likedByMe?: boolean
  savedByMe?: boolean
}) {
  emit('update', {
    likeCount: state.likeCount,
    commentCount: state.commentCount,
    saveCount: state.saveCount,
    likedByMe: state.likedByMe,
    savedByMe: state.savedByMe,
  })
}

function requireAuth(action: string) {
  void router.push({
    name: 'login',
    query: { redirect: `/hiring-feed?post=${props.post.slug}&action=${action}` },
  })
}

function canonicalUrl() {
  return `${window.location.origin}/hiring-feed/${props.post.slug}`
}

async function trackView() {
  if (viewed.value) return
  viewed.value = true
  try {
    await hiringApi.trackHiringView(props.post.id)
  } catch {
    // non-blocking
  }
}

async function toggleLike() {
  if (!isAuthenticated.value) return requireAuth('like')
  if (busy.value) return
  busy.value = 'like'
  try {
    const state = props.post.likedByMe
      ? await hiringApi.unlikeHiringPost(props.post.id)
      : await hiringApi.likeHiringPost(props.post.id)
    applyEngagement(state)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = null
  }
}

async function toggleSave() {
  if (!isAuthenticated.value) return requireAuth('save')
  if (busy.value) return
  busy.value = 'save'
  try {
    const state = props.post.savedByMe
      ? await hiringApi.unsaveHiringPost(props.post.id)
      : await hiringApi.saveHiringPost(props.post.id)
    applyEngagement(state)
    toast.success(state.savedByMe ? 'Saved' : 'Removed from saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = null
  }
}

async function onShare() {
  if (busy.value) return
  busy.value = 'share'
  const url = canonicalUrl()
  const title = props.post.title
  let ok = false
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title, text: title, url })
      ok = true
      toast.success('Shared')
    } else {
      await navigator.clipboard.writeText(url)
      ok = true
      toast.success('Link copied')
    }
  } catch (err) {
    const name = err instanceof DOMException ? err.name : ''
    if (name === 'AbortError') {
      busy.value = null
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      ok = true
      toast.success('Link copied')
    } catch {
      toast.error('Unable to share or copy link')
    }
  }
  // Track only after a successful share/copy activation (not recipient opens).
  if (ok) {
    try {
      await hiringApi.trackHiringShare(props.post.id)
    } catch {
      // ignore tracking errors
    }
  }
  busy.value = null
}

async function loadComments(page = 1) {
  commentsLoading.value = true
  try {
    const res = await hiringApi.fetchHiringComments(props.post.id, { page })
    comments.value = page === 1 ? res.data ?? [] : [...comments.value, ...(res.data ?? [])]
    commentPage.value = res.meta?.currentPage ?? page
    commentLastPage.value = res.meta?.lastPage ?? 1
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    commentsLoading.value = false
  }
}

function openComments() {
  showComments.value = !showComments.value
  if (showComments.value && !comments.value.length) void loadComments(1)
}

async function submitComment() {
  if (!isAuthenticated.value) return requireAuth('comment')
  const body = commentText.value.trim()
  if (!body) {
    toast.error('Comment cannot be empty')
    return
  }
  if (busy.value) return
  busy.value = 'comment'
  try {
    const res = await hiringApi.createHiringComment(props.post.id, body)
    commentText.value = ''
    comments.value = [
      {
        id: res.id,
        body: res.body,
        createdAt: res.createdAt,
        author: res.author,
      },
      ...comments.value,
    ]
    applyEngagement(res)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = null
  }
}

async function removeComment(comment: HiringComment) {
  if (!window.confirm('Delete this comment?')) return
  busy.value = `del-${comment.id}`
  try {
    const state = await hiringApi.deleteHiringComment(comment.id)
    comments.value = comments.value.filter((c) => c.id !== comment.id)
    applyEngagement(state)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = null
  }
}

watch(
  () => props.expanded,
  (open) => {
    if (open) void trackView()
  },
  { immediate: true },
)

onMounted(() => {
  if (props.expanded) void trackView()
})
</script>

<template>
  <div class="engagement">
    <div class="action-bar" role="group" aria-label="Post actions">
      <button
        type="button"
        class="icon-btn"
        :class="{ active: post.likedByMe }"
        :disabled="busy === 'like'"
        :aria-pressed="Boolean(post.likedByMe)"
        :aria-label="`Like (${post.likeCount ?? 0})`"
        title="Like"
        @click="toggleLike"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M7 11v9a1 1 0 0 0 1 1h8.2a2 2 0 0 0 1.9-1.4l2.1-6.2A1.5 1.5 0 0 0 18.8 11H14V7a3 3 0 0 0-3-3l-1.2 5.5H8a1 1 0 0 0-1 1zM7 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"
          />
        </svg>
        <span v-if="(post.likeCount ?? 0) > 0" class="count">{{ post.likeCount }}</span>
      </button>

      <button
        type="button"
        class="icon-btn"
        :disabled="commentsLoading"
        :aria-expanded="showComments"
        :aria-label="`Comment (${post.commentCount ?? 0})`"
        title="Comment"
        @click="openComments"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H11l-4 3.5V15H7.5A2.5 2.5 0 0 1 5 12.5v-6z"
          />
        </svg>
        <span v-if="(post.commentCount ?? 0) > 0" class="count">{{ post.commentCount }}</span>
      </button>

      <button
        type="button"
        class="icon-btn"
        :class="{ active: post.savedByMe }"
        :disabled="busy === 'save'"
        :aria-pressed="Boolean(post.savedByMe)"
        :aria-label="post.savedByMe ? `Saved (${post.saveCount ?? 0})` : `Save (${post.saveCount ?? 0})`"
        title="Save"
        @click="toggleSave"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            :fill="post.savedByMe ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.5L6 20V5a1 1 0 0 1 1-1z"
          />
        </svg>
        <span v-if="(post.saveCount ?? 0) > 0" class="count">{{ post.saveCount }}</span>
      </button>

      <button
        type="button"
        class="icon-btn"
        :disabled="busy === 'share'"
        aria-label="Share post"
        title="Share"
        @click="onShare"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M16 6l-4-4-4 4M12 2v13"
          />
        </svg>
      </button>
    </div>

    <div v-if="showComments" class="comments">
      <form v-if="isAuthenticated" class="comment-form" @submit.prevent="submitComment">
        <label class="sr-only" :for="commentInputId">Add a comment</label>
        <textarea
          :id="commentInputId"
          v-model="commentText"
          rows="2"
          maxlength="1000"
          placeholder="Add a comment…"
          required
        />
        <button type="submit" class="btn btn-primary" :disabled="busy === 'comment'">Post</button>
      </form>
      <p v-else class="muted">
        <button type="button" class="linkish" @click="requireAuth('comment')">Log in</button>
        to comment.
      </p>

      <p v-if="commentsLoading && !comments.length" class="muted">Loading comments…</p>
      <p v-else-if="!comments.length" class="muted">No comments yet.</p>
      <ul v-else class="comment-list">
        <li v-for="comment in comments" :key="comment.id">
          <UserAvatar
            :name="comment.author?.name"
            :gender="comment.author?.gender"
            :avatar-url="comment.author?.avatarUrl"
            size="sm"
          />
          <div>
            <p class="author">
              {{ comment.author?.name || 'User' }}
              <span v-if="comment.createdAt" class="muted">
                · {{ new Date(comment.createdAt).toLocaleString() }}
              </span>
            </p>
            <p class="body">{{ comment.body }}</p>
            <button
              v-if="user && (String(user.id) === String(comment.author?.id) || user.role === 'admin')"
              type="button"
              class="icon-btn delete-btn"
              :disabled="busy === `del-${comment.id}`"
              aria-label="Delete comment"
              title="Delete"
              @click="removeComment(comment)"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
                />
              </svg>
            </button>
          </div>
        </li>
      </ul>
      <button
        v-if="commentPage < commentLastPage"
        type="button"
        class="btn btn-ghost"
        :disabled="commentsLoading"
        @click="loadComments(commentPage + 1)"
      >
        Load more comments
      </button>
    </div>
  </div>
</template>

<style scoped>
.engagement {
  margin-top: 0.85rem;
}

.action-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0;
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.5rem;
  padding: 0.4rem 0.75rem;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
}

.icon-btn svg {
  width: 1.35rem;
  height: 1.35rem;
  display: block;
}

.icon-btn:hover:not(:disabled) {
  background: var(--color-bg-accent);
  color: var(--color-heading);
}

.icon-btn.active {
  color: var(--color-teal-dark);
}

.icon-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.count {
  min-width: 0.75rem;
  color: inherit;
}

.comments {
  margin-top: 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.comment-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.comment-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.comment-list li {
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
}

.comment-list li > div {
  flex: 1;
  min-width: 0;
  position: relative;
  padding-right: 2rem;
}

.delete-btn {
  position: absolute;
  top: -0.15rem;
  right: -0.35rem;
  min-height: 2rem;
  padding: 0.35rem;
  color: var(--color-muted);
}

.delete-btn:hover:not(:disabled) {
  color: #b91c1c;
  background: #fdecec;
}

.author {
  margin: 0 0 0.2rem;
  font-weight: 600;
  font-size: 0.9rem;
}

.body {
  margin: 0;
  white-space: pre-wrap;
  font-size: 0.92rem;
}

.muted {
  color: var(--color-muted);
  font-size: 0.85rem;
  font-weight: 400;
}

.linkish {
  border: 0;
  background: transparent;
  color: var(--color-teal-dark);
  cursor: pointer;
  padding: 0;
  font: inherit;
  text-decoration: underline;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
</style>
