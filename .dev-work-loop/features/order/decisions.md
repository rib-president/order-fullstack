# order 결정

<!-- 제목에 [superseded]가 붙은 항목은 지난 결정이다. 근거로 쓰지 않고 그 항목의 `대체됨:` 줄이 가리키는 항목을 본다. -->

## 주문은 서버 파일에 남기고 손님은 guestId 쿠키로 구분
- 일감: order-history, 2026-12-16
- 경로: server/data/orders.js, server/middleware/guest.js
- 결정: 서버 파일 + 브라우저 쿠키
- 대안: 주문자 연락처 입력(개인정보 저장), 브라우저에만 저장(서버에 기록 없음)
- 이유: user-decision. 세션은 메모리에만 있어 서버를 다시 띄우면 사라짐. 껐다 켠 뒤에도 보여야 함
- 제약: 다른 브라우저나 쿠키를 지운 뒤에는 볼 수 없음. 요청마다 파일 전체를 읽고 쓰므로 주문이 많아지면 DB로 이전

## 내역은 주문 당시 상품 정보와 서버 상품 가격으로 보존
- 일감: order-history, 2026-12-16
- 경로: server/routes/order.js
- 결정: 상품 정보: 주문 당시 정보. 금액 기준: 주문 순간의 서버 상품 가격
- 대안: 지금 상품 정보(가격이 바뀌면 지난 금액도 바뀜), 장바구니에 담을 때의 가격(브라우저가 보낸 값이라 조작 가능)
- 이유: user-decision
- 제약: 장바구니에 담은 뒤 가격이 바뀌면 화면에서 본 금액과 다를 수 있음

## 주문은 전부 확인 후 한 번에 반영하고 장바구니와 다르면 거절
- 일감: order-history, 2026-12-16
- 경로: server/routes/order.js
- 결정: 주문 조건: 전부 확인 후 한 번에 + 장바구니 대조. 수량 차이: 장바구니에 담긴 수량과 다르면 400으로 거절
- 대안: 전부 확인만 하고 장바구니는 보지 않음(중복 주문을 화면 버튼 잠금으로만 막음)
- 이유: user-decision. 전에는 일부 상품이 실패해도 앞 상품 재고가 깎이고 음수 수량도 통과
- 제약: 장바구니를 거치지 않는 바로 주문을 만들려면 다시 정해야 함

## 같은 세션의 동시 주문은 409로 거절
- 일감: order-history, 2026-12-16
- 경로: server/middleware/oneOrderAtATime.js, server/index.js
- 결정: 동시 주문: 서버에서 막음 (같은 세션의 다른 주문을 처리하는 동안 409)
- 대안: 한계로 두기(동시 주문 75회 중 5회 중복 저장)
- 이유: user-decision
- 제약: 프로세스 하나에서만 막음. 서버가 여러 대면 공용 잠금 필요. 세션 미들웨어보다 먼저 등록해야 함

## 주문 파일에 문제가 있으면 주문과 내역만 막음
- 일감: order-history, 2026-12-16
- 경로: server/data/orders.js, server/routes/order.js, server/routes/orders.js
- 결정: 파일 문제: 주문과 내역만 막기
- 대안: 서버를 띄우지 않기(상품 조회까지 멈춤), 내역 없이 주문 받기(그 주문은 영영 볼 수 없음)
- 이유: user-decision. 재고와 장바구니는 그대로이고 깨진 파일은 덮어쓰지 않음
- 제약: 깨진 파일은 사람이 고치거나 치워야 주문이 다시 됨

## 서버 재기동 뒤 재고 초기화는 그대로 둠
- 일감: order-history, 2026-12-16
- 경로: server/data/products.js
- 결정: 재고: 이번에는 그대로 두기
- 대안: 주문 기록으로 재고 다시 계산
- 이유: user-decision. 전부터 있던 동작
- 제약: 재기동 뒤에는 내역의 판매 수량이 처음 재고보다 많을 수 있음

## 주문 목록은 한 번에 10개까지만 내려보냄
- 경로: server/routes/orders.js
- 결정: 한 번에 최대 10개
- 이유: 한 화면에 10개씩만 보여 줌

## 취소는 주문 전체만
- 일감: order-cancel, 2026-12-17
- 경로: server/routes/orders.js
- 결정: 취소 단위: 주문 전체만 취소
- 대안: 상품별 취소(합계와 표시 방식을 따로 정해야 함)
- 이유: user-decision(기획 답변). 변경이 작음
- 제약: 상품별 취소를 더하려면 status, 합계, 재고 복구 수량을 다시 정해야 함

## 취소 기한은 주문 후 1시간이고 기존 주문에도 적용
- 일감: order-cancel, 2026-12-17
- 경로: server/data/orders.js
- 결정: 취소 기한: 주문 후 1시간. 지난 주문은 취소 버튼을 숨김. 이 기능이 생기기 전 주문에도 같은 기한 적용
- 이유: user-decision(기획 답변). 배송이나 처리 상태가 없어 주문 시각만 기준으로 쓸 수 있음

