# order 함정

<!-- 제목에 [resolved]가 붙은 항목은 더 이상 생기지 않는 함정이다. 피하려고 코드를 더 쓰지 않는다. 다시 나오면 표시를 떼고 `재발:` 줄을 더한다. -->

## 동시 요청은 세션 값 검사를 함께 통과함
- 경로: server/routes
- 증상: 같은 세션의 요청이 겹치면 둘째 요청이 첫 요청이 바꾸기 전의 세션 사본으로 검사를 통과함(주문 중복 저장, 75회 중 5회)
- 안 된 방법: 라우트 안에서 장바구니에 담겨 있는지 확인
- 해결: 세션을 읽기 전에 세션 쿠키로 잠그고 응답이 끝난 뒤(close) 풀기. 장바구니 API는 잠그지 않았으므로 같은 문제가 남아 있음
- 사례: order-history, 2026-12-16
- 사례: reorder, 2026-12-24, 다시 담기는 주문과 함께 잠갔지만, 장바구니 담기, 수량 변경, 삭제와 겹치면 지운 상품이 되살아나거나 담은 상품이 빠짐
- 사례: cart-remove-selected, 2026-12-28, 선택 삭제(POST /cart/remove)는 주문, 다시 담기와 함께 잠금. 담기, 수량 변경, 상품별 삭제는 아직 잠그지 않음

## API 서버는 코드를 고쳐도 다시 띄워야 반영됨
- 경로: server/index.js
- 증상: 화면(Vite)은 저절로 바뀌는데 API는 옛 코드로 응답해 검증 결과가 틀림
- 해결: 서버를 다시 띄우고 프로세스 시작 시각(ps -o lstart)이 마지막 서버 커밋보다 뒤인지, 새 동작이 실제로 나오는지 확인. 다시 띄우면 세션, 장바구니, 재고는 초기화
- 사례: order-history, 2026-12-16
- 사례: order-cancel, 2026-12-17, 같은 저장소를 두 폴더에 받아 쓰면 다른 폴더의 서버가 4000을 쓰고 있어도 떠 있는 것으로 보임. 뜬 프로세스의 실행 폴더(lsof -a -p <pid> -d cwd)가 검증할 폴더인지 확인
- 사례: cart-qty-validation, 2026-12-27, 포트 4000이 코드에 박혀 있어 worktree 서버를 함께 띄울 수 없음. 저장소 밖 스크립트에서 net.Server.prototype.listen의 4000을 다른 포트로 바꾸고 node -r <스크립트> server/index.js로 띄움
- 사례: wishlist-add-to-cart, 2026-12-27, 옛 서버가 4000을 쥔 채 새로 띄우면 '서버 실행됨'을 찍고 오류 없이 바로 끝남(Express 5가 포트 오류도 listen 콜백으로 넘김). 먼저 옛 프로세스를 내리고 시작 시각으로 확인

## localhost의 다른 포트로만 확인하면 다른 사이트에서 나는 피해가 안 보임
- 경로: server/middleware/guest.js
- 증상: localhost의 다른 포트는 쿠키 기준으로 같은 사이트라 guestId가 실려 옴. 127.0.0.1 페이지의 폼 전송에는 실리지 않아 서버가 새 guestId를 내려보내고 내역이 0건이 됨
- 안 된 방법: 다른 포트의 페이지에서만 요청을 보내 확인
- 해결: http://127.0.0.1:<포트>에 띄운 페이지의 폼 전송으로도 guestId와 내역이 그대로인지 확인
- 사례: block-cross-origin, 2026-12-24

## 응답이 빠르면 처리 중 잠금만으로는 더블클릭이 두 번 처리됨
- 경로: client/src/pages/OrdersPage.jsx
- 증상: 누를 때마다 더해지는 버튼을 더블클릭하면 두 번 처리됨. 로컬 응답이 약 3ms라 두 번째 클릭 전에 잠금이 풀림
- 안 된 방법: 처리 중에만 버튼 잠금
- 해결: 응답 뒤에도 1초 더 잠금. 검증은 50~200ms 간격의 두 번 클릭으로 함(0ms 간격으로는 드러나지 않음)
- 사례: reorder, 2026-12-24
- 사례: wishlist, 2026-12-27, 찜 목록에서 해제하면 다음 카드가 같은 자리로 와, 누른 상품만 잠그면 둘째 클릭이 옆 상품을 해제함. 누르면 사라지는 목록은 화면의 모든 버튼을 함께 잠금(client/src/pages/WishlistPage.jsx)
- 사례: cart-remove-selected, 2026-12-28, 처리 뒤 바로 닫히는 확인 창은 둘째 클릭이 뒤에 있는 버튼에 닿을 수 있음. 빼기를 누른 뒤 1초까지 창을 열어 둠(client/src/pages/CartPage.jsx). 닫기 버튼의 더블클릭은 막지 않음

