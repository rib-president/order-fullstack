# order API 계약

## 공통: 변경 요청의 출처 확인
- 상태: 확정
- 대상: GET, HEAD, OPTIONS가 아닌 모든 요청. 주문, 취소와 장바구니의 담기, 수량 변경, 삭제 포함
- `Origin`이 `http://localhost:5173`이거나 아예 없으면 처리. 그 밖의 값과 `null`은 거절
- 에러: 403 `{"message": "허용되지 않은 요청입니다."}`. 쿠키를 내려보내지 않고 데이터는 그대로
- 변경: block-cross-origin, 2026-12-24, 새로 만듦

## POST /order
- 상태: 확정
- 권한: 누구나. `guestId` 쿠키(httpOnly, sameSite=lax, 1년)로 주문자를 구분하고 없으면 발급
- 요청: `items` (배열, 필수). 원소는 `id` (상품 번호, 필수), `qty` (1 이상 정수, 필수). 그 밖의 필드(name, price 등)는 쓰지 않음
- 응답 200: `{"message": "주문 완료", "order": {"id": "20261216-0001", "createdAt": "2026-12-16T12:00:00.000Z", "items": [{"id": 1, "name": "상품 A", "price": 10000, "qty": 2, "image": "https://..."}], "totalPrice": 20000, "status": "ordered", "cancelable": true}}`
  - `status`: "ordered" / "cancelled". `cancelable`: 지금 취소할 수 있는지(참/거짓)
- 에러 (본문 `{message}`, 화면은 주문 실패 창에 표시)
  - 400: items가 비었거나 배열이 아님, 수량 오류, 장바구니에 없는 상품, 장바구니와 다른 수량, 재고 부족
  - 403: 다른 출처의 요청 (공통 절)
  - 404: 상품 없음
  - 409: 같은 세션의 다른 주문이나 다시 담기를 처리하는 중 ("다른 주문이나 다시 담기를 처리하고 있습니다. 주문 내역과 장바구니를 확인해 주세요.")
  - 500: 주문 파일을 읽거나 저장하지 못함
- 오류이면 재고, 장바구니, 내역이 모두 그대로
- 변경: order-history, 2026-12-16, 응답에 order 추가, 400 사유 추가, 409와 500 추가
- 변경: order-cancel, 2026-12-17, order에 status와 cancelable 추가
- 변경: block-cross-origin, 2026-12-24, 403 추가
- 변경: reorder, 2026-12-24, 다시 담기를 처리하는 중에도 409, 문구 변경

## GET /orders
- 상태: 확정
- 권한: `guestId` 쿠키의 주문만. 쿠키가 없으면 빈 목록
- 요청: `page` (기본 1), `size` (기본 10, 최대 10). 잘못된 값은 기본값, 10보다 크면 10
- 응답 200: `{"items": [<POST /order의 order와 같은 꼴>], "total": 1}`. `guestId`는 넣지 않음
- 페이징과 정렬: 최신 주문부터, 고정
- 에러: 500 주문 파일을 읽지 못함 (화면은 오류 문구와 다시 시도)
- 변경: order-history, 2026-12-16, 새로 만듦
- 취소한 주문도 목록과 `total`에 남음. `cancelable`은 서버가 응답할 때 계산(주문 후 1시간 안이고 취소하지 않았으면 true)
- 변경: order-cancel, 2026-12-17, 주문마다 status와 cancelable 추가
- 변경: order-list-limit, 2026-12-24, size 최대 50 -> 10

## POST /orders/:id/cancel
- 상태: 확정
- 권한: `guestId` 쿠키의 주문만. 남의 주문은 없는 주문과 같은 404
- 요청: 경로의 `id` (주문번호). 본문 없음
- 응답 200: `{"message": "주문 취소 완료", "order": {"id": "20261216-0001", "createdAt": "2026-12-16T12:00:00.000Z", "items": [{"id": 1, "name": "상품 A", "price": 10000, "qty": 2, "image": "https://..."}], "totalPrice": 20000, "status": "cancelled", "cancelable": false}}`
- 에러 (본문 `{message}`, 화면은 그 주문에 이유를 표시하고 내역을 다시 조회)
  - 403: 다른 출처의 요청 (공통 절)
  - 404: 없는 주문, 남의 주문
  - 409: 이미 취소함, 주문 후 1시간이 지남
  - 500: 주문 파일을 읽거나 저장하지 못함
- 오류이면 재고와 기록이 그대로. 성공하면 수량만큼 재고를 늘림. 서버를 다시 시작하기 전에 한 주문은 재고를 늘리지 않음
- 변경: order-cancel, 2026-12-17, 새로 만듦
- 변경: block-cross-origin, 2026-12-24, 403 추가

## POST /orders/:id/reorder
- 상태: 확정
- 권한: `guestId` 쿠키의 주문만. 남의 주문은 없는 주문과 같은 404. 취소한 주문도 됨
- 요청: 경로의 `id` (주문번호). 본문 없음
- 응답 200: `{"message": "장바구니에 담았습니다.", "cart": [{"id": "1", "name": "상품 A", "price": 10000, "image": "https://...", "qty": 2, "stock": 10}], "skipped": [{"id": 3, "name": "상품 C", "requestedQty": 3, "addedQty": 1, "reason": "partial"}], "priceChanged": [{"id": 1, "name": "상품 A", "orderedPrice": 9000, "price": 10000}]}`
  - `cart`: GET /cart와 같은 꼴
  - `skipped`: 다 담지 못한 상품. `reason`은 "notFound"(없어진 상품) / "soldOut"(더 담을 재고 없음) / "partial"(일부만 담음)
  - `priceChanged`: 담은 상품 중 주문 당시와 지금 가격이 다른 것
  - 하나도 못 담아도 200. message는 "담은 상품이 없습니다."
- 담긴 수량에 주문 수량을 더하되 재고까지만. 이미 담긴 줄의 가격, 이름, 이미지는 지금 서버 값으로 맞춤. 재고는 차감하지 않음
- 에러 (본문 `{message}`, 화면은 그 주문에 이유를 표시)
  - 403: 다른 출처의 요청 (공통 절)
  - 404: 없는 주문, 남의 주문
  - 409: 같은 세션의 주문이나 다시 담기를 처리하는 중
  - 500: 주문 파일을 읽지 못함
- 오류이면 장바구니가 그대로
- 변경: reorder, 2026-12-24, 새로 만듦
