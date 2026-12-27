const express = require('express');
const router = express.Router();
const products = require('../data/products');
const { findWishedProductIds, addWish, removeWish } = require('../data/wishlist');

const PRODUCT_NOT_FOUND = '상품 없음';

// 찜은 상품 번호를 숫자로 저장하므로 경로의 문자열을 숫자로 바꿔 비교한다.
function toProductId(value) {
    return /^\d+$/.test(value) ? Number(value) : null;
}

router.get('/', (req, res) => {
    let productIds;
    try {
        productIds = findWishedProductIds(req.guestId);
    } catch (e) {
        console.error('찜 목록 조회 실패:', e);
        return res.status(500).json({ message: '찜 목록을 불러오지 못했습니다.' });
    }

    // 없어진 상품은 목록에서만 빼고 기록은 남긴다.
    res.json({
        items: productIds.map(id => products.find(p => p.id === id)).filter(Boolean),
    });
});

router.put('/:productId', (req, res) => {
    const productId = toProductId(req.params.productId);
    if (!products.some(p => p.id === productId)) {
        return res.status(404).json({ message: PRODUCT_NOT_FOUND });
    }

    try {
        addWish(req.guestId, productId);
    } catch (e) {
        console.error('찜하기 실패:', e);
        return res.status(500).json({ message: '찜하지 못했습니다.' });
    }
    res.json({ productId, wished: true });
});

// 없어진 상품의 찜도 지울 수 있도록 상품이 있는지는 확인하지 않는다.
router.delete('/:productId', (req, res) => {
    const productId = toProductId(req.params.productId);
    if (productId === null) return res.status(404).json({ message: PRODUCT_NOT_FOUND });

    try {
        removeWish(req.guestId, productId);
    } catch (e) {
        console.error('찜 해제 실패:', e);
        return res.status(500).json({ message: '찜을 해제하지 못했습니다.' });
    }
    res.json({ productId, wished: false });
});

module.exports = router;
