import { useWishlist } from '../hooks/useWishlist';

export default function WishlistError() {
    const { error, isFetching, refetch } = useWishlist();
    if (!error) return null;

    return (
        <div role="alert" className="my-4">
            <p className="text-red-500 mb-2">{error.message}</p>
            <button
                onClick={() => refetch()}
                disabled={isFetching}
                className="bg-gray-800 text-white px-4 py-2 rounded disabled:bg-gray-400"
            >
                다시 시도
            </button>
        </div>
    );
}
