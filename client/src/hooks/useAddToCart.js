import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';

// 응답이 더블클릭보다 빨리 오므로 응답 뒤에도 잠깐 잠가 두 번 담기지 않게 한다.
const ADD_UNLOCK_DELAY_MS = 1000;

// 화면에서 한 번만 써서 그 화면의 담기 버튼을 모두 함께 잠근다.
// 서버는 겹친 장바구니 요청을 막지 않아, 다른 상품을 동시에 담으면 하나가 빠질 수 있다.
export function useAddToCart() {
    const { addItem } = useCart();
    const isLockedRef = useRef(false);
    const [isLocked, setIsLocked] = useState(false);

    const { mutate, isPending, isSuccess, error, variables } = useMutation({
        // 기본값은 오프라인이면 요청을 미뤘다가 나중에 보낸다. 바로 실패로 알린다.
        networkMode: 'always',
        mutationFn: async (product) => {
            let result;
            try {
                result = await addItem({
                    // 장바구니는 상품 번호를 문자열로 비교한다. 숫자로 보내면 같은 상품이 두 줄이 되고 수량 변경과 삭제가 안 된다.
                    id: String(product.id),
                    name: product.name,
                    price: product.price,
                    qty: 1,
                });
            } catch {
                // 응답만 못 받고 담겼을 수 있다. 다시 누르면 또 더해지므로 실패로 단정하지 않는다.
                throw new Error('담은 결과를 확인하지 못했습니다. 장바구니를 확인해 주세요.');
            }
            if (!result.success) throw new Error(result.message);
        },
    });

    const addToCart = (product) => {
        // 버튼은 다시 그려진 뒤에야 잠기므로, 그 전에 또 눌린 것은 여기서 막는다.
        if (isLockedRef.current) return;
        isLockedRef.current = true;
        setIsLocked(true);

        mutate(product, {
            onSettled: () => {
                setTimeout(() => {
                    isLockedRef.current = false;
                    setIsLocked(false);
                }, ADD_UNLOCK_DELAY_MS);
            },
        });
    };

    return {
        addToCart,
        isLocked,
        // 마지막으로 누른 상품의 상태. 아직 누르지 않았으면 productId가 없다.
        lastAdd: { productId: variables?.id, isPending, isSuccess, errorMessage: error?.message },
    };
}
