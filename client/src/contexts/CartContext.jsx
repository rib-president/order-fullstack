import { createContext, useContext, useState, useEffect, useRef } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
    const [cart, setCart] = useState([]);
    // 먼저 보낸 조회가 늦게 도착해 새 장바구니를 덮지 않도록 순서를 센다.
    const cartVersionRef = useRef(0);

    useEffect(() => {
        fetchCart();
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


    const addItem = async (item) => {
        const res = await fetch('http://localhost:4000/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
          credentials: 'include'
        });
        const data = await res.json();
        if (!res.ok) return { success: false, message: data.message || '장바구니 추가 실패' };
        setCart(data.cart);
        return { success: true };
      };

    const removeItem = async (id) => {
        await fetch(`http://localhost:4000/cart/${id}`, { method: 'DELETE',
        credentials: 'include' });
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQty = async (id, qty) => {
        const res = await fetch(`http://localhost:4000/cart/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ qty }),
            credentials: 'include'
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || '수량 업데이트 실패');
        setCart(data);
    };

    const reorder = async (orderId) => {
        let res;
        let data;
        try {
            res = await fetch(`http://localhost:4000/orders/${orderId}/reorder`, {
                method: 'POST',
                credentials: 'include'
            });
            data = await res.json();
        } catch {
            // 응답만 못 받고 담겼을 수 있다. 다시 누르면 또 더해지므로 실패로 단정하지 않는다.
            fetchCart().catch(() => {});
            throw new Error('담은 결과를 확인하지 못했습니다. 장바구니를 확인해 주세요.');
        }
        if (!res.ok) throw new Error(data.message || '장바구니에 담지 못했습니다.');

        cartVersionRef.current += 1;
        setCart(data.cart);
        return data;
    };

    return (
        <CartContext.Provider value={{ items:cart, fetchCart, addItem, removeItem, updateQty, reorder }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}
