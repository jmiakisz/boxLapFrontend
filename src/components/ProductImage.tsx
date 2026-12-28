import { imageUrl } from '../api/shop'

export default function ProductImage({ id, alt, className = '' }: { id?: string; alt: string; className?: string }) {
  return id ? (
    <img src={imageUrl(id)} alt={alt} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`bg-gray-800 flex items-center justify-center ${className}`}>
      <img src="/favicon.svg" alt="" className="w-1/4 max-w-20 opacity-40" />
    </div>
  )
}
