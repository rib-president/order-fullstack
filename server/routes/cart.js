const express = require('express');
const router = express.Router();
const products = require('../data/products');

const QTY_ERROR = '수량은 1 이상의 정수여야 합니다.';
const isValidQty = (qty) => Number.isSafeInteger(qty) && qty >= 1;

router.get('/', (req, res) => {
    const cart = req.session.cart || [];
    const data = cart.map(item => {
        const product = products.find(p => p.id === Number(item.id));
        return {
            ...item,
            stock: product?.stock ?? 0,
        };
    });

    res.json(data);
});

router.post('/', (req, res) => {
    const { id, name, price, qty } = req.body;
    if (!id || !name || !price || !qty) {
        return res.status(400).json({ message: '필수 항목 누락'});
    }
    if (!isValidQty(qty)) return res.status(400).json({ message: QTY_ERROR });

    const product = products.find((item) => item.id === Number(id));
    if(!product) return res.status(404).json({ message: '상품 없음' });

    if (!req.session.cart) req.session.cart = [];
    
    const existing = req.session.cart.find(item => item.id === id);
    const newQty = (existing?.qty || 0) + Number(qty);

    if(product.stock < newQty) {
        return res.status(400).json({ message: '재고 부족' });
    }

    // 보낸 이름과 가격은 조작할 수 있으므로 서버의 상품 정보를 쓴다. 이미 담긴 상품의 정보도 맞춘다.
    const current = { name: product.name, price: product.price, image: product.images[0], qty: newQty };
    if (existing) {
        Object.assign(existing, current);
    } else {
        req.session.cart.push({ id, ...current });
    }

    const data = req.session.cart.map(item => {
        const product = products.find(p => p.id === Number(item.id));
        return {
            ...item,
            stock: product?.stock ?? 0,
        };
    });

    res.status(201).json({ message: '장바구니에 추가됨', cart: data });
});

// 이미 빠진 상품이 섞여 있어도 나머지를 뺀다. 형식이 잘못됐으면 아무것도 빼지 않는다.
router.post('/remove', (req, res) => {
    const ids = req.body?.ids;
    const isValidIds = Array.isArray(ids) && ids.length > 0
        && ids.every(id => typeof id === 'string' || typeof id === 'number');
    if (!isValidIds) return res.status(400).json({ message: '뺄 상품을 선택해 주세요.' });

    const removedIds = new Set(ids.map(String));
    req.session.cart = (req.session.cart || []).filter(item => !removedIds.has(String(item.id)));

    const data = req.session.cart.map(item => {
        const product = products.find(p => p.id === Number(item.id));
        return {
            ...item,
            stock: product?.stock ?? 0,
        };
    });

    res.json({ message: '장바구니 상품 삭제 성공', cart: data });
});

router.patch('/:id', (req, res) => {
    const { qty } = req.body;
    if (!isValidQty(qty)) return res.status(400).json({ message: QTY_ERROR });

    const id = req.params.id;
    const product = products.find(p => p.id === Number(id));
    if(!product) return res.status(404).json({ message: '상품 없음' });

    if (qty > product.stock) {
        return res.status(400).json({ message: '재고보다 큰 수량 입력으로 실패' });
    }

    const cart = req.session.cart || [];
    const item = cart.find(item => item.id === id);
    if (item) {
        item.qty = qty;

        const data = cart.map(item => {
            const product = products.find(p => p.id === Number(item.id));
            return {
                ...item,
                stock: product?.stock ?? 0,
            };
        });
        res.json(data);
    } else {
        res.status(404).json({ message: '장바구니에 상품 없음' });
    }
});

router.delete('/:id', (req, res) => {
    req.session.cart = (req.session.cart || []).filter(item => item.id !== req.params.id);

    res.json({message: '장바구니 상품 삭제 성공'});
});

module.exports = router;
