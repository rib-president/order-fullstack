import { createContext, useContext, useState, useEffect, useRef } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
    const [cart, setCart] = useState([]);
    // 먼저 보낸 요청의 응답이 늦게 도착해 새 장바구니를 덮지 않도록 순서를 센다.
    const cartVersionRef = useRef(0);
    // 쿠키가 없을 때 조회를 여러 개 함께 보내면 응답마다 다른 손님 번호와 세션이 발급되고,
    // 늦게 온 쿠키가 앞의 것을 덮어 담거나 찜한 상품이 사라진다. 첫 조회가 끝났는지 알려 다른 조회가 기다리게 한다.
    const isFirstFetchSentRef = useRef(false);
    const [isFirstFetchDone, setIsFirstFetchDone] = useState(false);

    useEffect(() => {
        // 개발 모드의 StrictMode는 effect를 두 번 실행한다.
        if (isFirstFetchSentRef.current) return;
        isFirstFetchSentRef.current = true;
        // 실패해도 기다리던 조회는 보낸다.
        fetchCart().finally(() => setIsFirstFetchDone(true));
    }, []);

    
    const fetchCart = async () => {
        const version = ++cartVersionRef.current;
        const res = await fetch('http://localhost:4000/cart', {
            method: 'GET',
            credentials: 'include'
        });
        const data = await res.json();
        if (version === cartVersionRef.current) setCart(data);
        return data;
    }


    // 장바구니를 바꾸는 요청은 모두 이 함수로 보낸다. request는 새 장바구니를 돌려준다.
    // 실패했거나 기다리는 동안 다른 요청을 보냈으면 어느 응답이 최신인지 알 수 없으므로 다시 조회한다.
    const changeCart = async (request) => {
        const version = ++cartVersionRef.current;
        let nextCart;
        try {
            nextCart = await request();
        } finally {
            if (nextCart && version === cartVersionRef.current) setCart(nextCart);
            else fetchCart().catch(() => {});
        }
    };

    const addItem = async (item) => {
        let result = { success: true };
        await changeCart(async () => {
            const res = await fetch('http://localhost:4000/cart', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(item),
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok) result = { success: false, message: data.message || '장바구니 추가 실패' };
            return data.cart;
        });
        return result;
    };

    const removeItem = (id) => changeCart(async () => {
        await fetch(`http://localhost:4000/cart/${id}`, { method: 'DELETE',
        credentials: 'include' });
        return prev => prev.filter(item => item.id !== id);
    });

    const removeItems = (ids) => changeCart(async () => {
        let res;
        let data;
        try {
            res = await fetch('http://localhost:4000/cart/remove', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids }),
                credentials: 'include'
            });
            data = await res.json();
        } catch {
            // 응답만 못 받고 빠졌을 수 있으므로 실패로 단정하지 않는다.
            throw new Error('뺀 결과를 확인하지 못했습니다. 장바구니를 확인해 주세요.');
        }
        if (!res.ok) throw new Error(data.message || '고른 상품을 빼지 못했습니다.');
        return data.cart;
    });

    const updateQty = (id, qty) => changeCart(async () => {
        const res = await fetch(`http://localhost:4000/cart/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ qty }),
            credentials: 'include'
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || '수량 업데이트 실패');
        return data;
    });

    const reorder = async (orderId) => {
        let result;
        await changeCart(async () => {
            let res;
            try {
                res = await fetch(`http://localhost:4000/orders/${orderId}/reorder`, {
                    method: 'POST',
                    credentials: 'include'
                });
                result = await res.json();
            } catch {
                // 응답만 못 받고 담겼을 수 있다. 다시 누르면 또 더해지므로 실패로 단정하지 않는다.
                throw new Error('담은 결과를 확인하지 못했습니다. 장바구니를 확인해 주세요.');
            }
            if (!res.ok) throw new Error(result.message || '장바구니에 담지 못했습니다.');
            return result.cart;
        });
        return result;
    };

    return (
        <CartContext.Provider value={{ items:cart, isFirstFetchDone, fetchCart, addItem, removeItem, removeItems, updateQty, reorder }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}
