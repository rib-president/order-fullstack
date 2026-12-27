import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCart } from '../contexts/CartContext';

// 응답이 더블클릭보다 빨리 와도 창을 잠깐 열어 두어, 두 번째 클릭이 뒤에 있는 버튼에 닿지 않게 한다.
const REMOVE_DIALOG_MIN_OPEN_MS = 1000;

export default function CartPage() {
    const queryClient = useQueryClient();
    const [qtyMap, setQtyMap] = useState({});
    const { items = [], fetchCart, updateQty, removeItem, removeItems } = useCart();
    const [isOrderModalOpen, setOrderModalOpen] = useState(false);
    const [orderError, setOrderError] = useState(null);
    const [isOrdering, setIsOrdering] = useState(false);

    const [selectedIds, setSelectedIds] = useState([]);
    // 상품별 삭제 등으로 이미 빠진 상품의 선택은 세지 않는다.
    const selectedIdsInCart = items.map(item => item.id).filter(id => selectedIds.includes(id));
    const isAllSelected = selectedIdsInCart.length === items.length;

    const removeDialogRef = useRef(null);
    const isRemoveSentRef = useRef(false);
    // 창을 연 때의 선택. 비어 있으면 창이 닫혀 있다.
    const [removeTargetIds, setRemoveTargetIds] = useState([]);
    const isRemoveDialogOpen = removeTargetIds.length > 0;
    const [isRemoving, setIsRemoving] = useState(false);
    const [removeError, setRemoveError] = useState(null);

    const shouldMoveFocusRef = useRef(false);
    const headingRef = useRef(null);
    const emptyMessageRef = useRef(null);
    const removeErrorRef = useRef(null);

    const totalPrice = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    const handleOrder = async () => {
        setOrderError(null);

        if (selectedIds.length === 0) {
            alert('주문할 상품을 선택하세요.');
            return;
        }

        const selectedItems = items.filter(item => selectedIds.includes(item.id));

        setIsOrdering(true);

        try {
            const res = await fetch('http://localhost:4000/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: selectedItems }),
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || '주문 실패');
            }
            
            setOrderModalOpen(true);            
        } catch (e) {
            setOrderError(e.message);
            return;
        } finally {
            setIsOrdering(false);
        }

        // 주문 전에 본 내역이 남아 있으면 새 주문이 빠진 채 잠깐 보이므로 비운다.
        queryClient.removeQueries({ queryKey: ['orders'] });

        // 완료 창을 닫지 않고 다른 화면으로 가도 장바구니가 맞도록 바로 다시 조회한다.
        // 주문은 이미 끝났으므로 조회에 실패해도 주문 실패로 보이지 않게 한다. 창을 닫을 때 다시 조회한다.
        setSelectedIds([]);
        await fetchCart().catch(() => {});
    };

    const handleCloseModal = async () => {
        setOrderModalOpen(false);
        setOrderError(null);

        await fetchCart();

        setSelectedIds([]);
    };

    const fetchLatestCart = async() => {

    }

    const toggleAll = () => {
        if (isAllSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(items.map(item => item.id));
        }
    };

    const openRemoveDialog = () => {
        setRemoveError(null);
        setRemoveTargetIds(selectedIdsInCart);
        removeDialogRef.current.showModal();
    };

    const handleRemoveSelected = async () => {
        // 버튼은 다시 그려진 뒤에야 잠기므로, 그 전에 또 눌린 것은 여기서 막는다.
        if (isRemoveSentRef.current) return;
        isRemoveSentRef.current = true;
        setIsRemoving(true);

        const minOpenTime = new Promise(resolve => setTimeout(resolve, REMOVE_DIALOG_MIN_OPEN_MS));
        let errorMessage = null;
        try {
            await removeItems(removeTargetIds);
            setSelectedIds(prev => prev.filter(id => !removeTargetIds.includes(id)));
        } catch (e) {
            errorMessage = e.message;
        }
        await minOpenTime;

        isRemoveSentRef.current = false;
        setIsRemoving(false);
        setRemoveError(errorMessage);
        if (removeDialogRef.current?.open) {
            shouldMoveFocusRef.current = true;
            removeDialogRef.current.close();
        }
    };

    // Esc를 연달아 누르면 브라우저가 cancel 이벤트를 막지 못하게 하므로, 빼는 동안에는 키 입력부터 막는다.
    // Tab을 누르면 포커스가 창 밖으로 나갈 수 있어 창이 아니라 문서에서 받는다.
    useEffect(() => {
        if (!isRemoving) return;
        const blockEscape = (e) => { if (e.key === 'Escape') e.preventDefault(); };
        document.addEventListener('keydown', blockEscape);
        return () => document.removeEventListener('keydown', blockEscape);
    }, [isRemoving]);

    // 창을 연 버튼은 잠겼거나 사라져 포커스를 돌려받지 못하므로, 창이 닫힌 뒤 화면에 남은 문구로 옮긴다.
    useEffect(() => {
        if (isRemoveDialogOpen || !shouldMoveFocusRef.current) return;
        shouldMoveFocusRef.current = false;
        (removeErrorRef.current ?? emptyMessageRef.current ?? headingRef.current)?.focus();
    }, [isRemoveDialogOpen]);

    useEffect(() => {
        const initialMap = {};
        items.forEach(item => {
            initialMap[item.id] = item.qty;
        });
        setQtyMap(initialMap);
    }, [items]);

    const removeErrorMessage = removeError && (
        <p ref={removeErrorRef} tabIndex={-1} role="alert" className="mb-4 text-red-500">{removeError}</p>
    );

    if (items.length === 0 && !isOrderModalOpen && !isRemoveDialogOpen) {
        return (
            <div className="p-4 text-center">
                {removeErrorMessage}
                <p ref={emptyMessageRef} tabIndex={-1} className="text-gray-500">장바구니가 비어 있습니다.</p>
            </div>
        );
    }

    return (
        <div className="max-w-screen-md mx-auto p-4">
            <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold mb-6">장바구니</h1>
            {removeErrorMessage}
            <div className="mb-2 flex items-center gap-4 text-sm">
                <button onClick={toggleAll} className="text-blue-500 underline">
                    {isAllSelected ? '전체 해제' : '전체 선택'}
                </button>
                <button
                    onClick={openRemoveDialog}
                    disabled={selectedIdsInCart.length === 0}
                    className="text-red-500 underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
                >
                    선택 삭제 ({selectedIdsInCart.length})
                </button>
            </div>
            <ul className="space-y-4">
                {items.map(({ id, name, price, qty, image, stock = 0}) => (
                    <li key={id} className="flex items-center gap-4 border p-4 rounded">
                        <input type="checkbox" checked={selectedIds.includes(id)}
                            onChange={() => {
                                setSelectedIds(prev => prev.includes(id) ?
                                    prev.filter(itemId => itemId !== id)
                                    : [...prev, id]
                                );
                            }}
                            className="mr-2"
                        />
                        <img src={image} alt={name} className="w-20 h-20 object-cover rounded" /> 
                        <div className="flex-1">
                            <h2 className="font-semibold text-lg">{name}</h2>
                            <p className="text-gray-600">{price.toLocaleString()}원</p>

                            <div className="mt-2 flex items-center gap-2">                                
                                <input 
                                    type="number"
                                    min={1}
                                    max={stock}
                                    value={isNaN(Number(qtyMap[id])) || qtyMap[id] === ''
                                        ? '' : qtyMap[id]}
                                    onChange={(e) => {
                                        let value = e.target.value;

                                        if (!/^\d*$/.test(value)) return;                                

                                        let numericValue = parseInt(value, 10);

                                        if(numericValue > parseInt(stock, 10))  numericValue = stock;

                                        if(numericValue == 0) numericValue = 1;
                                
                                        setQtyMap(prev => ({ ...prev, [id]: numericValue.toString() }));
                                        
                                    }}
                                    className="w-20 text-center border rounded"
                                />
                                <button
                                    onClick={() => {
                                        let val = parseInt(qtyMap[id], 10);                                        
                                        updateQty(id, val);
                                    }}
                                    className="ml-2 px-2 py-1 bg-blue-600 text-white rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    disabled={
                                        isNaN(parseInt(qtyMap[id], 10)) || parseInt(qtyMap[id], 10) < 1 || parseInt(qtyMap[id], 10) > stock
                                    }
                                >
                                    변경
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col items-end">
                            <button
                                onClick={() => removeItem(id)}
                                className="text-red-500 hover:underline mb-2"
                            >
                                삭제
                            </button>
                            <p className="font-semibold">{(price * qty).toLocaleString()}원</p>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="mt-6 flex justify-between items-center font-bold text-xl">
                <span>총 합계:</span>
                <span>{totalPrice.toLocaleString()}원</span>
            </div>

            <div className="mt-6 text-center">
                <button
                    onClick={handleOrder}
                    disabled={isOrdering}
                    className="bg-blue-600 text-white px-8 py-3 rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                    {isOrdering ? '주문 중...' : '주문하기'}
                </button>
            </div>

            <dialog
                ref={removeDialogRef}
                aria-labelledby="remove-dialog-title"
                onClose={() => setRemoveTargetIds([])}
                onCancel={(e) => { if (isRemoving) e.preventDefault(); }}
                className="p-8 rounded max-w-sm text-center backdrop:bg-black/50"
            >
                <h2 id="remove-dialog-title" className="text-xl font-bold mb-6">
                    고른 상품 {removeTargetIds.length}개를 장바구니에서 뺄까요?
                </h2>
                <div className="flex justify-center gap-4">
                    {/* disabled로 잠그면 포커스를 잃는다. 눌린 것은 처리하는 쪽에서 막는다. */}
                    <button
                        onClick={() => { if (!isRemoving) removeDialogRef.current.close(); }}
                        aria-disabled={isRemoving}
                        className="border px-6 py-2 rounded aria-disabled:text-gray-400 aria-disabled:cursor-not-allowed"
                    >
                        닫기
                    </button>
                    <button
                        onClick={handleRemoveSelected}
                        aria-disabled={isRemoving}
                        className="bg-red-600 text-white px-6 py-2 rounded hover:bg-red-700 aria-disabled:bg-gray-400 aria-disabled:cursor-not-allowed"
                    >
                        {isRemoving ? '빼는 중...' : '빼기'}
                    </button>
                </div>
            </dialog>

            {isOrderModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
                    <div className="bg-white p-8 rounded max-w-sm text-center">
                        <h2 className="text-2xl font-bold mb-4">주문 완료!</h2>
                        <p className="mb-6">감사합니다. 주문이 정상적으로 접수되었습니다.</p>
                        <Link to="/orders" className="text-blue-500 underline mr-4">
                            주문 내역 보기
                        </Link>
                        <button
                            onClick={handleCloseModal}
                            className="bg-blue-600 text-white px-6 py-2 rounded hover-bg-blue-700"
                        >
                            닫기
                        </button>
                    </div>
                </div>
            )}
            {orderError && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
                    <div className="bg-white p-8 rounded max-w-sm text-center">
                        <h2 className="text-2xl font-bold mb-4">주문 실패!</h2>
                        <p className="mb-6">{orderError}</p>
                        <button
                            onClick={handleCloseModal}
                            className="bg-red-600 text-white px-6 py-2 rounded hover-bg-blue-700"
                        >
                            닫기
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}