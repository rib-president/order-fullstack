const express = require('express');
const router = express.Router();
const products = require('../data/products');
const { findOrdersByGuest, findOrder, cancelOrder } = require('../data/orders');

const DEFAULT_SIZE = 10;
const MAX_SIZE = 50;

// 재고는 서버를 띄울 때마다 처음 값으로 돌아간다.
const STOCK_RESET_AT = Date.now();

const ORDER_NOT_FOUND = '주문을 찾을 수 없습니다.';

const CANCEL_FAILURES = {
    notFound: { status: 404, message: ORDER_NOT_FOUND },
    alreadyCancelled: { status: 409, message: '이미 취소한 주문입니다.' },
    expired: { status: 409, message: '주문 후 1시간이 지나 취소할 수 없습니다.' },
};

function toPositiveInt(value, fallback) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

router.get('/', (req, res) => {
    const page = toPositiveInt(req.query.page, 1);
    const size = Math.min(toPositiveInt(req.query.size, DEFAULT_SIZE), MAX_SIZE);

    let orders;
    try {
        orders = findOrdersByGuest(req.guestId);
    } catch (e) {
        console.error('주문 내역 조회 실패:', e);
        return res.status(500).json({ message: '주문 내역을 불러오지 못했습니다.' });
    }

    const start = (page - 1) * size;
    res.json({
        items: orders.slice(start, start + size),
        total: orders.length,
    });
});

router.post('/:id/cancel', (req, res) => {
    let result;
    try {
        result = cancelOrder(req.guestId, req.params.id);
    } catch (e) {
        console.error('주문 취소 실패:', e);
        return res.status(500).json({ message: '주문을 취소하지 못했습니다.' });
    }

    if (result.failure) {
        const { status, message } = CANCEL_FAILURES[result.failure];
        return res.status(status).json({ message });
    }

    // 서버를 다시 띄우기 전 주문은 재고가 이미 처음 값으로 돌아갔으므로 더하면 처음보다 많아진다.
    const { order } = result;
    if (Date.parse(order.createdAt) >= STOCK_RESET_AT) {
        for (const item of order.items) {
            const product = products.find(p => p.id === item.id);
            if (product) product.stock += item.qty;
        }
    }

    res.json({ message: '주문 취소 완료', order });
});

router.post('/:id/reorder', (req, res) => {
    let order;
    try {
        order = findOrder(req.guestId, req.params.id);
    } catch (e) {
        console.error('다시 담기 실패:', e);
        return res.status(500).json({ message: '주문을 불러오지 못했습니다.' });
    }
    if (!order) return res.status(404).json({ message: ORDER_NOT_FOUND });

    const cart = req.session.cart || [];
    const skipped = [];
    const priceChanged = [];
    let hasAdded = false;

    for (const { id, name, price: orderedPrice, qty: requestedQty } of order.items) {
        const product = products.find(p => p.id === id);
        if (!product) {
            skipped.push({ id, name, requestedQty, addedQty: 0, reason: 'notFound' });
            continue;
        }

        const existing = cart.find(item => Number(item.id) === id);
        const cartQty = Number(existing?.qty ?? 0);
        // 담아 둔 사이 재고가 줄면 담긴 수량이 재고보다 많을 수 있다. 그때도 담긴 수량은 줄이지 않는다.
        const addedQty = Math.max(0, Math.min(requestedQty, product.stock - cartQty));

        // 주문은 지금 상품 가격으로 되므로 이미 담긴 상품의 정보도 맞춘다.
        const current = { name: product.name, price: product.price, image: product.images[0], qty: cartQty + addedQty };
        if (existing) {
            Object.assign(existing, current);
        } else if (addedQty > 0) {
            // 장바구니의 수량 변경과 삭제는 상품 번호를 문자열로 비교한다.
            cart.push({ id: String(id), ...current });
        }

        if (addedQty < requestedQty) {
            skipped.push({ id, name: product.name, requestedQty, addedQty, reason: addedQty > 0 ? 'partial' : 'soldOut' });
        }
        if (addedQty > 0) {
            hasAdded = true;
            if (product.price !== orderedPrice) {
                priceChanged.push({ id, name: product.name, orderedPrice, price: product.price });
            }
        }
    }

    req.session.cart = cart;

    res.json({
        message: hasAdded ? '장바구니에 담았습니다.' : '담은 상품이 없습니다.',
        cart: cart.map(item => ({
            ...item,
            stock: products.find(p => p.id === Number(item.id))?.stock ?? 0,
        })),
        skipped,
        priceChanged,
    });
});

module.exports = router;
