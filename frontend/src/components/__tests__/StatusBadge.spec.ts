import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import StatusBadge from '../StatusBadge.vue'

describe('StatusBadge', () => {
  it('renders status text and tone class', () => {
    const published = mount(StatusBadge, { props: { status: 'published' } })
    expect(published.text()).toBe('published')
    expect(published.classes()).toContain('badge--success')

    const pending = mount(StatusBadge, { props: { status: 'pending' } })
    expect(pending.classes()).toContain('badge--warning')

    const rejected = mount(StatusBadge, { props: { status: 'rejected' } })
    expect(rejected.classes()).toContain('badge--danger')

    const unknown = mount(StatusBadge)
    expect(unknown.text()).toBe('unknown')
    expect(unknown.classes()).toContain('badge--neutral')
  })
})

