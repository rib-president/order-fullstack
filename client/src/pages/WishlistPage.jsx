import { useRef } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import WishButton from '../components/WishButton';
import WishlistError from '../components/WishlistError';
import { useAddToCart } from '../hooks/useAddToCart';
import { useToggleWish, useWishlist } from '../hooks/useWishlist';

export default function WishlistPage() {
    const { data: products, error, isPending } = useWishlist();
    // 해제하면 다음 카드가 같은 자리로 오므로, 두 번 눌러도 옆 상품이 해제되지 않게 모든 버튼을 함께 잠근다.
    const { toggleWish, isLocked, failure } = useToggleWish();
    const { addToCart, isLocked: isAddLocked, lastAdd } = useAddToCart();
    const headingRef = useRef(null);

    const handleToggle = (product, wished) => {
        toggleWish(product, wished, {
            // 누른 버튼이 카드와 함께 사라지므로 포커스를 옮겨 둔다.
            onSuccess: () => headingRef.current?.focus({ preventScroll: true }),
        });
    };

    return (
        <div className="p-4">
            <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold mb-6">찜 목록</h1>

            {isPending && <p className="text-gray-500">로딩 중...</p>}

            <WishlistError />

            {failure && (
                <p role="alert" className="mb-4 text-red-500">{failure.product.name}: {failure.message}</p>
            )}

            {products?.length === 0 && !error && (
                <div className="text-center text-gray-500">
                    <p className="mb-4">찜한 상품이 없습니다.</p>
                    <Link to="/products" className="text-blue-500 underline">상품 보러 가기</Link>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-8">
                {products?.map(product => {
                    const isSoldOut = product.stock <= 0;
                    const isLastAdded = lastAdd.productId === product.id;
                    const isAdding = isLastAdded && lastAdd.isPending;

                    return (
                        <div key={product.id}>
                            <ProductCard
                                product={product}
                                isSoldOutShown
                                wishButton={
                                    <WishButton product={product} isWished isLocked={isLocked} onToggle={handleToggle} />
                                }
                            />
                            <button
                                type="button"
                                onClick={() => { if (!isSoldOut) addToCart(product); }}
                                // disabled로 잠그면 키보드 포커스를 잃는다. 눌린 것은 addToCart가 막는다.
                                aria-disabled={isSoldOut || isAddLocked}
                                aria-label={`${product.name} ${isSoldOut ? '품절' : '장바구니 담기'}`}
                                className="mt-2 w-full bg-blue-600 text-white px-4 py-2 rounded aria-disabled:bg-gray-400 aria-disabled:cursor-not-allowed"
                            >
                                {isSoldOut ? '품절' : isAdding ? '담는 중...' : '장바구니 담기'}
                            </button>
                            <div role="status">
                                {isLastAdded && isAddLocked && lastAdd.isSuccess && (
                                    <p className="mt-2 text-sm text-green-600">장바구니에 담았습니다.</p>
                                )}
                            </div>
                            {isLastAdded && lastAdd.errorMessage && (
                                <p role="alert" className="mt-2 text-sm text-red-500">{lastAdd.errorMessage}</p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
