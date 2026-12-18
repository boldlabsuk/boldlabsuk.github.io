import type { Person } from '@/shared/content'
import { getInitials } from '@/shared/lib/format'

type AvatarPerson = Pick<Person, 'image' | 'name' | 'role'>
type AvatarImagePriority = 'auto' | 'high'

const avatarDimensions: Record<'standard' | 'large', number> = {
  standard: 150,
  large: 320,
}

export function Avatar({
  person,
  size = 'standard',
  imagePriority = 'auto',
}: {
  person: AvatarPerson
  size?: 'standard' | 'large'
  imagePriority?: AvatarImagePriority
}) {
  const { image } = person
  const dimension = avatarDimensions[size]

  if (image) {
    return (
      // biome-ignore lint/performance/noImgElement: Use the approved portrait URL directly without a second image cache.
      <img
        className={`avatar avatar-${size}`}
        src={image}
        alt={person.name}
        width={dimension}
        height={dimension}
        loading={
          imagePriority === 'high' || size === 'large' ? 'eager' : 'lazy'
        }
        decoding={imagePriority === 'high' ? 'sync' : 'async'}
        fetchPriority={imagePriority === 'high' ? 'high' : undefined}
      />
    )
  }

  return (
    <div
      className={`avatar avatar-placeholder avatar-${size}`}
      aria-label={person.name}
      role="img"
    >
      {getInitials(person.name)}
    </div>
  )
}