## 취소하면 재고를 되돌리되 재기동 전 주문은 제외
- 일감: order-cancel, 2026-12-17
- 경로: server/routes/orders.js
- 결정: 재고: 취소하면 그 수량만큼 다시 늘림. 서버를 다시 시작하기 전에 한 주문은 취소만 하고 재고는 늘리지 않음
- 대안: 항상 되돌림(재기동으로 이미 처음 값이 된 재고가 처음보다 많아짐)
- 이유: user-decision(기획 답변)
- 제약: 재고를 파일이나 DB에 저장하게 되면 이 예외를 없애야 함

## 취소한 주문은 내역과 파일에 기한 없이 남김
- 일감: order-cancel, 2026-12-17
- 경로: server/data/orders.js
- 결정: 취소한 주문: 내역에 그대로 두고 '취소됨'으로 표시. 취소한 시각은 화면에 보여 주지 않음. 주문 기록은 지우지 않고 기한 없이 보관
- 이유: user-decision(기획 답변)

## 취소 가능 여부는 서버가 계산해 내려보냄
- 일감: order-cancel, 2026-12-17
- 경로: server/data/orders.js
- 결정: API 계약: 참/거짓 cancelable. POST /orders/:id/cancel -> 200 {message, order}. 기존 POST /order와 GET /orders의 주문에도 status(ordered/cancelled)와 cancelable을 더함
- 대안: 기한 시각 cancelableUntil(사용자 PC 시계가 틀리면 버튼이 잘못 보임)
- 이유: user-decision

## 모든 변경 요청은 우리 화면에서 온 것만 받음
- 일감: block-cross-origin, 2026-12-24
- 경로: server/index.js, server/middleware/sameOriginOnly.js
- 결정: 적용 범위: 모든 변경 요청. 새 API도 자동으로 막음. 거절 응답: 403과 "허용되지 않은 요청입니다."
- 대안: /cart, /order, /orders에만 걸기(새 API를 만들 때 빠뜨릴 수 있음)
- 이유: user-decision. cors는 응답을 읽는 것만 막고 요청은 처리함
- 제약: 나중에 만들 로그인이나 외부 서비스 호출에도 걸림. 쿠키와 세션 처리보다 먼저 등록해야 함

## Origin이 아예 없는 요청은 통과
- 일감: block-cross-origin, 2026-12-24
- 경로: server/middleware/sameOriginOnly.js
- 결정: 출처 표시(Origin)가 아예 없는 요청: 통과. curl과 스크립트가 지금처럼 됨
- 대안: 거절(curl과 검증 스크립트가 Origin을 넣어야 함)
- 이유: user-decision
- 제약: Origin을 빼고 보내는 브라우저나 확장 프로그램은 막지 못함

## 다시 담기는 주문 전체를 담을 수 있는 만큼 더하고 못 담은 것을 알림
- 일감: reorder, 2026-12-24
- 경로: server/routes/orders.js
- 결정: 담는 단위: 주문의 상품 전부. 재고 부족, 없어진 상품: 담을 수 있는 만큼 담고 알림. 이미 담긴 상품: 지금 수량에 더함. 취소한 주문: 다시 담기 허용. 하나도 못 담아도 200
- 대안: 하나라도 안 되면 전부 거절(한 상품 때문에 나머지도 못 담음), 주문 수량까지만 채움, 하나도 못 담으면 409
- 이유: user-decision
- 제약: 다시 누르면 또 더해짐. 재고가 없거나 없어진 상품은 이유만 보이고 못 담은 수량은 보이지 않음

## 다시 담으면 지금 상품 가격으로 맞추고 바뀐 가격을 알림
- 일감: reorder, 2026-12-24
- 경로: server/routes/orders.js
- 결정: 바뀐 가격: 알리고, 이미 담긴 줄도 지금 가격으로 맞춤
- 대안: 알리지 않음(내역에서 본 가격과 다른 이유를 모름), 이미 담긴 줄은 그대로 둠(합계가 실제 주문 금액과 다름)
- 이유: user-decision. 주문 금액은 주문 순간의 서버 상품 가격
- 제약: 실제로 담은 상품의 가격 차이만 알림

## 다시 담기도 주문과 같은 세션 잠금을 쓰고 겹치면 409
- 일감: reorder, 2026-12-24
- 경로: server/index.js
- 결정: 다른 탭의 주문과 겹칠 때: 주문과 같은 잠금으로 막고 409. 기존 주문의 409 문구도 둘 다에 맞게 바뀜
- 대안: 그대로 둠(담은 상품이 빠지거나 방금 주문한 상품이 장바구니에 되살아남)
- 이유: user-decision
- 제약: 장바구니 담기, 수량 변경, 삭제는 잠그지 않아 다시 담기와 겹치면 서로 덮음(이번 범위에서 뺌)

