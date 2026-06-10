import React, { useState, useMemo } from 'react';
import { Product, Category } from '../types';
import { Search, SlidersHorizontal, Eye, ShoppingCart, Percent, AlertTriangle, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProductCatalogProps {
  products: Product[];
  categories: Category[];
  onAddToCart: (product: Product, e?: React.MouseEvent) => void;
  cartItemsCount: (productId: string) => number;
}

const SkeletonCard = () => (
  <div className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs relative">
    <div className="relative aspect-square overflow-hidden bg-slate-100">
      <div className="absolute inset-0 animate-shimmer" />
    </div>
    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
      <div className="space-y-2">
        <div className="h-5 bg-slate-100 rounded-lg w-3/4 overflow-hidden relative">
          <div className="absolute inset-0 animate-shimmer" />
        </div>
        <div className="h-3.5 bg-slate-50/80 rounded-md w-full overflow-hidden relative">
          <div className="absolute inset-0 animate-shimmer" />
        </div>
        <div className="h-3.5 bg-slate-50/80 rounded-md w-4/6 overflow-hidden relative">
          <div className="absolute inset-0 animate-shimmer" />
        </div>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="flex flex-col gap-1 w-1/3">
          <div className="h-2.5 bg-slate-50 rounded-sm w-1/2 overflow-hidden relative">
            <div className="absolute inset-0 animate-shimmer" />
          </div>
          <div className="h-5 bg-slate-100 rounded-md w-full overflow-hidden relative">
            <div className="absolute inset-0 animate-shimmer" />
          </div>
        </div>
        <div className="h-10 w-10 bg-slate-100 rounded-xl overflow-hidden relative font-sans flex items-center justify-center">
          <div className="absolute inset-0 animate-shimmer" />
        </div>
      </div>
    </div>
  </div>
);

export default function ProductCatalog({
  products,
  categories,
  onAddToCart,
  cartItemsCount
}: ProductCatalogProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'stock-desc'>('default');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [justAddedProduct, setJustAddedProduct] = useState<string | null>(null);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);

  // Trigger metallic loading skeleton dynamically on filter changes to give an ultra-premium backend response feel
  React.useEffect(() => {
    setIsLoadingSkeleton(true);
    const timer = setTimeout(() => {
      setIsLoadingSkeleton(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [selectedCategory, sortBy, search, maxPrice]);

  const maxAvailablePrice = useMemo(() => {
    if (products.length === 0) return 500;
    return Math.ceil(Math.max(...products.map(p => p.price)));
  }, [products]);

  // Set initial maxPrice dynamically
  React.useEffect(() => {
    setMaxPrice(maxAvailablePrice);
  }, [maxAvailablePrice]);

  const compatibleAccessories = useMemo(() => {
    if (!selectedProduct) return [];
    return products.filter(p => p.isAccessory && p.compatibleWith?.includes(selectedProduct.id));
  }, [selectedProduct, products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase()) ||
          product.description.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
        const matchesPrice = product.price <= maxPrice;
        // Hide accessories from the general catalog unless explicitly searching
        if (product.isAccessory && !search) return false;
        return matchesSearch && matchesCategory && matchesPrice;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'stock-desc') return b.stock - a.stock;
        return 0; // default order
      });
  }, [products, search, selectedCategory, maxPrice, sortBy]);

  const handleAddToCartClick = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    onAddToCart(product, e);
    setJustAddedProduct(product.id);
    setTimeout(() => {
      setJustAddedProduct(null);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Header and Search controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-display" id="catalog-title">
            Catálogo de Productos
          </h2>
          <p className="text-sm text-slate-500 font-sans mt-0.5">
            Explora nuestra colección. Tu compra actualiza el inventario en tiempo real.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              id="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white text-slate-800"
            />
          </div>
          <button
            type="button"
            id="filters-toggle-btn"
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-xl border flex items-center gap-2 hover:bg-slate-50 text-sm ${showFilters ? 'bg-indigo-50 text-indigo-750 border-indigo-200' : 'bg-white text-slate-600 border-slate-200'}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtros</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-slate-50 border border-slate-200 rounded-2xl p-5"
            id="filters-drawer"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Category selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Categoría
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${selectedCategory === 'all' ? 'bg-indigo-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                  >
                    Todo
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${selectedCategory === cat.slug ? 'bg-indigo-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price filter */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Precio Máximo
                  </label>
                  <span className="text-xs font-bold text-indigo-600 font-mono">
                    ${maxPrice.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max={maxAvailablePrice}
                  step="5"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
                  <span>$5.00</span>
                  <span>${maxAvailablePrice.toFixed(2)}</span>
                </div>
              </div>

              {/* Order by */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Ordenar Por
                </label>
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
                >
                  <option value="default">Recomendados</option>
                  <option value="price-asc">Precio: de Menor a Mayor</option>
                  <option value="price-desc">Precio: de Mayor a Menor</option>
                  <option value="stock-desc">Mayor Stock Disponible</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid of Products */}
      {isLoadingSkeleton ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" id="product-skeleton-grid">
          {Array.from({ length: Math.min(8, Math.max(4, products.length)) }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-gray-200 rounded-3xl" id="no-products-view">
          <p className="text-gray-400 text-lg">No encontramos productos con esos filtros.</p>
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setMaxPrice(maxAvailablePrice);
              setSortBy('default');
            }}
            className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" id="product-grid">
          {filteredProducts.map((product) => {
            const addedInCart = cartItemsCount(product.id);
            const isLowStock = product.stock > 0 && product.stock <= 5;
            const isOutOfStock = product.stock === 0;

            return (
              <motion.div
                key={product.id}
                layout
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedProduct(product)}
                className="group flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md cursor-pointer transition-shadow"
                id={`product-card-${product.id}`}
              >
                {/* Product image & badges */}
                <div className="relative aspect-square overflow-hidden bg-slate-50 border-b border-slate-100">
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Stock Badges */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                    {isOutOfStock ? (
                      <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded-md bg-red-100 text-red-750 border border-red-200 font-sans">
                        Agotado
                      </span>
                    ) : isLowStock ? (
                      <span className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase rounded-md bg-amber-100 text-amber-700 border border-amber-200 flex items-center gap-1 font-sans">
                        <AlertTriangle className="h-3 w-3" />
                         Últimas {product.stock}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 font-sans">
                        En Stock ({product.stock})
                      </span>
                    )}
                  </div>

                  {/* Category label */}
                  <span className="absolute bottom-3 left-3 px-2.5 py-0.5 text-[10px] font-medium tracking-wide bg-slate-900/75 backdrop-blur-xs text-white rounded-md uppercase">
                    {categories.find(c => c.slug === product.category)?.name || product.category}
                  </span>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-slate-800 text-base tracking-tight line-clamp-1 group-hover:text-indigo-600 transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-slate-500 text-xs font-sans line-clamp-2 min-h-[2rem]">
                      {product.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Precio</span>
                      <span className="text-lg font-bold text-slate-800 font-mono">
                        ${product.price.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="button"
                      id={`add-to-cart-btn-${product.id}`}
                      disabled={isOutOfStock}
                      onClick={(e) => handleAddToCartClick(e, product)}
                      className={`p-2.5 rounded-xl transition-all flex items-center justify-center ${
                        isOutOfStock 
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                        : justAddedProduct === product.id
                          ? 'bg-emerald-500 text-white'
                          : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-650 hover:text-white border border-indigo-100 cursor-pointer'
                      }`}
                      title={isOutOfStock ? "Producto agotado" : "Añadir al carrito"}
                    >
                      {justAddedProduct === product.id ? (
                        <Check className="h-5 w-5 animate-pulse" />
                      ) : (
                        <div className="relative">
                          <ShoppingCart className="h-5 w-5" />
                          {addedInCart > 0 && (
                            <span className="absolute -top-2 -right-2.5 bg-indigo-600 text-white text-[9px] font-extrabold rounded-full h-4 w-4 flex items-center justify-center ring-2 ring-white">
                              {addedInCart}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-md" id="detail-modal-bg">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white/95 backdrop-blur-xl rounded-3xl overflow-hidden max-w-2xl w-full border border-white/20 shadow-2xl relative"
              id="detail-modal-content"
            >
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 z-20 h-9 w-9 flex items-center justify-center rounded-full bg-white/80 hover:bg-white text-gray-700 shadow-md border border-gray-100 transition-colors"
              >
                ✕
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="aspect-square bg-gray-50 md:h-[400px]">
                  <img
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-6 md:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div>
                      <span className="px-2.5 py-0.5 text-[10px] font-semibold tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md uppercase">
                        {categories.find(c => c.slug === selectedProduct.category)?.name || selectedProduct.category}
                      </span>
                      <h2 className="text-2xl font-bold tracking-tight text-gray-900 font-display mt-2">
                        {selectedProduct.name}
                      </h2>
                    </div>

                    <p className="text-sm text-gray-500 font-sans leading-relaxed">
                      {selectedProduct.description}
                    </p>

                    <div className="flex flex-col gap-1.5 p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-400 font-medium">Precio Unitario:</span>
                        <span className="font-bold text-gray-900 font-mono text-base">${selectedProduct.price.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-400 font-medium">Estado Inventario:</span>
                        {selectedProduct.stock === 0 ? (
                          <span className="text-rose-600 font-bold">Agotado</span>
                        ) : selectedProduct.stock <= 5 ? (
                          <span className="text-amber-600 font-bold flex items-center gap-1 font-sans">
                            <AlertTriangle className="h-3.5 w-3.5" /> Últimas unidades ({selectedProduct.stock})
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold font-mono">{selectedProduct.stock} unidades en almacén</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setSelectedProduct(null)}
                      className="flex-1 py-3 border border-gray-200 text-gray-700 font-semibold rounded-xl text-xs hover:bg-gray-50 transition-colors"
                    >
                      Volver
                    </button>
                    <button
                      onClick={(e) => {
                        handleAddToCartClick(e, selectedProduct);
                        // Briefly sync the state for the detailed modal too
                        setSelectedProduct(prev => prev ? { ...prev, stock: Math.max(0, prev.stock - 1) } : null);
                      }}
                      disabled={selectedProduct.stock === 0}
                      className="flex-2 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-indigo-500/20 text-white font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      {selectedProduct.stock === 0 ? 'Agotado' : 'Añadir al Carrito'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Accessories block */}
              {compatibleAccessories.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50/70 p-5 space-y-3">
                  <h3 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-display">
                    <span>⚡ Completa tu ecosistema</span>
                    <span className="text-[9px] text-indigo-500 font-bold lowercase tracking-normal">(accesorios diseñados para esta unidad)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {compatibleAccessories.map(acc => (
                      <div key={acc.id} className="bg-white border border-slate-150 p-3 rounded-2xl flex items-center justify-between gap-3 shadow-3xs hover:border-indigo-200 transition-all">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={acc.image}
                            alt={acc.name}
                            className="h-9 w-9 object-cover rounded-xl border border-slate-100 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <h4 className="text-[11px] font-bold text-slate-800 truncate" title={acc.name}>{acc.name}</h4>
                            <p className="text-[10px] font-mono text-indigo-600 font-bold">${acc.price.toFixed(2)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart(acc, e);
                            // Also briefly show added state
                            setJustAddedProduct(acc.id);
                            setTimeout(() => setJustAddedProduct(null), 1000);
                          }}
                          disabled={acc.stock === 0}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-extrabold rounded-lg transition-all shrink-0 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {justAddedProduct === acc.id ? '¡Añadido! ✓' : `+ Añadir`}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
