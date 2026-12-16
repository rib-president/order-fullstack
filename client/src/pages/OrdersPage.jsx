import { Link } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders';

export default function OrdersPage() {
    const {
        data,
        error,
        fetchNextPage,
        hasNextPage,
        isFetching,
        isFetchingNextPage,
        isPending,
        refetch } = useOrders();

    // 보는 동안 새 주문이 생기면 다음 페이지에 같은 주문이 다시 올 수 있어 주문 번호로 거른다.
    const orders = [...new Map(
        (data?.pages ?? []).flatMap(page => page.items).map(order => [order.id, order])
    ).values()];

    return (
        <div className="max-w-screen-md mx-auto p-4">
            <h1 className="text-3xl font-bold mb-6">주문 내역</h1>

            {isPending && <p className="text-gray-500">로딩 중...</p>}

            {error && (
                <div role="alert" className="mb-4">
                    <p className="text-red-500 mb-2">{error.message}</p>
                    <button
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="bg-gray-800 text-white px-4 py-2 rounded disabled:bg-gray-400"
                    >
                        다시 시도
                    </button>
                </div>
            )}

            {data && orders.length === 0 && !error && (
                <div className="text-center text-gray-500">
                    <p className="mb-4">주문 내역이 없습니다.</p>
                    <Link to="/products" className="text-blue-500 underline">상품 보러 가기</Link>
                </div>
            )}

            <ul className="space-y-4">
                {orders.map(({ id, createdAt, items, totalPrice }) => (
                    <li key={id} className="border p-4 rounded">
                        <div className="flex flex-wrap justify-between gap-2 border-b pb-2 mb-4">
                            <h2 className="font-semibold">주문번호 {id}</h2>
                            <time dateTime={createdAt} className="text-gray-600">
                                {new Date(createdAt).toLocaleString('ko-KR')}
                            </time>
                        </div>
                        <ul className="space-y-3">
                            {items.map(item => (
                                <li key={item.id} className="flex items-center gap-4">
                                    <img src={item.image} alt="" className="w-16 h-16 object-cover rounded" />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold break-words">{item.name}</p>
                                        <p className="text-gray-600">{item.price.toLocaleString()}원 x {item.qty}개</p>
                                    </div>
                                    <p className="font-semibold whitespace-nowrap">{(item.price * item.qty).toLocaleString()}원</p>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-4 flex justify-between font-bold">
                            <span>합계</span>
                            <span>{totalPrice.toLocaleString()}원</span>
                        </div>
                    </li>
                ))}
            </ul>

            {hasNextPage && (
                <div className="text-center mt-6">
                    <button
                        onClick={() => fetchNextPage()}
                        disabled={isFetching}
                        className="bg-gray-800 text-white px-6 py-2 rounded disabled:bg-gray-400"
                    >
                        {isFetchingNextPage ? '로딩 중...' : '더 보기'}
                    </button>
                </div>
            )}
        </div>
    );
}
