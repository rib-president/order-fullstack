# wishlist 함정

<!-- 제목에 [resolved]가 붙은 항목은 더 이상 생기지 않는 함정이다. 피하려고 코드를 더 쓰지 않는다. 다시 나오면 표시를 떼고 `재발:` 줄을 더한다. -->

## 첫 접속에 조회를 둘 이상 함께 보내면 손님 번호와 세션이 갈림
- 경로: client/src/contexts/CartContext.jsx, server/middleware/guest.js
- 증상: 쿠키가 없는 첫 화면에서 GET /cart와 GET /wishlist가 겹치면 응답마다 다른 guestId와 connect.sid가 발급되고, 늦게 온 쿠키가 앞의 것을 덮어 장바구니나 찜이 사라짐
- 해결: 첫 장바구니 조회가 끝난 뒤(실패해도) 다른 조회를 시작. 첫 화면에 쿠키를 쓰는 조회를 더하면 useCart의 isFirstFetchDone을 기다리게 함
- 사례: wishlist, 2026-12-27

## 서버에 닿지 못하면 영어 실패 문구가 화면에 그대로 나옴
- 경로: client/src/hooks
- 증상: 서버가 꺼져 있으면 fetch 자체가 실패해 error.message가 Failed to fetch로 보임. res.ok 검사만으로는 걸러지지 않음
- 해결: fetch의 실패도 잡아 같은 한국어 안내로 바꿈(useWishlist.js). useOrders.js와 useProducts.js의 조회에는 같은 방식이 남아 있음
- 사례: wishlist, 2026-12-27

## Regression test candidates
| 일감 | 확인할 것 | 경로 | 상태 |
|---|---|---|---|
| wishlist | 찜이 2개 이상일 때 찜 목록의 앞 카드를 50~200ms 간격으로 두 번 누르면 1개만 해제되고 옆 상품은 그대로 | client/src/pages/WishlistPage.jsx | 제안 |
| wishlist | 쿠키 없이 첫 화면을 열면 guestId가 한 번만 발급되고, 이어서 담은 상품과 찜이 새로고침 뒤에도 남음 | client/src/contexts/CartContext.jsx | 제안 |
| wishlist-add-to-cart | 상세에서 담은 상품을 찜 목록에서 또 담으면 장바구니에 한 줄이고 수량만 1 늘어나며, 수량 변경과 삭제가 됨 | client/src/hooks/useAddToCart.js | 제안 |
