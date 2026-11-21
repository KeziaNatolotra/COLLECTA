export interface ApiPaginationState {
  currentPage: number;
  hasMorePages: boolean;
}

export function extractApiPage<T>(
  payload: unknown,
  collectionKey?: string,
): { items: T[]; pagination: ApiPaginationState } {
  if (Array.isArray(payload)) {
    return {
      items: payload as T[],
      pagination: { currentPage: 1, hasMorePages: false },
    };
  }

  if (!payload || typeof payload !== "object") {
    return {
      items: [],
      pagination: { currentPage: 1, hasMorePages: false },
    };
  }

  const response = payload as Record<string, unknown>;
  const pagination =
    response.pagination && typeof response.pagination === "object"
      ? (response.pagination as Record<string, unknown>)
      : response;
  const items = collectionKey && Array.isArray(response[collectionKey])
    ? response[collectionKey] as T[]
    : Array.isArray(response.data)
      ? response.data as T[]
      : (Object.values(response).find(Array.isArray) as T[] | undefined) ?? [];
  const currentPage = Number(pagination.current_page ?? 1);
  const hasMorePages =
    pagination.has_more_pages === true || pagination.next_page_url != null;

  return {
    items,
    pagination: {
      currentPage: Number.isInteger(currentPage) && currentPage > 0 ? currentPage : 1,
      hasMorePages,
    },
  };
}
