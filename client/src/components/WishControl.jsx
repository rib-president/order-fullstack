import { useToggleWish, useWishlist } from '../hooks/useWishlist';
import WishButton from './WishButton';

export default function WishControl({ product }) {
    const { data: wishedItems } = useWishlist();
    const { toggleWish, isLocked, failure } = useToggleWish();
    const isWished = wishedItems?.some(item => item.id === product.id) ?? false;

    return (
        <div className="flex flex-col items-end gap-1">
            <WishButton
                product={product}
                isWished={isWished}
                // 찜 여부를 모르면 누른 결과도 알 수 없으므로 불러올 때까지 잠근다.
                isLocked={isLocked || !wishedItems}
                onToggle={toggleWish}
            />
            {failure && (
                <p role="alert" className="px-2 py-1 rounded bg-white text-sm text-red-500 shadow-sm">{failure.message}</p>
            )}
        </div>
    );
}
