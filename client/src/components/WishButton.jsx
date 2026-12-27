export default function WishButton({ product, isWished, isLocked, onToggle }) {
    return (
        <button
            type="button"
            onClick={() => { if (!isLocked) onToggle(product, !isWished); }}
            // disabled로 잠그면 키보드 포커스를 잃는다.
            aria-disabled={isLocked}
            aria-pressed={isWished}
            aria-label={`${product.name} 찜`}
            className="w-10 h-10 p-0 flex items-center justify-center rounded-full border border-gray-300 bg-white text-2xl leading-none text-red-500 shadow-sm hover:bg-red-50 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
        >
            <span aria-hidden="true">{isWished ? '♥' : '♡'}</span>
        </button>
    );
}
