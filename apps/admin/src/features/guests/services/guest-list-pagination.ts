export const guestListPageSize = 6;

export function guestListPagination(
  requestedPage: number,
  pageCount: number,
  itemCount: number,
) {
  const page = Math.max(1, Math.min(requestedPage, pageCount));
  const offset = (page - 1) * guestListPageSize;
  return {
    page,
    from: itemCount ? offset + 1 : 0,
    to: itemCount ? offset + itemCount : 0,
  };
}
