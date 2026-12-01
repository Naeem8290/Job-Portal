/** Escape HTML then apply a small safe Markdown subset. */
export function renderSafeMarkdown(input?: string | null) {
  if (!input) return ''
  const escaped = String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

  const withCode = escaped.replace(/`([^`]+)`/g, '<code>$1</code>')
  const withBold = withCode.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  const withItalic = withBold.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>')
  const withLinks = withItalic.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  )

  return withLinks
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split('\n')
      if (lines.every((line) => /^[-*]\s+/.test(line.trim()) || !line.trim())) {
        const items = lines
          .filter((line) => line.trim())
          .map((line) => `<li>${line.replace(/^[-*]\s+/, '')}</li>`)
          .join('')
        return items ? `<ul>${items}</ul>` : ''
      }
      return `<p>${lines.join('<br>')}</p>`
    })
    .join('')
}
