import { Link } from 'react-router-dom';

export default function ProductCard({ product, wishButton, isSoldOutShown = false }) {
    return (
        <div className="relative">
            <Link to={`/products/${product.id}`} className="block">
                <div className="border rounded-lg p-4 rounded shadow-sm hover:shadow-md transition max-w-full">
                    <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-48 object-cover mb-3 rounded max-w-full object-fit:cover"
                    />
                    <h2 className="text-lg font-semibold mb-1">{product.name}</h2>
                    <p className="text-gray-700 font-medium">{product.price.toLocaleString()}원</p>
                    {isSoldOutShown && product.stock <= 0 && <p className="text-sm text-red-500">품절</p>}
                </div>
            </Link>
            {/* 링크 안에 버튼을 두면 찜할 때 상세로 넘어가므로 밖에서 겹쳐 놓는다. */}
            <div className="absolute top-6 right-6">{wishButton}</div>
        </div>
    );
}
