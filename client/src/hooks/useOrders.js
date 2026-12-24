import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';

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

export function useCancelOrder() {
    const queryClient = useQueryClient();
    const { fetchCart } = useCart();

    return useMutation({
        // 기본값은 오프라인이면 요청을 미뤘다가 나중에 보낸다. 바로 실패로 알린다.
        networkMode: 'always',
        mutationFn: async (id) => {
            let res;
            try {
                res = await fetch(`http://localhost:4000/orders/${id}/cancel`, {
                    method: 'POST',
                    credentials: 'include'
                });
            } catch {
                // 응답만 못 받고 취소는 됐을 수 있으므로 실패로 단정하지 않는다.
                const error = new Error('취소 결과를 확인하지 못했습니다. 주문 상태를 다시 확인해 주세요.');
                error.isResultUnknown = true;
                throw error;
            }
            const data = await res.json().catch(() => null);
            if (!res.ok || !data) throw new Error(data?.message || '주문을 취소하지 못했습니다.');
            return data.order;
        },
        onSuccess: (cancelled) => {
            // 다시 조회에 실패해도 취소된 상태로 보이도록 먼저 바꿔 둔다.
            queryClient.setQueryData(['orders'], old => old && {
                ...old,
                pages: old.pages.map(page => ({
                    ...page,
                    items: page.items.map(order => order.id === cancelled.id ? cancelled : order),
                })),
            });
        },
        // 이미 취소됐거나 응답만 못 받은 경우에도 내역과 장바구니의 재고 한도를 실제 상태로 맞춘다.
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            // 조회에 실패해도 취소 실패로 보이지 않게 넘어간다.
            fetchCart().catch(() => {});
        },
    });
}

export function useReorder() {
    const { reorder } = useCart();

    return useMutation({
        // 오프라인에서 미뤄 둔 요청이 나중에 담기지 않도록 바로 보낸다.
        networkMode: 'always',
        mutationFn: reorder,
    });
}
