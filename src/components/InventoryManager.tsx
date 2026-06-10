import React, { useState, useMemo, useEffect } from 'react';
import { Product, Category, Transaction } from '../types';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  AlertTriangle, 
  AreaChart, 
  ShoppingBag, 
  BarChart3, 
  Database, 
  Save, 
  RotateCcw, 
  Sparkles, 
  X, 
  TrendingUp,
  Lock,
  History,
  ScrollText,
  Clock,
  ArrowRight,
  Link,
  Copy,
  Check,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface SystemLog {
  id: string;
  timestamp: string;
  role: 'cliente' | 'vendedor' | 'administrador';
  user: string;
  action: string;
  details: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

interface InventoryManagerProps {
  products: Product[];
  categories: Category[];
  transactions: Transaction[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onResetDatabase: () => void;
  currentRole?: 'cliente' | 'vendedor' | 'administrador';
  onUpdateFulfillmentStatus?: (orderId: string, nextStatus: 'Pendiente' | 'Empacado' | 'Enviado' | 'Entregado') => void;
  onBulkAction?: (actionType: 'addStock' | 'applyDiscount' | 'applyInflation') => void;
  logs?: SystemLog[];
  isSupabaseConfigured?: boolean;
  supabaseUrlUsed?: string;
  supabaseKeyUsed?: string;
  supabaseTableStatus?: 'checking' | 'ready' | 'missing_tables' | 'error' | 'none';
  supabaseErrorMessage?: string;
  onSaveSupabaseCredentials?: (url: string, key: string) => void;
  onClearSupabaseCredentials?: () => void;
  onSeedInitialProductsToSupabase?: () => Promise<void>;
  onSeedInitialTransactionsToSupabase?: () => Promise<void>;
  onForceFetchSupabase?: () => Promise<void>;
}

export default function InventoryManager({
  products,
  categories,
  transactions,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetDatabase,
  currentRole = 'administrador',
  onUpdateFulfillmentStatus,
  onBulkAction,
  logs = [],
  isSupabaseConfigured = false,
  supabaseUrlUsed = '',
  supabaseKeyUsed = '',
  supabaseTableStatus = 'none',
  supabaseErrorMessage = '',
  onSaveSupabaseCredentials,
  onClearSupabaseCredentials,
  onSeedInitialProductsToSupabase,
  onSeedInitialTransactionsToSupabase,
  onForceFetchSupabase
}: InventoryManagerProps) {
  const [activeTab, setActiveTab] = useState<'inventory' | 'stats' | 'orders' | 'logs' | 'supabase'>('inventory');

  // Supabase configuration states
  const [dbUrl, setDbUrl] = useState(supabaseUrlUsed);
  const [dbKey, setDbKey] = useState(supabaseKeyUsed);
  const [showKey, setShowKey] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');
  const [isSeedingState, setIsSeedingState] = useState(false);
  const [isFetchingState, setIsFetchingState] = useState(false);

  useEffect(() => {
    setDbUrl(supabaseUrlUsed);
  }, [supabaseUrlUsed]);

  useEffect(() => {
    setDbKey(supabaseKeyUsed);
  }, [supabaseKeyUsed]);



  // Form states for creating/editing product
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  
  // Create / Edit temporary fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('tecnologia');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [image, setImage] = useState('');

  // Diagnostics & Scientific visualizer hover indexes
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [hoveredHeatCell, setHoveredHeatCell] = useState<{ row: string; col: string; val: number; desc: string } | null>(null);

  // Advanced Log Intelligence Filtering states
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [logTypeFilter, setLogTypeFilter] = useState<'todos' | 'info' | 'success' | 'warn' | 'error'>('todos');
  const [logRoleFilter, setLogRoleFilter] = useState<'todos' | 'cliente' | 'vendedor' | 'administrador'>('todos');

  // Unsplash Preset Helpers to generate high quality product images quickly based on selected category!
  const getUnsplashDemoImage = (catSlug: string) => {
    const urls: Record<string, string> = {
      tecnologia: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&q=80&w=600', // Smartwatch
      hogar: 'https://images.unsplash.com/photo-1507646227500-4d389b0012be?auto=format&fit=crop&q=80&w=600', // Smart speaker
      estilo: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600', // Sunglasses/lifestyle
      productividad: 'https://images.unsplash.com/photo-1547082299-de196ea013d6?auto=format&fit=crop&q=80&w=600', // Computer setup
    };
    return urls[catSlug] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600';
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setCurrentProduct(null);
    setName('');
    setDescription('');
    setCategory(categories[0]?.slug || 'tecnologia');
    setPrice(29.99);
    setStock(10);
    // Autofill preset matching initial category
    setImage(getUnsplashDemoImage(categories[0]?.slug || 'tecnologia'));
    setShowModal(true);
  };

  useEffect(() => {
    // Sync default image when user changes category while creating brand new item
    if (!isEditing && !currentProduct) {
      setImage(getUnsplashDemoImage(category));
    }
  }, [category, isEditing, currentProduct]);

  const handleOpenEdit = (product: Product) => {
    setIsEditing(true);
    setCurrentProduct(product);
    setName(product.name);
    setDescription(product.description);
    setCategory(product.category);
    setPrice(product.price);
    setStock(product.stock);
    setImage(product.image);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0 || stock < 0) return;

    if (isEditing && currentProduct) {
      const updated: Product = {
        ...currentProduct,
        name,
        description,
        category,
        price,
        stock,
        image: image || getUnsplashDemoImage(category)
      };
      onUpdateProduct(updated);
    } else {
      const created: Product = {
        id: `prod-${Date.now()}`,
        name,
        description,
        category,
        price,
        stock,
        initialStock: stock,
        image: image || getUnsplashDemoImage(category)
      };
      onAddProduct(created);
    }
    // reset/close
    setCurrentProduct(null);
    setShowModal(false);
  };

  // KPI metadata calculations
  const statsSummary = useMemo(() => {
    const totalTransactions = transactions.length;
    const revenue = transactions.reduce((sum, tx) => sum + tx.total, 0);
    const unitsSold = transactions.reduce((sum, tx) => {
      const txUnits = tx.items.reduce((s, item) => s + item.quantity, 0);
      return sum + txUnits;
    }, 0);
    const outOfStockItems = products.filter(p => p.stock === 0).length;
    const lowStockItems = products.filter(p => p.stock > 0 && p.stock <= 5).length;
    const averagValue = totalTransactions > 0 ? revenue / totalTransactions : 0;

    // Calculate product rank lists based on items sold
    const salesBreakdown: Record<string, { qty: number, rev: number }> = {};
    // Seed with current product names
    products.forEach(p => {
      salesBreakdown[p.name] = { qty: 0, rev: 0 };
    });

    transactions.forEach(tx => {
      tx.items.forEach(item => {
        if (!salesBreakdown[item.name]) {
          salesBreakdown[item.name] = { qty: 0, rev: 0 };
        }
        salesBreakdown[item.name].qty += item.quantity;
        salesBreakdown[item.name].rev += item.price * item.quantity;
      });
    });

    const productsRank = Object.entries(salesBreakdown)
      .map(([name, data]) => ({ name, qty: data.qty, revenue: data.rev }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      revenue,
      unitsSold,
      outOfStockItems,
      lowStockItems,
      averagValue,
      productsRank
    };
  }, [products, transactions]);

  // 1. Advanced Log Intelligence Filtering
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      // Free-text search matching details, action, user or id
      if (logSearchQuery.trim() !== '') {
        const query = logSearchQuery.toLowerCase();
        const matchesDetails = log.details?.toLowerCase().includes(query);
        const matchesAction = log.action?.toLowerCase().includes(query);
        const matchesUser = log.user?.toLowerCase().includes(query);
        const matchesId = log.id?.toLowerCase().includes(query);
        if (!matchesDetails && !matchesAction && !matchesUser && !matchesId) {
          return false;
        }
      }
      // Severity Type filter
      if (logTypeFilter !== 'todos') {
        if (log.type !== logTypeFilter) return false;
      }
      // Role filter
      if (logRoleFilter !== 'todos') {
        if (log.role !== logRoleFilter) return false;
      }
      return true;
    });
  }, [logs, logSearchQuery, logTypeFilter, logRoleFilter]);

  // Quick stats computed from the overall logs
  const logsMeta = useMemo(() => {
    const total = logs.length;
    const errors = logs.filter(l => l.type === 'error').length;
    const warnings = logs.filter(l => l.type === 'warn').length;
    const successes = logs.filter(l => l.type === 'success').length;
    return { total, errors, warnings, successes };
  }, [logs]);

  // 2. High-Density Spline Chart Points calculation
  const splineData = useMemo(() => {
    const baseDays = [
      { label: 'Enero', sales: 240, stock: 180 },
      { label: 'Febrero', sales: 380, stock: 162 },
      { label: 'Marzo', sales: 512, stock: 110 },
      { label: 'Abril', sales: 440, stock: 145 },
      { label: 'Mayo', sales: 720, stock: 88 },
      { label: 'Junio', sales: 650, stock: 92 },
      { label: 'Julio', sales: 840, stock: 75 }
    ];

    // Read actual transactions to dynamically mutate & present real-time curves
    if (transactions.length > 0) {
      const totalRev = transactions.reduce((sum, t) => sum + t.total, 0);
      // Let's adjust the curve's amplitude proportionally
      const multiplier = Math.max(0.5, Math.min(4.0, totalRev / 1200));
      baseDays.forEach((d) => {
        d.sales = Math.round(d.sales * multiplier);
        d.stock = Math.max(15, Math.round(d.stock * (1.25 / multiplier)));
      });
    }

    return baseDays;
  }, [transactions]);

  return (
    <div className="space-y-6" id="inventory-manager-root">
      {/* Upper Panel header & quick-tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-white border border-slate-200 rounded-3xl shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 font-display flex items-center gap-2">
              <Database className="h-5 w-5 text-indigo-600" />
              {currentRole === 'administrador' ? 'Consola de Súper Administrador' : 'Consola de Vendedor Comercial'}
            </h2>
            <span className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase rounded-full border ${
              currentRole === 'administrador' 
                ? 'bg-violet-50 text-violet-700 border-violet-200' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              Rol: {currentRole === 'administrador' ? 'Súper Admin' : 'Vendedor'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-sans mt-1">
            {currentRole === 'administrador' 
              ? 'Control total del catálogo, acceso a bitácora de auditoría y operaciones masivas de inventario.' 
              : 'Gestión exclusiva de niveles de stock, precios y control de estados de envío / preparación de pedidos.'}
          </p>
        </div>

        {/* Administration Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {currentRole === 'administrador' ? (
            <button
              onClick={onResetDatabase}
              className="px-3.5 py-2 border border-slate-200 text-slate-550 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              title="Vuelve a los productos iniciales y vacía pedidos"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar Almacén
            </button>
          ) : (
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-1.5 text-slate-400 text-xs font-semibold cursor-not-allowed select-none" title="Acceso denegado: Se requiere Súper Administrador">
              <Lock className="h-3.5 w-3.5 text-slate-300" />
              <span>Reinicio Protegido</span>
            </div>
          )}
          
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Agregar Producto
          </button>
        </div>
      </div>

      {/* Primary Section Selector (Sub-tabs) */}
      <div className="flex border-b border-slate-200 gap-1 sm:gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 tracking-wide uppercase cursor-pointer shrink-0 ${activeTab === 'inventory' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          Existencias ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 tracking-wide uppercase cursor-pointer shrink-0 ${activeTab === 'stats' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          Métricas y Negocio
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 tracking-wide uppercase cursor-pointer shrink-0 ${activeTab === 'orders' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          Historial Pedidos ({transactions.length})
        </button>
        {currentRole === 'administrador' && (
          <button
            onClick={() => setActiveTab('logs')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 tracking-wide uppercase cursor-pointer shrink-0 flex items-center gap-1 ${activeTab === 'logs' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-650'}`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>Bitácora ({logs.length})</span>
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        
        {/* TAB 1: PRODUCT LISTING & CRUD INVENTORY */}
        {activeTab === 'inventory' && (
          <motion.div
            key="tab-inventory"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Quick warning boxes if items are low stock */}
            {(statsSummary.lowStockItems > 0 || statsSummary.outOfStockItems > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {statsSummary.outOfStockItems > 0 && (
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-2.5 text-xs text-rose-800">
                    <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5 animate-bounce" />
                    <div>
                      <p className="font-bold">Productos Agotados ({statsSummary.outOfStockItems})</p>
                      <p>Hay artículos sin disponibilidad en tienda. Los clientes no podrán comprarlos.</p>
                    </div>
                  </div>
                )}
                {statsSummary.lowStockItems > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Stock Crítico o Bajo ({statsSummary.lowStockItems})</p>
                      <p>Hay artículos con 5 o menos unidades disponibles. Considere reabastecer existencias pronto.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* BULK ACTIONS FOR ADMINS */}
            {currentRole === 'administrador' && onBulkAction && (
              <div className="bg-gradient-to-r from-violet-50/70 to-indigo-50/70 border border-indigo-100/80 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans shadow-xs">
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500 shrink-0 mt-px" />
                    Consola de Operaciones en Lote / Acciones Masivas
                  </h3>
                  <p className="text-[11px] text-indigo-700/90 leading-tight">
                    Haz ajustes simultáneos sobre todo tu catálogo activo: ideal para cierres, liquidaciones por temporada o variaciones del mercado.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('¿Deseas añadir +10 unidades de stock a TODOS los productos del catálogo de forma masiva?')) {
                        onBulkAction('addStock');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-700 hover:text-indigo-850 text-[11px] font-bold rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                  >
                    Reabastecer Todo (+10 Stock)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('¿Deseas aplicar una reducción del -15% en el precio de venta de TODOS los productos por descuento estacional?')) {
                        onBulkAction('applyDiscount');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-700 hover:text-indigo-850 text-[11px] font-bold rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                  >
                    Descuento Global (-15% Precio)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('¿Deseas ajustar el precio de TODOS los productos agregando un +5% de valor por inflación estacional?')) {
                        onBulkAction('applyInflation');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-700 hover:text-indigo-850 text-[11px] font-bold rounded-xl shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                  >
                    Ajuste Inflación (+5% Precio)
                  </button>
                </div>
              </div>
            )}

            {/* Inventory table/list */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 font-semibold text-xs uppercase tracking-wider">
                      <th className="py-4 px-5">Detalle Producto</th>
                      <th className="py-4 px-4 hidden md:table-cell">Categoría</th>
                      <th className="py-4 px-4 text-right">Precio</th>
                      <th className="py-4 px-5">Nivel de Stock</th>
                      <th className="py-4 px-5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-sm">
                    {products.map((product) => {
                      const isOutOfStock = product.stock === 0;
                      const isLowStock = product.stock > 0 && product.stock <= 5;
                      
                      // Percentage Calculation
                      const stockPercentage = Math.min(100, Math.ceil((product.stock / (product.initialStock || 20)) * 100));

                      return (
                        <tr key={product.id} className="hover:bg-slate-50/40 transition-colors" id={`row-${product.id}`}>
                          {/* Image & Title details */}
                          <td className="py-3 px-5 flex items-center gap-3.5">
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 object-cover rounded-xl bg-slate-50 shrink-0 border border-slate-100"
                            />
                            <div>
                              <p className="font-semibold text-slate-800 group-hover:text-indigo-600">{product.name}</p>
                              <p className="text-[10px] font-mono text-slate-400 select-all uppercase">ID: {product.id}</p>
                            </div>
                          </td>

                          {/* Category badge */}
                          <td className="py-3 px-4 hidden md:table-cell">
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-605 rounded-md uppercase">
                              {categories.find(c => c.slug === product.category)?.name || product.category}
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-3 px-4 text-right font-mono font-medium text-slate-800">
                            ${product.price.toFixed(2)}
                          </td>

                          {/* Stock progress indicators */}
                          <td className="py-3 px-5">
                            <div className="space-y-1 w-40 sm:w-48">
                              <div className="flex justify-between text-xs items-center">
                                {isOutOfStock ? (
                                  <span className="text-rose-600 font-bold text-[10px] uppercase">Sin stock</span>
                                ) : isLowStock ? (
                                  <span className="text-amber-600 font-semibold text-[10px] uppercase">Crítico ({product.stock})</span>
                                ) : (
                                  <span className="text-emerald-700 font-medium text-[10px] uppercase">Estable ({product.stock})</span>
                                )}
                                <span className="text-[10px] text-gray-400 font-mono">Stock: {product.stock}/{product.initialStock || 25}</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${isOutOfStock ? 'bg-rose-500' : isLowStock ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}
                                  style={{ width: `${isOutOfStock ? 0 : Math.max(8, stockPercentage)}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <div className="flex justify-end gap-1.5 font-sans">
                              <button
                                onClick={() => handleOpenEdit(product)}
                                className="p-1.5 px-3 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-slate-600 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                                title="Editar detalles de producto"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                                <span>Editar</span>
                              </button>
                              {currentRole === 'administrador' ? (
                                <button
                                  onClick={() => {
                                    if (confirm(`¿Seguro que deseas eliminar el producto "${product.name}"? Los clientes ya no lo verán en el catálogo.`)) {
                                      onDeleteProduct(product.id);
                                    }
                                  }}
                                  className="p-1.5 px-3 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 rounded-xl text-slate-400 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                                  title="Eliminar producto permanentemente"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Eliminar</span>
                                </button>
                              ) : (
                                <div 
                                  className="p-1.5 px-3 bg-slate-105 border border-slate-200 rounded-xl text-slate-400 text-xs font-bold flex items-center gap-1 cursor-not-allowed select-none"
                                  title="Acceso exclusivo para administradores"
                                >
                                  <Lock className="h-3 w-3 text-slate-400" />
                                  <span>Restringido</span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: DETAILED ANALYTICS AND METRIC CHARTS */}
        {activeTab === 'stats' && (
          <motion.div
            key="tab-stats"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* KPI bento grids */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-gray-150 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Ingresos Totales</p>
                  <p className="text-xl font-bold text-gray-900 font-mono mt-0.5">${statsSummary.revenue.toFixed(2)}</p>
                </div>
              </div>

              <div className="bg-white border border-gray-150 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Unidades Vendidas</p>
                  <p className="text-xl font-bold text-gray-900 font-mono mt-0.5">{statsSummary.unitsSold} pz</p>
                </div>
              </div>

              <div className="bg-white border border-gray-150 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                  <AlertTriangle className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Agotados</p>
                  <p className="text-xl font-bold text-gray-900 font-mono mt-0.5">{statsSummary.outOfStockItems}</p>
                </div>
              </div>

              <div className="bg-white border border-gray-150 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Valor Ticket Promedio</p>
                  <p className="text-xl font-bold text-gray-900 font-mono mt-0.5">${statsSummary.averagValue.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {/* Graphics and lists layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Premium Interactive Scientific Spline and Heatmap Pane */}
              <div className="bg-white border border-gray-150 p-6 rounded-2xl lg:col-span-8 space-y-6" id="scientific-diagnostics-dashboard">
                
                {/* Top row detailing options */}
                <div className="flex justify-between items-center flex-wrap gap-2 pb-2 border-b border-gray-100">
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm font-display flex items-center gap-1.5">
                      <AreaChart className="h-4 w-4 text-indigo-600" /> Rendimiento de Ventas e Inventario (Análisis Científico)
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">Sensores avanzados de rendimiento de ventas (Splines) y mapas de calor en tiempo real para bases de datos Supabase/Caché.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                      VIVO / CACHÉ
                    </span>
                  </div>
                </div>

                {/* Dual Pane Columns: Spline Chart & Heatmap */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                  
                  {/* Subpane A: Smooth Spline Chart */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-indigo-650 block" /> Historial de Movimiento Spline
                      </span>
                      <div className="flex gap-2 text-[9px] font-mono font-bold">
                        <span className="text-indigo-600">● Ventas</span>
                        <span className="text-emerald-500">● Stock</span>
                      </div>
                    </div>

                    <div className="relative h-48 w-full bg-slate-50/50 rounded-xl p-2 border border-slate-100 flex items-center justify-center overflow-visible">
                      {/* SVG Spline Drawer */}
                      <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible select-none" id="spline-svg-element">
                        <defs>
                          <linearGradient id="blueSplineGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="emeraldSplineGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                          </linearGradient>
                          <filter id="neonGlowBlue" x="-10%" y="-10%" width="120%" height="120%">
                            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#6366f1" floodOpacity="0.5" />
                          </filter>
                          <filter id="neonGlowEmerald" x="-10%" y="-10%" width="120%" height="120%">
                            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#10b981" floodOpacity="0.4" />
                          </filter>
                        </defs>

                        {/* Background gridlines */}
                        <line x1="30" y1="35" x2="475" y2="35" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="30" y1="100" x2="475" y2="100" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                        <line x1="30" y1="165" x2="475" y2="165" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />

                        {(() => {
                          // Define nodes
                          const salesXMin = 40;
                          const salesXMax = 460;
                          const rangeX = salesXMax - salesXMin;
                          const stepX = rangeX / 6;

                          const maxSalesVal = Math.max(...splineData.map(d => d.sales)) || 1;
                          const maxStockVal = Math.max(...splineData.map(d => d.stock)) || 1;

                          const salesCoords = splineData.map((d, index) => ({
                            x: salesXMin + index * stepX,
                            y: 165 - (d.sales / maxSalesVal) * 120
                          }));

                          const stockCoords = splineData.map((d, index) => ({
                            x: salesXMin + index * stepX,
                            y: 165 - (d.stock / maxStockVal) * 120
                          }));

                          const makeSpline = (pts: { x: number; y: number }[]) => {
                            if (pts.length < 2) return '';
                            let d = `M ${pts[0].x} ${pts[0].y}`;
                            for (let i = 0; i < pts.length - 1; i++) {
                              const p0 = pts[i];
                              const p1 = pts[i + 1];
                              const cx1 = p0.x + stepX * 0.45;
                              const cy1 = p0.y;
                              const cx2 = p1.x - stepX * 0.45;
                              const cy2 = p1.y;
                              d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p1.x} ${p1.y}`;
                            }
                            return d;
                          };

                          const sPath = makeSpline(salesCoords);
                          const stPath = makeSpline(stockCoords);

                          const sArea = salesCoords.length > 0 ? `${sPath} L ${salesCoords[salesCoords.length - 1].x} 165 L ${salesCoords[0].x} 165 Z` : '';
                          const stArea = stockCoords.length > 0 ? `${stPath} L ${stockCoords[stockCoords.length - 1].x} 165 L ${stockCoords[0].x} 165 Z` : '';

                          return (
                             <>
                               {/* Filled Area Gradients */}
                               <path d={sArea} fill="url(#blueSplineGrad)" className="transition-all duration-350" />
                               <path d={stArea} fill="url(#emeraldSplineGrad)" className="transition-all duration-350" />

                               {/* Stroke paths */}
                               <path d={sPath} fill="none" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" filter="url(#neonGlowBlue)" className="transition-all duration-350" />
                               <path d={stPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" filter="url(#neonGlowEmerald)" className="transition-all duration-350" />

                               {/* Grid X Axis indicator text */}
                               {splineData.map((d, idx) => (
                                 <text key={idx} x={salesXMin + idx * stepX} y="185" fill="#94a3b8" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
                                   {d.label.slice(0, 3)}
                                 </text>
                               ))}

                               {/* Interactive Nodes Hover spots */}
                               {salesCoords.map((pt, idx) => (
                                 <g key={idx} className="cursor-pointer"
                                    onMouseEnter={() => setHoveredPointIdx(idx)}
                                    onMouseLeave={() => setHoveredPointIdx(null)}
                                 >
                                   {/* Sales Node Circle */}
                                   <circle cx={pt.x} cy={pt.y} r="5" fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
                                   
                                   {/* Stock Node Circle */}
                                   <circle cx={stockCoords[idx].x} cy={stockCoords[idx].y} r="4" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                                 </g>
                               ))}
                             </>
                          );
                        })()}
                      </svg>

                      {/* Hover Floating Details Overlay */}
                      <AnimatePresence>
                        {hoveredPointIdx !== null && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 5 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="absolute bottom-4 left-4 right-4 bg-slate-900/95 text-white backdrop-blur-md rounded-xl p-3 border border-white/10 text-xs shadow-xl flex justify-between items-center"
                          >
                            <div>
                              <p className="font-extrabold text-[10px] text-indigo-400 uppercase tracking-widest">{splineData[hoveredPointIdx].label}</p>
                              <p className="font-sans text-[11px] font-medium text-slate-300">Desempeño Analítico Registrado</p>
                            </div>
                            <div className="text-right font-mono flex items-center gap-4">
                              <div>
                                <span className="text-[9px] block text-slate-400">Ventas</span>
                                <span className="text-[12.5px] font-black text-indigo-300">${splineData[hoveredPointIdx].sales}</span>
                              </div>
                              <div>
                                <span className="text-[9px] block text-slate-400">Stock</span>
                                <span className="text-[12px] font-black text-emerald-400">{splineData[hoveredPointIdx].stock} pz</span>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Subpane B: Sincronix interactive heatmap */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-indigo-500 block animate-pulse" /> Sincronización Supabase (Calor)
                    </span>

                    {/* Grid Cells container mapping Categories x Hour slots */}
                    <div className="space-y-2 p-2 border border-slate-100 rounded-xl bg-slate-50/30 relative h-48 flex flex-col justify-between">
                      <div className="grid grid-cols-6 gap-1 flex-1">
                        {(() => {
                          const timeLabels = ['08h', '11h', '14h', '17h', '20h', '23h'];
                          const categoriesShort = ['Tec', 'Hog', 'Est', 'Eqp'];
                          
                          return (
                            <div className="col-span-6 grid grid-cols-7 gap-1">
                              {/* Header header columns label row */}
                              <div className="text-[8px] font-bold text-transparent flex items-center">Rows</div>
                              {timeLabels.map((lbl, idx) => (
                                <div key={idx} className="text-[8.5px] font-bold font-mono text-slate-400 text-center uppercase tracking-wider">{lbl}</div>
                              ))}

                              {/* Grid categories row elements */}
                              {categoriesShort.map((cat, rIdx) => {
                                const catNameFull = 
                                  cat === 'Tec' ? 'Tecnología' :
                                  cat === 'Hog' ? 'Oficina y Hogar' :
                                  cat === 'Est' ? 'Estilo de Vida' : 'Equipaje Premium';

                                return (
                                  <React.Fragment key={rIdx}>
                                    <div className="text-[9.5px] font-black font-sans text-slate-500 flex items-center truncate max-w-[40px]" title={catNameFull}>
                                      {cat}
                                    </div>
                                    {Array.from({ length: 6 }).map((_, cIdx) => {
                                      // Deterministic heatmap peak calculation based on indices
                                      const score = (rIdx * 23 + cIdx * 19) % 100;
                                      
                                      // Heat color mappings
                                      const heatBg = 
                                        score > 80 ? 'bg-indigo-600 border border-indigo-700 shadow-sm text-white' :
                                        score > 55 ? 'bg-indigo-300 border border-indigo-200 text-slate-900' :
                                        score > 25 ? 'bg-indigo-100 border border-indigo-100/40 text-indigo-900' :
                                        'bg-slate-105 border border-slate-200/50 text-slate-400';

                                      const flowDesc = 
                                        score > 80 ? 'Sincronización masiva de compras Supabase exitosa' :
                                        score > 55 ? 'Sincronización menor de catálogo (Caché sincronizada)' :
                                        score > 25 ? 'Sincronización de lotes automatizada en reposo' :
                                        'Sin actividad registrada remota';

                                      return (
                                        <div
                                          key={cIdx}
                                          onMouseEnter={() => setHoveredHeatCell({
                                            row: catNameFull,
                                            col: timeLabels[cIdx],
                                            val: score,
                                            desc: flowDesc
                                          })}
                                          onMouseLeave={() => setHoveredHeatCell(null)}
                                          className={`h-7 rounded-md cursor-pointer transition-all hover:scale-110 flex items-center justify-center font-mono text-[8px] font-extrabold ${heatBg}`}
                                        >
                                          {score}%
                                        </div>
                                      );
                                    })}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Interactive Heat cell dynamic legend info overlay */}
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 min-h-[44px] flex items-center justify-center">
                        {hoveredHeatCell ? (
                          <div className="w-full flex justify-between items-center text-[10px] animate-fadeIn text-slate-700">
                            <div>
                              <span className="font-extrabold uppercase text-[9px] text-indigo-600">{hoveredHeatCell.row}</span>
                              <span className="text-slate-500 font-mono ml-1">@{hoveredHeatCell.col}</span>
                            </div>
                            <div className="text-right truncate max-w-[190px]">
                              <p className="font-medium text-slate-600 truncate">{hoveredHeatCell.desc}</p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[9px] text-slate-400 uppercase tracking-widest text-center select-none font-bold">
                            Pase el cursor sobre las celdas de calor para diagnóstico Supabase
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                </div>

                <p className="text-[10px] text-gray-400 text-center uppercase tracking-widest font-sans font-bold pt-1 border-t border-gray-50 flex items-center justify-center gap-1">
                  <span>Panel Clínico Sinergix Matrix</span>
                  <span>•</span>
                  <span>Frecuencia en tiempo real: 60Hz</span>
                </p>
              </div>

              {/* Best sold items detailed list */}
              <div className="bg-white border border-gray-150 p-6 rounded-2xl lg:col-span-5 space-y-4">
                <h3 className="font-bold text-gray-800 text-sm font-display">Rankings de Artículos</h3>
                
                {transactions.length === 0 ? (
                  <div className="text-center py-16 text-xs text-gray-400">
                    No hay suficientes datos. Reclame cobros en la tienda para ver líderes de ventas.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {statsSummary.productsRank.map((prod, i) => (
                      <div key={i} className="flex items-center justify-between text-xs p-2.5 bg-gray-50/50 rounded-xl border border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="h-5 w-5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-md flex items-center justify-center font-bold font-mono text-[10px]">
                            #{i + 1}
                          </span>
                          <span className="font-semibold text-gray-800 line-clamp-1 max-w-[150px]">{prod.name}</span>
                        </div>
                        <div className="text-right font-mono">
                          <p className="font-bold text-gray-900">{prod.qty} vendidas</p>
                          <p className="text-[10px] text-gray-400 font-medium">${prod.revenue.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        )}

        {/* TAB 3: COMPLETE ORDER HISTORY LOG */}
        {activeTab === 'orders' && (
          <motion.div
            key="tab-orders"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {transactions.length === 0 ? (
              <div className="text-center py-16 bg-white border border-gray-150 rounded-2xl space-y-2">
                <p className="text-gray-400 text-sm">Aún no se han registrado cobros o pedidos.</p>
                <p className="text-xs text-gray-400">Ve al catálogo, añade productos y completa el portal de pagos seguro para ver registros aquí.</p>
              </div>
            ) : (
              <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/50 border-b border-gray-100 text-gray-400 font-semibold text-xs uppercase tracking-wider">
                        <th className="py-4 px-5">ID Pedido / Cliente</th>
                        <th className="py-4 px-4">Artículos Cargados</th>
                        <th className="py-4 px-4">Fecha de Registro</th>
                        <th className="py-4 px-4 text-right">Total Cobro</th>
                        <th className="py-4 px-5 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-xs">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-indigo-600 font-mono">{tx.id}</p>
                            <p className="font-medium text-gray-800 mt-0.5">{tx.customerName}</p>
                            <p className="text-gray-400 text-[10px]">{tx.customerEmail}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="max-w-[200px] truncate" title={tx.items.map(it => `${it.name} x${it.quantity}`).join(', ')}>
                              {tx.items.map((it, idx) => (
                                <span key={idx} className="block text-gray-600 truncate py-0.5">
                                  • {it.name} <span className="font-bold font-mono">x{it.quantity}</span>
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-gray-500 whitespace-nowrap">
                            {tx.date}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-gray-900 text-sm">
                            ${tx.total.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="flex flex-col items-end gap-1.5">
                              <div className="flex gap-1.5 flex-wrap justify-end">
                                <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-100 text-emerald-800 rounded-md border border-emerald-200">
                                  {tx.paymentStatus}
                                </span>
                                <span className={`px-2 py-0.5 text-[9px] font-black rounded-md border ${
                                  tx.fulfillmentStatus === 'Entregado' ? 'bg-green-150 text-green-800 border-green-200' :
                                  tx.fulfillmentStatus === 'Enviado' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                  tx.fulfillmentStatus === 'Empacado' ? 'bg-sky-50 text-sky-700 border-sky-205' :
                                  'bg-amber-50 text-amber-700 border-amber-200'
                                }`}>
                                  {tx.fulfillmentStatus || 'Pendiente'}
                                </span>
                              </div>
                              {(currentRole === 'vendedor' || currentRole === 'administrador') && onUpdateFulfillmentStatus && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const statuses: ('Pendiente' | 'Empacado' | 'Enviado' | 'Entregado')[] = ['Pendiente', 'Empacado', 'Enviado', 'Entregado'];
                                    const currentIdx = statuses.indexOf(tx.fulfillmentStatus || 'Pendiente');
                                    const nextIdx = (currentIdx + 1) % statuses.length;
                                    onUpdateFulfillmentStatus(tx.id, statuses[nextIdx]);
                                  }}
                                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 border border-indigo-120 px-2 py-0.5 rounded-lg bg-white hover:bg-slate-50 transition-colors shadow-xs cursor-pointer flex items-center gap-1 shrink-0"
                                >
                                  <span>Actualizar</span>
                                  <ArrowRight className="h-2.5 w-2.5 mt-px" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 4: SYSTEM AUDIT LOG */}
        {activeTab === 'logs' && currentRole === 'administrador' && (
          <motion.div
            key="tab-logs"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-5 shadow-xs" id="advanced-audit-console">
              {/* Header and title block */}
              <div className="flex justify-between items-center flex-wrap gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm font-display flex items-center gap-1.5">
                    <ScrollText className="h-4 w-4 text-indigo-650 animate-pulse" />
                    Registro de Auditoría de Sistema (Consola de Diagnósticos)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Motor de auditoría avanzada para monitorear integraciones locales, de Supabase y actividades con filtrado selectivo.
                  </p>
                </div>
                <div className="text-[9px] bg-slate-900 font-extrabold px-2.5 py-1 text-slate-100 rounded-md tracking-wider">
                  CONSOLA EXCLUSIVA DE ADMIN
                </div>
              </div>

              {/* Severity Stat Badges summary row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50 p-3 rounded-2xl border border-slate-100 text-xs">
                <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-slate-150 shadow-3xs">
                  <span className="text-slate-450 font-bold uppercase text-[9px] tracking-wider">Total Eventos</span>
                  <span className="font-mono font-black text-slate-800 text-sm">{logsMeta.total}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-emerald-100 shadow-3xs">
                  <span className="text-emerald-600 font-bold uppercase text-[9px] tracking-wider font-sans">Sincronías Ok</span>
                  <span className="font-mono font-black text-emerald-700 text-sm">{logsMeta.successes}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-amber-100 shadow-3xs">
                  <span className="text-amber-655 font-bold uppercase text-[9px] tracking-wider font-sans">Avisos / Warns</span>
                  <span className="font-mono font-black text-amber-700 text-sm">{logsMeta.warnings}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-rose-100 shadow-3xs">
                  <span className="text-rose-600 font-bold uppercase text-[9px] tracking-wider font-sans">Incidencias / Error</span>
                  <span className="font-mono font-black text-rose-700 text-sm flex items-center gap-1">
                    {logsMeta.errors > 0 && <span className="h-1.5 w-1.5 bg-rose-500 rounded-full animate-ping" />}
                    {logsMeta.errors}
                  </span>
                </div>
              </div>

              {/* Console interactive filters & search controllers */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-150 space-y-3.5 text-xs text-slate-705">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  
                  {/* Search query box */}
                  <div className="md:col-span-4">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1 font-sans">Buscar Incidencia</label>
                    <input
                      type="text"
                      className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-705 placeholder-slate-400"
                      placeholder="Filtrar por detalle, usuario, ID o acción..."
                      value={logSearchQuery}
                      onChange={(e) => setLogSearchQuery(e.target.value)}
                    />
                  </div>

                  {/* Severity level filters */}
                  <div className="md:col-span-4">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1 font-sans">Gravedad (Type)</label>
                    <div className="flex flex-wrap gap-1">
                      {(['todos', 'info', 'success', 'warn', 'error'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLogTypeFilter(lvl)}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border cursor-pointer capitalize transition-all ${
                            logTypeFilter === lvl
                              ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-400 text-slate-500 hover:text-slate-850'
                          }`}
                        >
                          {lvl === 'todos' ? 'Todos' : lvl === 'warn' ? 'Warn' : lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Role based smart filters */}
                  <div className="md:col-span-4">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1 font-sans">Perfil Operador (Role)</label>
                    <div className="flex flex-wrap gap-1">
                      {(['todos', 'cliente', 'vendedor', 'administrador'] as const).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setLogRoleFilter(role)}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border cursor-pointer capitalize transition-all ${
                            logRoleFilter === role
                              ? 'bg-indigo-650 border-indigo-700 text-white shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-400 text-slate-500 hover:text-slate-850'
                          }`}
                        >
                          {role === 'todos' ? 'Todos' : role === 'administrador' ? 'Súper Admin' : role}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Filter statistics indicator banner with fast Reset button */}
                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-150/50">
                  <span className="text-slate-500 font-sans">
                    Mostrando <strong className="font-bold text-indigo-600 font-mono">{filteredLogs.length}</strong> de <strong className="font-medium text-slate-800 font-mono">{logs.length}</strong> eventos registrados.
                  </span>
                  
                  {(logSearchQuery !== '' || logTypeFilter !== 'todos' || logRoleFilter !== 'todos') && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogSearchQuery('');
                        setLogTypeFilter('todos');
                        setLogRoleFilter('todos');
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-805 font-bold cursor-pointer transition-colors font-sans"
                    >
                      Limpiar Filtros ×
                    </button>
                  )}
                </div>
              </div>

              {filteredLogs.length === 0 ? (
                <div className="text-center py-16 text-xs text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  Sin eventos coincidentes con estos filtros de búsqueda.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto pr-1">
                  {filteredLogs.slice().reverse().map((log) => {
                    const badgeStyles = 
                      log.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                      log.type === 'warn' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      log.type === 'error' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                      'bg-indigo-50 text-indigo-800 border-indigo-200';

                    const roleStyles = 
                      log.role === 'administrador' ? 'bg-violet-100 text-violet-850 border-violet-200' :
                      log.role === 'vendedor' ? 'bg-emerald-100 text-emerald-850 border-emerald-200' :
                      'bg-indigo-100 text-indigo-850 border-indigo-200';

                    return (
                      <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-sans hover:bg-slate-50/50 transition-all rounded-lg px-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setLogTypeFilter(log.type)}
                              className={`px-2 py-0.5 rounded text-[9px] font-black border uppercase tracking-wider cursor-pointer hover:scale-105 transition-transform ${badgeStyles}`}
                              title={`Filtrar solo nivel: ${log.type}`}
                            >
                              {log.action}
                            </button>
                            <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {log.timestamp}
                            </span>
                            <button
                              type="button"
                              onClick={() => setLogRoleFilter(log.role)}
                              className={`px-2 py-0.2 rounded text-[8px] font-black uppercase border cursor-pointer hover:scale-105 transition-transform ${roleStyles}`}
                              title={`Filtrar solo rol: ${log.role}`}
                            >
                              {log.role}
                            </button>
                            <span className="font-bold text-slate-800 font-mono text-[10.5px] bg-slate-100 border px-1 rounded">{log.user}</span>
                          </div>
                           <p className="text-slate-600 pl-0.5 text-xs">{log.details}</p>
                         </div>
                         <div className="text-right shrink-0">
                           <span className="text-[10px] font-mono text-slate-400 font-bold bg-slate-50 px-1.5 py-0.5 border rounded-md">ID: {log.id}</span>
                         </div>
                       </div>
                     );
                   })}
                 </div>
               )}
            </div>
          </motion.div>
        )}
              {/* TAB 5: SUPABASE INTEGRATION CONSOLE */}
        {activeTab === 'supabase' && currentRole === 'administrador' && (
          <motion.div
            key="tab-supabase"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-xs">
              <div className="flex justify-between items-center flex-wrap gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm font-display flex items-center gap-1.5">
                    <Database className="h-4.5 w-4.5 text-emerald-600 animate-pulse" />
                    Consola de Integración Supabase (Sinergix Cloud)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-sans">
                    Configura, enlaza y alimenta tu clúster de base de datos PostgreSQL remoto en tiempo real.
                  </p>
                </div>
                <div className="text-[10px] bg-indigo-600 font-extrabold px-3 py-1 text-white rounded-md tracking-wider font-sans">
                  PROYECTO: {supabaseUrlUsed ? supabaseUrlUsed.split('//')[1]?.split('.')[0] : 'DESCONECTADO'}
                </div>
              </div>

              {/* Advanced Status Indicator Box */}
              <div className={`p-5 rounded-2xl border font-sans text-left transition-all ${
                supabaseTableStatus === 'ready'
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : supabaseTableStatus === 'missing_tables'
                  ? 'bg-amber-50/90 border-amber-250 text-amber-950'
                  : supabaseTableStatus === 'checking'
                  ? 'bg-sky-50/70 border-sky-150 text-sky-950 animate-pulse'
                  : supabaseTableStatus === 'error'
                  ? 'bg-rose-50/70 border-rose-250 text-rose-950'
                  : 'bg-slate-50 border-slate-200 text-slate-805'
              }`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-md ${
                      supabaseTableStatus === 'ready'
                        ? 'bg-emerald-600 shadow-emerald-600/20'
                        : supabaseTableStatus === 'missing_tables'
                        ? 'bg-amber-500 shadow-amber-500/20'
                        : supabaseTableStatus === 'checking'
                        ? 'bg-sky-500 shadow-sky-500/20'
                        : supabaseTableStatus === 'error'
                        ? 'bg-rose-600 shadow-rose-600/20'
                        : 'bg-slate-600 shadow-slate-600/20'
                    }`}>
                      <Database className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold flex items-center gap-1.5 text-slate-800">
                        {supabaseTableStatus === 'ready' && '✅ Base de Datos Lista e Interconectada'}
                        {supabaseTableStatus === 'missing_tables' && '⚠️ Estructura Incompleta en Supabase'}
                        {supabaseTableStatus === 'checking' && '🔄 Verificando Tablas del Esquema...'}
                        {supabaseTableStatus === 'error' && '❌ Error de Conexión en Sinergix'}
                        {supabaseTableStatus === 'none' && '🔌 Sinergix Desconectado (Caché Local)'}
                      </h4>
                      <p className="text-[11.5px] text-slate-500 mt-1 leading-relaxed">
                        {supabaseTableStatus === 'ready' && 'Todo listo: Sinergix_products y Sinergix_transactions sincronizadas. Las transacciones y ediciones al stock de tu tienda operan nativamente sobre PostgreSQL en la nube.'}
                        {supabaseTableStatus === 'missing_tables' && 'Las credenciales conectan, pero no encontramos las tablas "sinergix_products" o "sinergix_transactions" en tu esquema público. Copia el SQL que diseñamos para Andrés abajo y pégalo.'}
                        {supabaseTableStatus === 'checking' && 'Consultando tablas del catálogo en tu base de datos de Supabase, por favor espera un instante...'}
                        {supabaseTableStatus === 'error' && `Fallo al autenticar contra Supabase: ${supabaseErrorMessage || 'Clave anon inválida o servidor inalcanzable'}.`}
                        {supabaseTableStatus === 'none' && 'Sinergix opera en la memoria de tu navegador de manera segura. Para guardar y persistir tu catálogo de forma permanente, enlaza tu proyecto de Supabase abajo.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {onForceFetchSupabase && isSupabaseConfigured && (
                      <button
                        type="button"
                        onClick={async () => {
                          setIsFetchingState(true);
                          setActionSuccessMessage('');
                          try {
                            await onForceFetchSupabase();
                            setActionSuccessMessage('Catálogo y pedidos actualizados con éxito desde Supabase.');
                            setTimeout(() => setActionSuccessMessage(''), 4000);
                          } catch (err: any) {
                            alert(`Error de sincronización: ${err?.message || err}`);
                          } finally {
                            setIsFetchingState(false);
                          }
                        }}
                        disabled={isFetchingState}
                        className="px-3.5 py-1.5 bg-white border border-slate-200 text-slate-705 hover:text-emerald-750 hover:border-emerald-250 text-[11px] font-black rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50 shadow-2xs"
                      >
                        <RotateCcw className={`h-3 w-3 ${isFetchingState ? 'animate-spin' : ''}`} />
                        <span>Sincronizar</span>
                      </button>
                    )}

                    <span className={`px-2.5 py-0.5 text-[9px] font-black uppercase rounded-md tracking-wider border ${
                      supabaseTableStatus === 'ready'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : supabaseTableStatus === 'missing_tables'
                        ? 'bg-amber-100 text-amber-800 border-amber-250'
                        : 'bg-slate-100 text-slate-805 border-slate-205'
                    }`}>
                      {supabaseTableStatus === 'ready' ? 'ONLINE' : 'FALLBACK'}
                    </span>
                  </div>
                </div>
              </div>

              {actionSuccessMessage && (
                <div className="p-3 bg-emerald-50 text-emerald-805 border border-emerald-100 text-xs font-semibold rounded-xl flex items-center gap-1.5 font-sans">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span>{actionSuccessMessage}</span>
                </div>
              )}

              {/* Credentials Configuration Form */}
              <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl space-y-4 font-sans text-left">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Settings className="h-4 w-4 text-indigo-650" />
                    1. Vincular Credenciales del Proyecto Supabase
                  </h4>
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-indigo-600 hover:underline font-bold flex items-center gap-0.5"
                  >
                    Abrir Dashboard
                    <ArrowRight className="h-2.5 w-2.5" />
                  </a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none flex items-center gap-1">
                      Project URL
                      <span className="text-indigo-600">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="https://su-proyecto.supabase.co"
                      value={dbUrl}
                      onChange={(e) => setDbUrl(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-250 text-slate-850 text-xs rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center pr-1">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none flex items-center gap-1">
                        API Anon Key / Clave Pública
                        <span className="text-indigo-600">*</span>
                      </label>
                      <button 
                        type="button" 
                        onClick={() => setShowKey(!showKey)} 
                        className="text-[9px] font-black text-indigo-650 hover:underline"
                      >
                        {showKey ? 'Ocultar' : 'Revelar'}
                      </button>
                    </div>
                    <input
                      type={showKey ? 'text' : 'password'}
                      placeholder="Indica tu clave API Pública (anon key)"
                      value={dbKey}
                      onChange={(e) => setDbKey(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-slate-250 text-slate-850 text-xs rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-505 font-mono shadow-2xs"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 gap-4 border-t border-slate-200/50">
                  <div className="text-[10.5px] text-slate-450 font-sans italic">
                    💡 Encuéntralas en Supabase en **Project Settings ➡️ API**. Se guardan localmente para tu comodidad.
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {onClearSupabaseCredentials && isSupabaseConfigured && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearSupabaseCredentials();
                          setDbUrl('');
                          setDbKey('');
                          setActionSuccessMessage('Conexión de Supabase desconectada.');
                          setTimeout(() => setActionSuccessMessage(''), 4500);
                        }}
                        className="px-4 py-1.5 border border-slate-250 text-slate-600 hover:bg-slate-100 hover:text-rose-600 font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Desconectar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!dbUrl || !dbKey) {
                          alert('Por favor ingresa tanto el Project URL como el API Key.');
                          return;
                        }
                        if (onSaveSupabaseCredentials) {
                          onSaveSupabaseCredentials(dbUrl, dbKey);
                          setActionSuccessMessage('Credenciales de acceso vinculadas correctamente.');
                          setTimeout(() => setActionSuccessMessage(''), 4000);
                        }
                      }}
                      className="px-5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer"
                    >
                      Guardar y Conectar
                    </button>
                  </div>
                </div>
              </div>

              {/* SQL Creator Wizard & Seeding & Test Data Generator */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 font-sans text-left">
                
                {/* Steps and SQL Schema */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-705 uppercase tracking-wider flex items-center gap-1.5">
                      <ScrollText className="h-4 w-4 text-indigo-650" />
                      2. Esquema SQL para Crear Tablas (Editor de Supabase)
                    </h4>
                    
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`-- 1. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS sinergix_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'cliente', 'vendedor', 'administrador'
  avatar TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS e indicar políticas básicas
ALTER TABLE sinergix_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Acceso libre lectura usuarios" ON sinergix_users;
DROP POLICY IF EXISTS "Acceso libre inserción usuarios" ON sinergix_users;
DROP POLICY IF EXISTS "Acceso libre actualización usuarios" ON sinergix_users;
DROP POLICY IF EXISTS "Acceso libre borrado usuarios" ON sinergix_users;

CREATE POLICY "Acceso libre lectura usuarios" ON sinergix_users FOR SELECT USING (true);
CREATE POLICY "Acceso libre inserción usuarios" ON sinergix_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Acceso libre actualización usuarios" ON sinergix_users FOR UPDATE USING (true);
CREATE POLICY "Acceso libre borrado usuarios" ON sinergix_users FOR DELETE USING (true);

-- 2. Tabla de Productos
CREATE TABLE IF NOT EXISTS sinergix_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  category TEXT NOT NULL,
  image TEXT,
  stock INTEGER NOT NULL DEFAULT 0,
  initial_stock INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS e indicar políticas básicas
ALTER TABLE sinergix_products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Acceso libre lectura productos" ON sinergix_products;
DROP POLICY IF EXISTS "Acceso libre inserción productos" ON sinergix_products;
DROP POLICY IF EXISTS "Acceso libre actualización productos" ON sinergix_products;
DROP POLICY IF EXISTS "Acceso libre borrado productos" ON sinergix_products;

CREATE POLICY "Acceso libre lectura productos" ON sinergix_products FOR SELECT USING (true);
CREATE POLICY "Acceso libre inserción productos" ON sinergix_products FOR INSERT WITH CHECK (true);
CREATE POLICY "Acceso libre actualización productos" ON sinergix_products FOR UPDATE USING (true);
CREATE POLICY "Acceso libre borrado productos" ON sinergix_products FOR DELETE USING (true);

-- 3. Tabla de Transacciones / Pedidos (Relacionada con Usuarios)
CREATE TABLE IF NOT EXISTS sinergix_transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL REFERENCES sinergix_users(email) ON UPDATE CASCADE,
  customer_phone TEXT,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  fulfillment_status TEXT NOT NULL DEFAULT 'Pendiente',
  card_brand TEXT,
  card_last4 TEXT,
  items JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sinergix_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Acceso libre lectura transacciones" ON sinergix_transactions;
DROP POLICY IF EXISTS "Acceso libre inserción transacciones" ON sinergix_transactions;
DROP POLICY IF EXISTS "Acceso libre actualización transacciones" ON sinergix_transactions;
DROP POLICY IF EXISTS "Acceso libre borrado transacciones" ON sinergix_transactions;

CREATE POLICY "Acceso libre lectura transacciones" ON sinergix_transactions FOR SELECT USING (true);
CREATE POLICY "Acceso libre inserción transacciones" ON sinergix_transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Acceso libre actualización transacciones" ON sinergix_transactions FOR UPDATE USING (true);
CREATE POLICY "Acceso libre borrado transacciones" ON sinergix_transactions FOR DELETE USING (true);`);
                        setCopiedSql(true);
                        setTimeout(() => setCopiedSql(false), 2500);
                      }}
                      className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                    >
                      {copiedSql ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700 font-extrabold text-[11px]">¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span className="text-[11px]">Copiar Script Completo</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                    Sigue estos sencillos pasos en tu consola de Supabase abierta en la pestaña de al lado:
                  </p>

                  <div className="bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-800 space-y-3 shadow-md">
                    <div className="flex items-start gap-2.5 text-xs">
                      <div className="h-5 w-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 font-extrabold text-[10px]">1</div>
                      <p className="text-slate-200">
                        Haz clic en el ícono del <span className="text-indigo-400 font-bold">SQL Editor</span> (<code className="bg-slate-801 px-1 py-0.5 rounded text-indigo-300 font-mono text-[10.5px]">&gt;_</code> en el menú lateral izquierdo de Supabase).
                      </p>
                    </div>

                    <div className="flex items-start gap-2.5 text-xs border-t border-slate-800/80 pt-2.5">
                      <div className="h-5 w-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 font-extrabold text-[10px]">2</div>
                      <p className="text-slate-200">
                        Haz clic en el botón <span className="text-emerald-400 font-bold">+ New query</span> en la parte superior para abrir un espacio en blanco.
                      </p>
                    </div>

                    <div className="flex items-start gap-2.5 text-xs border-t border-slate-800/80 pt-2.5">
                      <div className="h-5 w-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 font-extrabold text-[10px]">3</div>
                      <p className="text-slate-200">
                        Pega el código copiado arriba en ese editor y presiona el botón verde de <span className="text-emerald-400 font-bold">Run</span> en Supabase.
                      </p>
                    </div>
                  </div>

                  <div className="font-mono text-[9px] bg-slate-950 text-slate-400 p-3 rounded-xl max-h-[145px] overflow-y-auto border border-slate-800 whitespace-pre scrollbar-thin">
                    {`-- SQL DE INSTALACIÓN RELACIONAL COMPLETA
CREATE TABLE IF NOT EXISTS sinergix_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  avatar TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sinergix_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acceso libre lectura usuarios" ON sinergix_users FOR SELECT USING (true);
CREATE POLICY "Acceso libre escritura usuarios" ON sinergix_users FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS sinergix_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  category TEXT NOT NULL,
  image TEXT,
  stock INTEGER NOT NULL DEFAULT 0,
  initial_stock INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sinergix_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acceso libre lectura productos" ON sinergix_products FOR SELECT USING (true);
CREATE POLICY "Acceso libre escritura productos" ON sinergix_products FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS sinergix_transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL REFERENCES sinergix_users(email) ON UPDATE CASCADE,
  customer_phone TEXT,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  fulfillment_status TEXT NOT NULL DEFAULT 'Pendiente',
  card_brand TEXT,
  card_last4 TEXT,
  items JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sinergix_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acceso libre lectura transacciones" ON sinergix_transactions FOR SELECT USING (true);
CREATE POLICY "Acceso libre escritura transacciones" ON sinergix_transactions FOR ALL USING (true);`}
                  </div>
                </div>

                {/* Seeding & Test Data Generator Section */}
                <div className="lg:col-span-5 bg-indigo-50/40 border border-indigo-100/75 p-5 rounded-3xl space-y-4">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-emerald-600 animate-bounce" />
                    3. Almacén de Datos de Prueba (Seeding)
                  </h4>
                  <p className="text-xs text-slate-550 leading-relaxed">
                    Una vez configuradas las tablas, alimenta tu base de datos remota con el catálogo de productos insignia de Sinergix y pedidos históricos simulados para encender los gráficos de analíticas y reportes de almacén inmediatamente:
                  </p>

                  <div className="space-y-3">
                    {/* Master Combined Seeder button */}
                    <button
                      type="button"
                      disabled={supabaseTableStatus !== 'ready' || isSeedingState}
                      onClick={async () => {
                        if (!onSeedInitialProductsToSupabase || !onSeedInitialTransactionsToSupabase) return;
                        setIsSeedingState(true);
                        setActionSuccessMessage('');
                        try {
                          await onSeedInitialProductsToSupabase();
                          await onSeedInitialTransactionsToSupabase();
                          setActionSuccessMessage('¡Ecosistema Completo de Prueba (8 Productos + 4 Pedidos) cargado con éxito en tu base de datos!');
                          setTimeout(() => setActionSuccessMessage(''), 5000);
                        } catch (err: any) {
                          alert(`Error al sembrar datos: ${err?.message || err}`);
                        } finally {
                          setIsSeedingState(false);
                        }
                      }}
                      className="w-full text-center py-2.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 disabled:from-slate-100 disabled:to-slate-150 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer transform hover:scale-[1.01]"
                    >
                      {isSeedingState ? (
                        <>
                          <RotateCcw className="h-4 w-4 animate-spin animate-reverse" />
                          <span>Poblando Ecosistema...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>Poblar Catálogo y Pedidos Juntos</span>
                        </>
                      )}
                    </button>

                    <div className="border-t border-slate-200/60 my-2 pt-2.5">
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest leading-none mb-2 text-left">Pobladores Individuales</p>
                      
                      <div className="grid grid-cols-2 gap-2">
                        {/* Seed Products Only */}
                        <button
                          type="button"
                          disabled={supabaseTableStatus !== 'ready' || isSeedingState}
                          onClick={async () => {
                            if (!onSeedInitialProductsToSupabase) return;
                            setIsSeedingState(true);
                            setActionSuccessMessage('');
                            try {
                              await onSeedInitialProductsToSupabase();
                              setActionSuccessMessage('Cargado de 8 productos completado con éxito.');
                              setTimeout(() => setActionSuccessMessage(''), 4000);
                            } catch (err: any) {
                              alert(`Error al poblar catálogo: ${err?.message || err}`);
                            } finally {
                              setIsSeedingState(false);
                            }
                          }}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 rounded-lg text-[10.5px] font-bold text-slate-600 disabled:opacity-50 cursor-pointer text-ellipsis overflow-hidden text-center hover:bg-slate-50 transition-all"
                        >
                          Sembrar 8 Productos
                        </button>

                        {/* Seed Transactions Only */}
                        <button
                          type="button"
                          disabled={supabaseTableStatus !== 'ready' || isSeedingState}
                          onClick={async () => {
                            if (!onSeedInitialTransactionsToSupabase) return;
                            setIsSeedingState(true);
                            setActionSuccessMessage('');
                            try {
                              await onSeedInitialTransactionsToSupabase();
                              setActionSuccessMessage('Cargado de 4 pedidos de prueba completado con éxito.');
                              setTimeout(() => setActionSuccessMessage(''), 4000);
                            } catch (err: any) {
                              alert(`Error al poblar pedidos: ${err?.message || err}`);
                            } finally {
                              setIsSeedingState(false);
                            }
                          }}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 rounded-lg text-[10.5px] font-bold text-slate-600 disabled:opacity-50 cursor-pointer text-ellipsis overflow-hidden text-center hover:bg-slate-50 transition-all"
                        >
                          Sembrar 4 Pedidos Historic
                        </button>
                      </div>
                    </div>

                    {supabaseTableStatus !== 'ready' && (
                      <div className="p-3 bg-amber-50/70 text-amber-900 text-[10.5px] font-medium leading-relaxed rounded-xl border border-amber-250 flex items-start gap-1.5 mt-2 text-left">
                        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
                        <div>
                          <strong>¿Botón Deshabilitado?</strong> Primero debes vincular de forma permanente tus credenciales en el Paso 1 y ejecutar el código SQL para generar las tablas.
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* CRUD POPUP FORM MODAL */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm" id="crud-modal-bg">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden max-w-lg w-full border border-gray-100 shadow-2xl relative"
              id="crud-modal-content"
            >
              {/* Header */}
              <div className="bg-gray-50 border-b border-gray-100 p-5 flex justify-between items-center">
                <h4 className="font-bold text-gray-900 text-base font-display">
                  {isEditing ? 'Editar Producto' : 'Crear Nuevo Producto'}
                </h4>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-lg cursor-pointer animate-hover-pulse"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Nombre del Producto</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Auriculares Bose ANC"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Descripción Breve</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe las características principales..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>

                {/* Grid Category & Image */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider font-sans">Categoría</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                    >
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.slug}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Imagen Demo</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        placeholder="https://images.unsplash..."
                        className="w-full pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 font-mono bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setImage(getUnsplashDemoImage(category))}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-indigo-650 hover:text-indigo-800"
                        title="Usar otra imagen aleatoria"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Grid Price & Stock */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Precio ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min="0.1"
                      value={price || ''}
                      onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 font-mono bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock Almacén</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={stock === 0 ? '0' : stock || ''}
                      onChange={(e) => setStock(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 font-mono bg-white"
                    />
                  </div>
                </div>

                {/* Image visualizer preview */}
                {image && (
                  <div className="pt-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Previsualización</span>
                    <div className="mt-1 flex gap-3 items-center p-2.5 bg-gray-50 border rounded-xl">
                      <img
                        src={image}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover bg-gray-100 border shrink-0"
                      />
                      <span className="text-[10px] text-gray-400 font-mono truncate">{image}</span>
                    </div>
                  </div>
                )}

                {/* Form Actions */}
                <div className="pt-3 flex gap-3 justify-end text-sm">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 bg-gray-150 hover:bg-gray-200 rounded-xl font-semibold text-gray-700 font-sans cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center gap-1.5 hover:shadow-lg shadow-indigo-600/10 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    <span>Guardar</span>
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