## 장바구니는 상품 번호를 문자열로 비교함
- 경로: server/routes/cart.js
- 증상: 상품 조회와 찜 목록의 번호는 숫자라 그대로 POST /cart에 보내면 상세에서 담은 같은 상품과 두 줄이 되고, 수량 변경은 404, 삭제는 200인데 지워지지 않음
- 해결: 담을 때 String(product.id)로 보냄(client/src/hooks/useAddToCart.js)
- 사례: wishlist-add-to-cart, 2026-12-27

## 처리 중 확인 창은 창에서만 Esc를 막으면 닫힘
- 경로: client/src/pages
- 증상: 처리 중에 Esc를 연달아 누르거나, Tab으로 포커스가 창 밖(body)에 나간 뒤 Esc를 두 번 누르면 dialog가 닫힘
- 안 된 방법: onCancel의 preventDefault만 쓰기(연달아 누르면 브라우저가 막지 못하게 함), dialog의 onKeyDown으로 막기(포커스가 body에 있으면 키를 받지 못함)
- 해결: 처리하는 동안 document의 keydown에서 Escape를 막음(client/src/pages/CartPage.jsx). headless Chrome은 Tab이 창 안에서만 돌아 재현되지 않으므로 실제 Chrome으로 확인하거나 포커스를 body로 옮겨 확인. 주문 취소 창(client/src/pages/OrdersPage.jsx)은 dialog의 onKeyDown으로 막고 있어 같은 문제가 있을 수 있음(확인 안 함)
- 사례: cart-remove-selected, 2026-12-28

## Regression test candidates
| 일감 | 확인할 것 | 경로 | 상태 |
|---|---|---|---|
| order-history | 같은 세션으로 POST /order를 동시에 여러 번 보내면 1건만 저장되고 나머지는 409 | server/routes/order.js | 제안 |
| order-history | 상품 여러 개 중 하나가 재고 부족이면 재고, 장바구니, 내역이 모두 그대로 | server/routes/order.js | 제안 |
| order-cancel | 같은 주문을 동시에 여러 번 취소하면 1건만 200이고 나머지는 409, 재고는 한 번만 늘어남 | server/routes/orders.js | 제안 |
| order-cancel | 서버를 다시 띄우기 전 주문을 취소하면 200이고 재고는 그대로 | server/routes/orders.js | 제안 |
| block-cross-origin | Origin이 다른 출처이거나 null인 변경 요청은 403이고 Set-Cookie가 없으며 주문, 재고, 장바구니가 그대로 | server/middleware/sameOriginOnly.js | 제안 |
| reorder | 같은 세션으로 POST /order와 POST /orders/:id/reorder를 동시에 보내면 하나만 200이고 나머지는 409 | server/middleware/oneOrderAtATime.js | 제안 |
| reorder | 담긴 수량이 재고보다 많을 때 다시 담으면 200이고 담긴 수량은 줄지 않으며 skipped의 reason이 soldOut | server/routes/orders.js | 제안 |
| order-list-limit | 주문이 10건 넘을 때 GET /orders에 size=11이나 50을 보내면 최신 10건만, size=50&page=2면 11번째부터 10건 | server/routes/orders.js | 제안 |
| cart-add-trust-server | POST /cart에 틀린 name과 price(가격 1, 음수, 글자)를 보내도 201이고 장바구니의 이름, 가격, 이미지는 서버 상품 값 | server/routes/cart.js | 제안 |
| cart-remove-selected | POST /cart/remove에 이미 빠진 번호를 섞어 보내면 200이고 나머지만 빠짐. ids가 배열이 아니거나 비었거나 글자, 숫자가 아닌 값이 섞이면 400이고 장바구니가 그대로 | server/routes/cart.js | 제안 |
| cart-remove-selected | 같은 세션의 POST /order나 POST /orders/:id/reorder를 처리하는 중에 POST /cart/remove를 보내면 409이고, 반대 순서도 409 | server/middleware/oneOrderAtATime.js | 제안 |
