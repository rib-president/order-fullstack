const fs = require('fs');
const path = require('path');

const WISHLIST_FILE = path.join(__dirname, 'wishlist.json');

// shortcut: 요청마다 파일 전체를 읽고 쓴다. 찜이 수만 건으로 늘면 DB로 옮긴다.
function readWishes() {
    let text;
    try {
        text = fs.readFileSync(WISHLIST_FILE, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }

    const wishes = JSON.parse(text);
    if (!Array.isArray(wishes)) throw new Error('찜 파일 형식 오류');
    return wishes;
}

// 쓰다가 멈춰도 기존 파일이 남도록 임시 파일에 쓴 뒤 바꾼다.
function writeWishes(wishes) {
    const tempFile = `${WISHLIST_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(wishes, null, 2));
    fs.renameSync(tempFile, WISHLIST_FILE);
}

// 저장 순서가 찜한 순서이므로 뒤집으면 최신순이다.
function findWishedProductIds(guestId) {
    return readWishes()
        .filter(wish => wish.guestId === guestId)
        .reverse()
        .map(wish => wish.productId);
}

// 추가와 삭제는 읽기부터 저장까지 동기로 처리해, 요청이 겹쳐도 서로의 변경을 덮지 않는다.
function addWish(guestId, productId) {
    const wishes = readWishes();
    if (wishes.some(wish => wish.guestId === guestId && wish.productId === productId)) return;

    writeWishes([...wishes, { guestId, productId, createdAt: new Date().toISOString() }]);
}

function removeWish(guestId, productId) {
    const wishes = readWishes();
    const remaining = wishes.filter(wish => !(wish.guestId === guestId && wish.productId === productId));
    if (remaining.length < wishes.length) writeWishes(remaining);
}

module.exports = { findWishedProductIds, addWish, removeWish };