## 장바구니 담기와 수량 변경은 1 이상 정수만 받음
- 일감: cart-qty-validation, 2026-12-27
- 경로: server/routes/cart.js
- 결정: PATCH /cart/:id와 POST /cart 모두 qty가 1 이상 정수가 아니면 400 '수량은 1 이상의 정수여야 합니다.'(글자 "3"도 거절, 주문 API와 같은 기준)
- 대안: PATCH만 고침(담기로 음수가 계속 들어옴)
- 이유: user-decision. 재고 비교만으로는 음수와 글자가 통과

## 장바구니에 담을 때 이름과 가격은 서버 상품 값으로 저장
- 일감: cart-add-trust-server, 2026-12-27
- 경로: server/routes/cart.js
- 결정: POST /cart는 보낸 name, price를 쓰지 않고 서버 상품 값으로 저장. 이미 담긴 줄도 서버 값으로 맞춤. name, price 필수(없으면 400)는 그대로라 요청 형식은 안 바뀜
- 대안: 서버 값과 다르면 400으로 거절(화면을 열어 둔 사이 가격이 바뀐 정상 사용자도 담지 못함), 필수도 해제(API 계약이 바뀜)
- 이유: user-decision. 보낸 값은 조작할 수 있고 주문 금액은 서버 상품 가격

## 선택 삭제도 주문, 다시 담기와 같은 세션 잠금을 쓰고 겹치면 409
- 일감: cart-remove-selected, 2026-12-28
- 경로: server/index.js, server/middleware/oneOrderAtATime.js
- 결정: 겹침: 주문, 다시 담기와만 막음. 겹치면 409이고 주문과 다시 담기도 409를 받을 수 있음. 공용 문구는 '다른 주문이나 장바구니 변경을 처리하고 있습니다. 주문 내역과 장바구니를 확인해 주세요.'
- 대안: 잠그지 않음(뺀 상품이 되살아나거나 주문한 상품이 장바구니에 남음)
- 이유: user-decision
- 제약: 다른 탭의 담기, 수량 변경, 상품별 삭제와 겹치는 문제는 남음

## 고른 상품 빼기는 POST /cart/remove로 받고 이미 빠진 상품이 있어도 200
- 일감: cart-remove-selected, 2026-12-28
- 경로: server/routes/cart.js
- 결정: API: POST /cart/remove, 본문 {ids: ["1", "3"]}, 응답 200 {message, cart}. 이미 빠진 상품이 있어도 200으로 나머지를 뺌. 빈 배열이나 잘못된 형식은 400이고 아무것도 빼지 않음
- 대안: DELETE 본문으로 받기(중간 장비나 도구가 본문을 버릴 수 있음)
- 이유: user-decision. 상품별 삭제(DELETE /cart/:id)도 없는 상품에 200

## 고른 상품은 확인 창에서 확인해야 뺌
- 일감: cart-remove-selected, 2026-12-28
- 경로: client/src/pages/CartPage.jsx
- 결정: 확인 창: 확인 창 띄움
- 이유: user-decision. 여러 상품이 한 번에 빠지고 되돌리기가 없음
- 제약: 상품별 삭제는 확인 없이 바로 빠짐

## Unconfirmed assumptions
| 가정 | 경로 | 처음 일감 | 다시 쓴 일감 |
|---|---|---|---|
| 주문 기록의 보존 기한을 두지 않음. 쿠키가 만료된 손님의 주문도 파일에 계속 남음 | server/data/orders.js | order-history, 2026-12-16 | 확정: 취소한 주문은 내역과 파일에 기한 없이 남김 (order-cancel) |
| 동시 취소용 잠금을 두지 않음. 주문 파일 읽기부터 저장까지 동기라 프로세스 하나에서는 겹치지 않음 | server/data/orders.js | order-cancel, 2026-12-17 | wishlist, 2026-12-27 |
| 취소 시각(cancelledAt)은 파일에만 남기고 응답에 넣지 않음. 나중에 되살릴 수 없는 값이라 기록만 해 둠 | server/data/orders.js | order-cancel, 2026-12-17 | |
| 토큰 대신 Origin 헤더로 판정하고 null은 거절. 허용 출처가 하나이고, no-referrer 페이지의 폼은 Chrome이 null을 붙임 | server/middleware/sameOriginOnly.js | block-cross-origin, 2026-12-24 | |
| 세션 쿠키의 sameSite는 바꾸지 않음. 다른 출처의 변경 요청은 쿠키 처리 전에 막힘(Origin 없는 요청은 예외) | server/index.js | block-cross-origin, 2026-12-24 | |
| 선택 삭제를 처리하는 동안 확인 창을 닫을 수 없고 시간 제한도 없음. 서버가 응답하지 않으면 새로고침해야 벗어남 | client/src/pages/CartPage.jsx | cart-remove-selected, 2026-12-28 | |
