import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCancelOrder, useOrders, useReorder } from '../hooks/useOrders';

const SKIPPED_MESSAGES = {
    notFound: () => '지금은 판매하지 않는 상품입니다.',
    soldOut: () => '더 담을 재고가 없습니다.',
    partial: ({ requestedQty, addedQty }) => `재고가 부족해 ${requestedQty}개 중 ${addedQty}개만 담았습니다.`,
};

// 응답이 더블클릭보다 빨리 오므로 담은 뒤에도 잠깐 잠가 두 번 담기지 않게 한다.
const REORDER_UNLOCK_DELAY_MS = 1000;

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

    const cancelDialogRef = useRef(null);
    const isCancelSentRef = useRef(false);
    const [cancelId, setCancelId] = useState(null);
    const {
        mutate: cancelOrder,
        isPending: isCancelling,
        error: cancelError,
        variables: lastCancelId,
        reset: resetCancel } = useCancelOrder();

    const isReorderLockedRef = useRef(false);
    const [isReorderLocked, setIsReorderLocked] = useState(false);
    const {
        mutate: reorder,
        isPending: isReordering,
        data: reorderResult,
        error: reorderError,
        variables: lastReorderId } = useReorder();

    const handleReorder = (id) => {
        // 담을 때마다 수량이 더해지므로, 버튼이 잠기기 전에 또 눌린 것도 막는다.
        if (isReorderLockedRef.current || isCancelling) return;
        isReorderLockedRef.current = true;
        setIsReorderLocked(true);

        reorder(id, {
            onSettled: () => {
                setTimeout(() => {
                    isReorderLockedRef.current = false;
                    setIsReorderLocked(false);
                }, REORDER_UNLOCK_DELAY_MS);
            },
        });
    };

    const openCancelDialog = (id) => {
        resetCancel();
        setCancelId(id);
        cancelDialogRef.current.showModal();
    };

    const handleCancel = () => {
        // 버튼은 다시 그려진 뒤에야 잠기므로, 그 전에 또 눌린 것은 여기서 막는다.
        if (isCancelSentRef.current) return;
        isCancelSentRef.current = true;

        cancelOrder(cancelId, {
            onSettled: () => {
                isCancelSentRef.current = false;
                cancelDialogRef.current?.close();
                // 창을 연 취소 버튼은 잠겼거나 사라져 포커스를 돌려받지 못한다.
                document.getElementById(`order-${cancelId}`)?.focus();
            },
        });
    };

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

            {cancelError && data && !orders.some(order => order.id === lastCancelId) && (
                <p role="alert" className="mb-4 text-red-500">주문번호 {lastCancelId}: {cancelError.message}</p>
            )}

            {data && orders.length === 0 && !error && (
                <div className="text-center text-gray-500">
                    <p className="mb-4">주문 내역이 없습니다.</p>
                    <Link to="/products" className="text-blue-500 underline">상품 보러 가기</Link>
                </div>
            )}

            <ul className="space-y-4">
                {orders.map(({ id, createdAt, items, totalPrice, status, cancelable }) => (
                    <li key={id} className="border p-4 rounded">
                        <div className="flex flex-wrap justify-between gap-2 border-b pb-2 mb-4">
                            <h2 id={`order-${id}`} tabIndex={-1} className="font-semibold">
                                주문번호 {id}
                                {status === 'cancelled' && (
                                    <span className="ml-2 px-2 py-0.5 text-sm bg-gray-200 text-gray-700 rounded">취소됨</span>
                                )}
                            </h2>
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
                        <div className="mt-4 flex justify-end gap-4">
                            <button
                                onClick={() => handleReorder(id)}
                                // disabled로 잠그면 키보드 포커스를 잃는다. 눌린 것은 handleReorder가 막는다.
                                aria-disabled={isReorderLocked || isCancelling}
                                aria-label={`주문번호 ${id} 다시 담기`}
                                className="text-blue-500 hover:underline aria-disabled:text-gray-400 aria-disabled:no-underline"
                            >
                                {isReordering && lastReorderId === id ? '담는 중...' : '다시 담기'}
                            </button>
                            {cancelable && (
                                <button
                                    onClick={() => openCancelDialog(id)}
                                    // 더 보기 중에 취소하면 내역을 다시 조회하면서 더 보기가 중단된다.
                                    disabled={isCancelling || isFetchingNextPage || isReordering}
                                    aria-label={`주문번호 ${id} 취소`}
                                    className="text-red-500 hover:underline disabled:text-gray-400 disabled:no-underline"
                                >
                                    주문 취소
                                </button>
                            )}
                        </div>
                        <div role="status">
                            {reorderResult && lastReorderId === id && (
                                <div className="mt-2 text-right">
                                    <p>{reorderResult.message}</p>
                                    <ul className="text-sm text-gray-600">
                                        {reorderResult.skipped.map(item => (
                                            <li key={item.id}>{item.name}: {SKIPPED_MESSAGES[item.reason](item)}</li>
                                        ))}
                                        {reorderResult.priceChanged.map(item => (
                                            <li key={item.id}>
                                                {item.name}: 가격이 {item.orderedPrice.toLocaleString()}원에서 {item.price.toLocaleString()}원으로 바뀌었습니다.
                                            </li>
                                        ))}
                                    </ul>
                                    <Link to="/cart" className="text-blue-500 underline">장바구니 보기</Link>
                                </div>
                            )}
                        </div>
                        {reorderError && lastReorderId === id && (
                            <p role="alert" className="mt-2 text-right text-red-500">{reorderError.message}</p>
                        )}
                        {cancelError && lastCancelId === id && !(cancelError.isResultUnknown && status === 'cancelled') && (
                            <p role="alert" className="mt-2 text-right text-red-500">{cancelError.message}</p>
                        )}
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

            <dialog
                ref={cancelDialogRef}
                aria-labelledby="cancel-dialog-title"
                onCancel={(e) => { if (isCancelling) e.preventDefault(); }}
                onKeyDown={(e) => { if (isCancelling && e.key === 'Escape') e.preventDefault(); }}
                className="p-8 rounded max-w-sm text-center backdrop:bg-black/50"
            >
                <h2 id="cancel-dialog-title" className="text-2xl font-bold mb-4">주문을 취소할까요?</h2>
                <p className="mb-6">주문번호 {cancelId}의 상품이 모두 취소되며 되돌릴 수 없습니다.</p>
                <div className="flex justify-center gap-4">
                    <button
                        onClick={() => cancelDialogRef.current.close()}
                        disabled={isCancelling}
                        className="border px-6 py-2 rounded disabled:text-gray-400"
                    >
                        닫기
                    </button>
                    <button
                        onClick={handleCancel}
                        disabled={isCancelling}
                        className="bg-red-600 text-white px-6 py-2 rounded hover:bg-red-700 disabled:bg-gray-400"
                    >
                        {isCancelling ? '취소 중...' : '주문 취소'}
                    </button>
                </div>
            </dialog>
        </div>
    );
}
