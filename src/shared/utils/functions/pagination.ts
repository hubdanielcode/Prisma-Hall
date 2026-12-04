/* - Paginação compacta com reticências (iniciais, anterior, atual, seguinte e última) - */

type PaginationItem = number | "ellipsis-left" | "ellipsis-right";

// Calcula os botões visíveis para evitar estourar a linha quando há muitas páginas (ex.: 1 2 3 4 … 26 ou 1 … 9 10 11 … 26).

const getVisiblePaginationItems = (currentPage: number, totalPages: number): PaginationItem[] => {
  if (totalPages <= 0) {
    return [];
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  if (safeCurrentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-right", totalPages];
  }

  if (safeCurrentPage >= totalPages - 2) {
    return [1, "ellipsis-left", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "ellipsis-left", safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, "ellipsis-right", totalPages];
};

export { getVisiblePaginationItems, type PaginationItem };
