# wishlist API 계약

## 공통
- 다른 출처의 PUT, DELETE는 403. `features/order/api-contract.md`의 "공통: 변경 요청의 출처 확인"을 따름
- 권한: 누구나. `guestId` 쿠키의 찜만 보고 바꿈. 없으면 발급

## GET /wishlist
- 상태: 확정
- 요청: 없음
- 응답 200: `{"items": [{"id": 1, "name": "상품 A", "price": 10000, "desc": "멋진 상품 A 설명", "images": ["https://..."], "stock": 10}]}`. GET /products의 상품과 같은 꼴이고 값은 지금 상품 정보
- 페이징과 정렬: 나누지 않고 전부. 최근 찜한 순. 없어진 상품은 뺌
- 에러: 500 찜 파일을 읽지 못함 (화면은 오류 문구와 다시 시도)
- 변경: wishlist, 2026-12-27, 새로 만듦

## PUT /wishlist/:productId
- 상태: 확정
- 요청: 경로의 `productId` (상품 번호). 본문 없음
- 응답 200: `{"productId": 1, "wished": true}`. 이미 찜했으면 순서도 그대로
- 에러 (본문 `{message}`, 오류이면 찜은 그대로, 화면은 이유를 표시하고 다시 조회)
  - 403: 다른 출처의 요청
  - 404: 없는 상품, 숫자가 아닌 번호
  - 500: 찜 파일을 읽거나 저장하지 못함
- 변경: wishlist, 2026-12-27, 새로 만듦

## DELETE /wishlist/:productId
- 상태: 확정
- 요청: 경로의 `productId` (상품 번호). 본문 없음
- 응답 200: `{"productId": 1, "wished": false}`. 찜하지 않은 상품이나 없어진 상품이어도 200. 기록을 지우며, 다시 찜하면 맨 위로 감
- 에러: PUT과 같음. 단 404는 숫자가 아닌 번호만
- 변경: wishlist, 2026-12-27, 새로 만듦
