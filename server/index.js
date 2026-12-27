const express = require('express');
const session = require('express-session');
const cors = require('cors');
const app = express();
const PORT = 4000;
const CLIENT_ORIGIN = 'http://localhost:5173';

const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/order');
const ordersRoutes = require('./routes/orders');
const wishlistRoutes = require('./routes/wishlist');
const guest = require('./middleware/guest');
const oneOrderAtATime = require('./middleware/oneOrderAtATime');
const sameOriginOnly = require('./middleware/sameOriginOnly');

app.use(cors({
    origin: CLIENT_ORIGIN,
    credentials: true
}));
// 거절할 요청이 쿠키와 세션을 새로 만들지 않도록 다른 처리보다 먼저 확인한다.
app.use(sameOriginOnly(CLIENT_ORIGIN));
app.use(express.json());

app.use('/order', oneOrderAtATime);
app.post('/orders/:id/reorder', oneOrderAtATime);
app.post('/cart/remove', oneOrderAtATime);

app.use(session({
    secret: 'test-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
}));

app.use('/products', productRoutes);
app.use('/cart', guest, cartRoutes);
app.use('/order', guest, orderRoutes);
app.use('/orders', guest, ordersRoutes);
app.use('/wishlist', guest, wishlistRoutes);

app.listen(PORT, () => {
    console.log(`서버 실행됨: http://localhost:${PORT}`)
});