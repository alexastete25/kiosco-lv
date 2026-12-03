import { formatPrice } from '../lib/format'
import { COLOR_CLASES } from './productoModel'
import type { ProductoData } from './productoModel'

const badgeStyles: Record<string, string> = {
  OFERTA: 'bg-rose-500 text-white',
  DESTACADO: 'bg-violet-500 text-white',
}

const PLACEHOLDER = '/images/placeholder2.svg'

interface ProductoPreviewProps {
  producto: ProductoData
}

/**
 * Réplica visual de la tarjeta del catálogo (ProductCard), sin carrito ni contexto.
 * Es independiente: cambios acá no afectan al catálogo.
 */
export function ProductoPreview({ producto }: ProductoPreviewProps) {
  const colores = COLOR_CLASES[producto.color] ?? COLOR_CLASES.otro

  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
        producto.activo ? '' : 'opacity-50 grayscale'
      }`}
    >
      <div className={`relative overflow-hidden rounded-2xl ${colores.fondo}`}>
        <img
          key={producto.imagen}
          src={producto.imagen || PLACEHOLDER}
          alt={producto.nombre}
          className="aspect-square w-full object-cover"
          onError={(event) => {
            if (!event.currentTarget.src.endsWith(PLACEHOLDER)) event.currentTarget.src = PLACEHOLDER
          }}
        />
        {producto.etiqueta && (
          <span
            className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wide ${
              badgeStyles[producto.etiqueta] ?? 'bg-slate-900 text-white'
            }`}
          >
            {producto.etiqueta}
          </span>
        )}
        <span
          title={`Color: ${producto.color}`}
          className={`absolute right-2 top-2 h-4 w-4 rounded-full border-2 border-white ${colores.punto}`}
        />
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
          {producto.nombre || <span className="italic text-slate-400">Sin nombre</span>}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
          {producto.descripcion || <span className="italic">Sin descripción</span>}
        </p>
        <p className="mt-2 text-lg font-black text-blue-600 dark:text-blue-400">{formatPrice(producto.precio)}</p>
      </div>
    </article>
  )
}
