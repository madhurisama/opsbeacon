import { api } from './api.js'

export async function fetchAllPages(path, collectionKey, params = {}) {
  const limit = 100
  const firstResponse = await api.get(path, { params: { ...params, page: 1, limit } })
  const firstPage = firstResponse.data.data
  const records = firstPage[collectionKey] || []
  const total = firstPage.pagination?.total ?? records.length
  const pageCount = Math.ceil(total / limit)

  if (pageCount < 2) return records

  const responses = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      api.get(path, { params: { ...params, page: index + 2, limit } }),
    ),
  )

  return records.concat(...responses.map((response) => response.data.data[collectionKey] || []))
}
