// Shape of every paged list response.
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// Slices a full list into one page. page starts at 1.
export function paginate<T>(all: T[], page = 1, pageSize = 20): Page<T> {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(100, Math.max(1, pageSize));
  const start = (safePage - 1) * safeSize;
  return {
    items: all.slice(start, start + safeSize),
    total: all.length,
    page: safePage,
    pageSize: safeSize,
  };
}