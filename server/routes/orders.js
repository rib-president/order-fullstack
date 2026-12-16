const express = require('express');
const router = express.Router();
const products = require('../data/products');
const { findOrdersByGuest, cancelOrder } = require('../data/orders');

const DEFAULT_SIZE = 10;
const MAX_SIZE = 50;

// 재고는 서버를 띄울 때마다 처음 값으로 돌아간다.
const STOCK_RESET_AT = Date.now();

const CANCEL_FAILURES = {
    notFound: { status: 404, message: '주문을 찾을 수 없습니다.' },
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

module.exports = router;
