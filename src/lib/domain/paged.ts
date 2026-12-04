export type Paged<T> = {
  entries: T[],
  pages: number,
  per_page: number,
  total: number
};

export type PagedQuery = {
  limit: number,
  page: number
}
