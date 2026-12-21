/** Shows the caller's message in place of an empty result list. */
export function EmptyState({ message }: { message: string }) {
  return <p className="empty-state">{message}</p>
}
