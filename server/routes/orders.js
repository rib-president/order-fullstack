const express = require('express');
const router = express.Router();
const { findOrdersByGuest } = require('../data/orders');

const DEFAULT_SIZE = 10;
const MAX_SIZE = 50;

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

module.exports = router;
