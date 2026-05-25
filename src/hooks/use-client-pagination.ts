"use client";

import { useEffect, useMemo, useState } from "react";

interface UseClientPaginationOptions {
  pageSize?: number;
  resetDeps?: unknown[];
}

export function useClientPagination<T>(
  items: T[],
  { pageSize = 20, resetDeps = [] }: UseClientPaginationOptions = {}
) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, pageSize, ...resetDeps]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize]
  );

  return {
    page: currentPage,
    setPage,
    totalPages,
    paginatedItems,
    pageSize,
    total: items.length,
    from: items.length ? (currentPage - 1) * pageSize + 1 : 0,
    to: Math.min(currentPage * pageSize, items.length),
  };
}
