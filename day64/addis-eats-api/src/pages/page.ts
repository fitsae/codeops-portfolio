// Shape of every paged list response (used by the Day 56 orders routes).
export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
