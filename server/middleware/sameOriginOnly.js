const READ_ONLY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// cors는 다른 출처가 응답을 읽는 것만 막고 요청은 그대로 처리한다.
// 그래서 데이터를 바꾸는 요청은 우리 화면에서 보냈는지 Origin으로 직접 확인한다.
// Origin이 아예 없는 요청(curl, 스크립트)은 통과시키고, "null"은 출처를 숨긴 페이지이므로 거절한다.
function sameOriginOnly(allowedOrigin) {
    return (req, res, next) => {
        if (READ_ONLY_METHODS.has(req.method)) return next();

        const { origin } = req.headers;
        if (origin === undefined || origin === allowedOrigin) return next();

        res.status(403).json({ message: '허용되지 않은 요청입니다.' });
    };
}

module.exports = sameOriginOnly;
