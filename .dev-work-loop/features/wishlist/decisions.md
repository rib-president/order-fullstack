# wishlist 결정

<!-- 제목에 [superseded]가 붙은 항목은 지난 결정이다. 근거로 쓰지 않고 그 항목의 `대체됨:` 줄이 가리키는 항목을 본다. -->

## 찜은 주문처럼 서버 파일에 남김
- 일감: wishlist, 2026-12-27
- 경로: server/data/wishlist.js
- 결정: 저장 위치: 주문처럼 서버 파일에 저장. 서버를 다시 띄워도 남음
- 대안: 장바구니처럼 세션에 저장(서버를 다시 띄우면 사라짐)
- 이유: user-decision. 손님 구분은 주문과 같은 guestId 쿠키
- 제약: 다른 브라우저나 쿠키를 지운 뒤에는 볼 수 없음. 요청마다 파일 전체를 읽고 쓰므로 찜이 많아지면 DB로 이전

## 찜 목록은 나누지 않고 전부 내려보냄
- 일감: wishlist, 2026-12-27
- 경로: server/routes/wishlist.js
- 결정: API: GET /wishlist, PUT /wishlist/:productId, DELETE /wishlist/:productId. 목록은 나누지 않고 한 번에 내려보냄
- 대안: GET /orders처럼 10개씩(상품 카드의 찜 표시에 전체가 필요함)
- 이유: user-decision. 결정할 때 상품은 14개
- 제약: 상품이 많아지면 나눠 내려보내기와 카드의 찜 표시 방법을 다시 정해야 함

## 해제하면 찜 기록을 지우고 보존 기한은 두지 않음
- 일감: wishlist, 2026-12-27
- 경로: server/data/wishlist.js
- 결정: 해제 기록: 기록을 지우고 보존 기한은 두지 않음. 다시 찜하면 맨 위로 감
- 이유: user-decision
- 제약: 해제한 찜의 예전 순서와 시각은 복구되지 않음
