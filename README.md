# order-fullstack

상품 조회부터 장바구니, 주문까지 처리하는 주문 서비스를 클라이언트와 서버 모두 직접 구현한 프로젝트입니다.

## 구성

- **client**: React 19, Vite, Tailwind CSS, React Router, TanStack Query 기반 웹 화면
- **server**: Node.js, Express 5 기반 API 서버

## 주요 기능

- 상품 목록: 상품명, 상품 번호 검색, 가격 범위 필터, 가격순, 최신순 정렬, 페이징
- 상품 상세 조회
- 장바구니 담기, 수량 변경, 삭제 (express-session 세션에 저장)
- 장바구니 상품 주문: 재고 확인 후 차감, 주문한 상품은 장바구니에서 제거
- 주문 내역: 같은 브라우저에서 주문한 내역을 최신순으로 조회
- 다시 담기: 지난 주문의 상품을 지금 가격으로 장바구니에 담기. 재고가 모자라면 담을 수 있는 만큼만 담고 알림
- 주문 취소: 주문 후 1시간 안에 주문 전체를 취소. 내역에는 "취소됨"으로 남음
- 찜하기: 상품 목록과 상세에서 찜하고 해제. 찜 목록에서 최근 찜한 순으로 조회

## API

| Method | Endpoint | 설명 |
| --- | --- | --- |
| GET | `/products` | 상품 목록 (`type`, `keyword`, `min`, `max`, `sort`, `page`, `size`) |
| GET | `/products/:id` | 상품 상세 |
| GET | `/cart` | 장바구니 조회 |
| POST | `/cart` | 장바구니 담기 |
| PATCH | `/cart/:id` | 장바구니 수량 변경 |
| DELETE | `/cart/:id` | 장바구니 삭제 |
| POST | `/order` | 주문 (장바구니에 담긴 상품만) |
| GET | `/orders` | 내 주문 내역 (`page`, `size`) |
| POST | `/orders/:id/cancel` | 주문 취소 |
| POST | `/orders/:id/reorder` | 지난 주문의 상품을 장바구니에 다시 담기 |
| GET | `/wishlist` | 내 찜 목록 (최근 찜한 순, 전체) |
| PUT | `/wishlist/:productId` | 찜하기 |
| DELETE | `/wishlist/:productId` | 찜 해제 |

## 데이터 저장

별도 DB는 사용하지 않았습니다.

- 상품: `server/data/products.js`를 파일 DB처럼 사용
- 장바구니: 세션에 저장 (`server/index.js`)
- 주문: `server/data/orders.json`에 저장. 첫 주문 때 만들어지고 git에는 올리지 않음
- 찜: `server/data/wishlist.json`에 저장. 첫 찜 때 만들어지고 git에는 올리지 않음. 해제하면 기록을 지움
- 주문자와 찜한 손님 구분: 로그인 없이 `guestId` 쿠키(1년, 접속할 때마다 연장)로 구분. 다른 브라우저나 쿠키를 지운 뒤에는 이전 내역과 찜을 볼 수 없음
- 재고는 메모리에서만 차감하므로 서버를 다시 띄우면 처음 값으로 돌아감. 주문 내역은 남음
- 취소하면 재고를 되돌림. 단, 서버를 다시 띄우기 전 주문은 재고가 이미 처음 값이므로 되돌리지 않음

## 실행 방법

```bash
# server (http://localhost:4000)
cd server
npm install
node index.js

# client (http://localhost:5173)
cd client
npm install
npm run dev
```
