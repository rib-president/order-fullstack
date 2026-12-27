import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';

const WISHLIST_KEY = ['wishlist'];

// 응답이 더블클릭보다 빨리 오므로 응답 뒤에도 잠깐 잠가 찜이 다시 뒤집히지 않게 한다.
const WISH_UNLOCK_DELAY_MS = 1000;

export function useWishlist() {
    const { isFirstFetchDone } = useCart();

    return useQuery({
        queryKey: WISHLIST_KEY,
        // 첫 접속에서 장바구니 조회와 겹치면 손님 번호가 둘 발급된다.
        enabled: isFirstFetchDone,
        queryFn: async () => {
            // 서버에 닿지 못하면 fetch가 영어 문구로 실패하므로 같은 안내로 맞춘다.
            const res = await fetch('http://localhost:4000/wishlist', {
                credentials: 'include'
            }).catch(() => null);
            if (!res?.ok) throw new Error('찜 정보를 불러오지 못했습니다.');
            const { items } = await res.json();
            return items;
        },
        retry: 1,
    });
}

// 잠금은 이 훅을 쓰는 곳마다 따로 걸린다. 버튼마다 쓰면 그 상품만, 화면에서 한 번 쓰면 화면의 모든 찜 버튼이 잠긴다.
export function useToggleWish() {
    const queryClient = useQueryClient();
    const { data: wishedItems } = useWishlist();
    const isLockedRef = useRef(false);
    const [isLocked, setIsLocked] = useState(false);

    const { mutate, reset, error, variables } = useMutation({
        // 기본값은 오프라인이면 요청을 미뤘다가 나중에 보낸다. 바로 실패로 알린다.
        networkMode: 'always',
        mutationFn: async ({ product, wished }) => {
            let res;
            try {
                res = await fetch(`http://localhost:4000/wishlist/${product.id}`, {
                    method: wished ? 'PUT' : 'DELETE',
                    credentials: 'include'
                });
            } catch {
                // 응답만 못 받고 처리는 됐을 수 있으므로 실패로 단정하지 않는다.
                throw new Error('찜 결과를 확인하지 못했습니다.');
            }
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.message || '찜을 변경하지 못했습니다.');
            }
        },
        // 변경 전에 보낸 조회가 늦게 도착해 바뀐 표시를 덮지 않게 한다.
        onMutate: () => queryClient.cancelQueries({ queryKey: WISHLIST_KEY }),
        onSuccess: (_, { product, wished }) => {
            queryClient.setQueryData(WISHLIST_KEY, items => {
                if (!items) return items;
                if (!wished) return items.filter(item => item.id !== product.id);
                return items.some(item => item.id === product.id) ? items : [product, ...items];
            });
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: WISHLIST_KEY });
        },
    });

    // 응답을 못 받았어도 다시 조회해 원한 상태가 됐으면 실패가 아니다.
    // 숨기기만 하면 나중에 찜 상태가 바뀔 때 옛 문구가 다시 보이므로 지운다.
    const isFailureResolved = Boolean(error && wishedItems)
        && wishedItems.some(item => item.id === variables.product.id) === variables.wished;
    useEffect(() => {
        if (isFailureResolved) reset();
    }, [isFailureResolved, reset]);

    const toggleWish = (product, wished, { onSuccess } = {}) => {
        // 버튼은 다시 그려진 뒤에야 잠기므로, 그 전에 또 눌린 것은 여기서 막는다.
        if (isLockedRef.current) return;
        isLockedRef.current = true;
        setIsLocked(true);

        mutate({ product, wished }, {
            onSuccess,
            onSettled: () => {
                setTimeout(() => {
                    isLockedRef.current = false;
                    setIsLocked(false);
                }, WISH_UNLOCK_DELAY_MS);
            },
        });
    };

    return {
        toggleWish,
        isLocked,
        failure: error && !isFailureResolved && { ...variables, message: error.message },
    };
}
