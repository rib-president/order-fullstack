const fs = require('fs');
const path = require('path');

const ORDERS_FILE = path.join(__dirname, 'orders.json');
const CANCEL_LIMIT_MS = 60 * 60 * 1000;

// shortcut: 요청마다 파일 전체를 읽고 쓴다. 주문이 수만 건으로 늘면 DB로 옮긴다.
function readOrders() {
    let text;
    try {
        text = fs.readFileSync(ORDERS_FILE, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }

    const orders = JSON.parse(text);
    if (!Array.isArray(orders)) throw new Error('주문 파일 형식 오류');
    return orders;
}

// 쓰다가 멈춰도 기존 파일이 남도록 임시 파일에 쓴 뒤 바꾼다.
function writeOrders(orders) {
    const tempFile = `${ORDERS_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(orders, null, 2));
    fs.renameSync(tempFile, ORDERS_FILE);
}

function nextOrderId(orders, now) {
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const prefix = `${now.getFullYear()}${month}${day}-`;

    const lastSeq = orders
        .filter(order => order.id.startsWith(prefix))
        .reduce((max, order) => Math.max(max, Number(order.id.slice(prefix.length))), 0);

    return prefix + String(lastSeq + 1).padStart(4, '0');
}

// 취소 기능이 생기기 전 주문에는 status가 없다.
function isCancelled(order) {
    return order.status === 'cancelled';
}

function isWithinCancelLimit(order) {
    return Date.now() - Date.parse(order.createdAt) <= CANCEL_LIMIT_MS;
}

function toPublicOrder(order) {
    const { id, createdAt, items, totalPrice } = order;
    return {
        id,
        createdAt,
        items,
        totalPrice,
        status: isCancelled(order) ? 'cancelled' : 'ordered',
        cancelable: !isCancelled(order) && isWithinCancelLimit(order),
    };
}

function addOrder(guestId, items) {
    const orders = readOrders();
    const now = new Date();
    const order = {
        id: nextOrderId(orders, now),
        guestId,
        createdAt: now.toISOString(),
        items,
        totalPrice: items.reduce((sum, item) => sum + item.price * item.qty, 0),
        status: 'ordered',
    };

    writeOrders([...orders, order]);
    return toPublicOrder(order);
}

// 저장 순서가 주문 순서이므로 뒤집으면 최신순이다.
function findOrdersByGuest(guestId) {
    return readOrders()
        .filter(order => order.guestId === guestId)
        .reverse()
        .map(toPublicOrder);
}

function findOrder(guestId, id) {
    const order = readOrders().find(order => order.id === id && order.guestId === guestId);
    return order && toPublicOrder(order);
}

// 읽기부터 저장까지 동기로 처리해, 같은 주문의 취소가 겹쳐도 한 번만 성공한다.
function cancelOrder(guestId, id) {
    const orders = readOrders();
    const order = orders.find(order => order.id === id && order.guestId === guestId);

    if (!order) return { failure: 'notFound' };
    if (isCancelled(order)) return { failure: 'alreadyCancelled' };
    if (!isWithinCancelLimit(order)) return { failure: 'expired' };

    order.status = 'cancelled';
    order.cancelledAt = new Date().toISOString();
    writeOrders(orders);
    return { order: toPublicOrder(order) };
}

module.exports = { addOrder, findOrdersByGuest, findOrder, cancelOrder };
