const { randomUUID } = require('crypto');

const COOKIE_NAME = 'guestId';
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const GUEST_COOKIE = /(?:^|;\s*)guestId=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:;|$)/;

// 로그인이 없어 브라우저마다 임의 번호로 주문자를 구분한다.
// 세션은 서버를 다시 띄우면 사라지므로 따로 쿠키를 두고, 들어올 때마다 1년씩 연장한다.
function guest(req, res, next) {
    const match = GUEST_COOKIE.exec(req.headers.cookie || '');
    req.guestId = match ? match[1] : randomUUID();

    res.cookie(COOKIE_NAME, req.guestId, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: ONE_YEAR_MS,
    });
    next();
}

module.exports = guest;
