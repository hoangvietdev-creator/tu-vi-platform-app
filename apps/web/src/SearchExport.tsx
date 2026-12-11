export function SearchExport({ query, family }: { query: object; family: 'calendar' | 'charts' }) {
  return (
    <form method="post" action={`/api/v1/${family}/search/export`}>
      <input type="hidden" name="query" value={JSON.stringify(query)} />
      <button type="submit" className="secondary-button">
        Xuất toàn bộ CSV
      </button>
    </form>
  )
}
