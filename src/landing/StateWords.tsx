import { useStateWords } from './useAdHeadline'

// Text that takes the visitor's state wording (see stateWords in adHeadlines.ts), set before paint.
export function StateWords({ text, slug, as: Tag = 'span', ...rest }: { text: string; slug?: string; as?: 'span' | 'p' | 'h1' | 'strong'; className?: string; id?: string }) {
  const value = useStateWords(text, slug)
  return (
    <Tag data-ad-words="" {...rest}>
      {value}
    </Tag>
  )
}
