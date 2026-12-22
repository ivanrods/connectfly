import { useCallback, useEffect, useRef, useState } from "react";
import * as usersService from "@/services/users.service.js";

const PAGE_LIMIT = 50;

export function useUsers(shouldFetch = false, search = "") {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const pageRef = useRef(1);

  const fetchUsers = useCallback(
    async (pageNum, append) => {
      setLoading(true);
      setError(null);
      try {
        const data = await usersService.listUsers({
          page: pageNum,
          limit: PAGE_LIMIT,
          search,
        });

        if (append) {
          setUsers((prev) => [...prev, ...data.users]);
        } else {
          setUsers(data.users);
        }
        setHasMore(data.hasMore);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [search],
  );

  useEffect(() => {
    if (!shouldFetch) return;

    pageRef.current = 1;
    setUsers([]);
    setHasMore(true);
    fetchUsers(1, false);
  }, [shouldFetch, fetchUsers]);

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    const nextPage = pageRef.current + 1;
    pageRef.current = nextPage;
    fetchUsers(nextPage, true);
  }, [loading, hasMore, fetchUsers]);

  return { users, loading, error, hasMore, loadMore };
}
