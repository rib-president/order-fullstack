const express = require('express');
const router = express.Router();
const products = require('../data/products');
const { addOrder } = require('../data/orders');

router.post('/', (req, res) => {
    const requested = req.body?.items;
    if (!Array.isArray(requested) || requested.length === 0) {
        return res.status(400).json({ message: '주문할 상품이 없습니다.' });
    }

    // 같은 상품이 여러 번 오면 합친 수량으로 재고를 확인한다.
    const qtyById = new Map();
    for (const item of requested) {
        if (!Number.isSafeInteger(item?.qty) || item.qty < 1) {
            return res.status(400).json({ message: '수량은 1 이상의 정수여야 합니다.' });
        }
        const id = Number(item.id);
        qtyById.set(id, (qtyById.get(id) || 0) + item.qty);
    }

    const cart = req.session.cart || [];
    const lines = [];
    for (const [id, qty] of qtyById) {
        const product = products.find(p => p.id === id);
        if (!product) {
            return res.status(404).json({ message: '상품 없음' });
        }
        // 이미 주문해 장바구니에서 빠진 상품이 다시 주문되는 것을 막는다.
        const cartItem = cart.find(item => Number(item.id) === id);
        if (!cartItem) {
            return res.status(400).json({ message: `상품(${product.name})이 장바구니에 없습니다.` });
        }
        // 다른 탭에서 수량을 바꾸면 화면의 수량이 장바구니와 다를 수 있다.
        if (Number(cartItem.qty) !== qty) {
            return res.status(400).json({ message: `상품(${product.name}) 수량이 장바구니와 다릅니다. 새로고침해 확인해 주세요.` });
        }
        if (product.stock < qty) {
            return res.status(400).json({ message: `상품(${product.name}) 재고 부족` });
        }
        lines.push({ product, qty });
    }

    let order;
    try {
        order = addOrder(req.guestId, lines.map(({ product, qty }) => ({
            id: product.id,
            name: product.name,
            price: product.price,
            qty,
            image: product.images[0],
        })));
    } catch (e) {
        console.error('주문 저장 실패:', e);
        return res.status(500).json({ message: '주문을 저장하지 못했습니다.' });
    }

    // 저장에 실패하면 아무것도 바뀌지 않도록 재고와 장바구니는 저장한 뒤에 바꾼다.
    for (const { product, qty } of lines) {
        product.stock -= qty;
    }
    req.session.cart = cart.filter(item => !qtyById.has(Number(item.id)));

    res.status(200).json({ message: '주문 완료', order });
});

module.exports = router;
