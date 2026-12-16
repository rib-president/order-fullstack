import { useInfiniteQuery } from '@tanstack/react-query';

export function useOrders() {
    return useInfiniteQuery({
        queryKey: ['orders'],
        initialPageParam: 1,
        queryFn: async ({ pageParam }) => {
            const res = await fetch(`http://localhost:4000/orders?page=${pageParam}`, {
                credentials: 'include'
            });
            if (!res.ok) throw new Error('주문 내역을 불러오지 못했습니다.');
            return res.json();
        },
        getNextPageParam: (lastPage, allPages) => {
            const loaded = allPages.flatMap(p => p.items).length;
            return loaded < lastPage.total ? allPages.length + 1 : undefined;
        },
        retry: 1,
    });
}
