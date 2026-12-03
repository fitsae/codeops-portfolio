/**
 * Every collection endpoint in this API returns this shape.
 *
 * Rationale (also recorded in README):
 *   A caller that can deserialize one list can deserialize them all.
 *   No branching on "is this a page or a raw array?" at the client.
 *   Future-proof: if any list needs paging later, the contract
 *   doesn't change — only the values inside it.
 */
export interface Page<T> {
  /** The slice of records for this request. */
  data: T[];
  /** Total matching records before limit/offset were applied. */
  total: number;
  /** The limit that was applied (echoed back so callers can compute page count). */
  limit: number;
  /** The offset that was applied (echoed back for symmetry with limit). */
  offset: number;
}
