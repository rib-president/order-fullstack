const SESSION_COOKIE = /(?:^|;\s*)connect\.sid=([^;]+)/;
const inProgress = new Set();

// 세션은 요청마다 사본으로 읽히므로, 동시에 온 주문은 장바구니를 비우기 전의 사본을 보고 함께 통과할 수 있다.
// 다시 담기와 선택 삭제도 장바구니를 바꾸므로 겹치면 담은 상품이 빠지거나 주문하거나 뺀 상품이 되살아난다. 그래서 함께 잠근다.
// 세션을 읽기 전에 막고, 바뀐 세션까지 저장된 뒤(응답이 끝난 뒤)에 푼다.
// shortcut: 서버 프로세스 하나에서만 막는다. 여러 대로 늘리면 공용 저장소의 잠금으로 바꾼다.
function oneOrderAtATime(req, res, next) {
    const sessionId = SESSION_COOKIE.exec(req.headers.cookie || '')?.[1];
    if (!sessionId) return next();

    if (inProgress.has(sessionId)) {
        return res.status(409).json({ message: '다른 주문이나 장바구니 변경을 처리하고 있습니다. 주문 내역과 장바구니를 확인해 주세요.' });
    }

    inProgress.add(sessionId);
    res.on('close', () => inProgress.delete(sessionId));
    next();
}

module.exports = oneOrderAtATime;
