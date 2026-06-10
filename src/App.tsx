import React, { useState, useEffect } from 'react';
import { Product, Category, CartItem, Transaction, User } from './types';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES } from './data';
import ProductCatalog from './components/ProductCatalog';
import PaymentGateway from './components/PaymentGateway';
import InventoryManager, { SystemLog } from './components/InventoryManager';
import AIChatBot from './components/AIChatBot';
import { 
  getStoredSupabaseCredentials,
  saveSupabaseCredentials,
  clearSupabaseCredentials,
  fetchProductsFromSupabase,
  upsertProductToSupabase,
  deleteProductFromSupabase,
  fetchTransactionsFromSupabase,
  insertTransactionToSupabase,
  updateTransactionFulfillmentToSupabase,
  fetchUsersFromSupabase,
  upsertUserToSupabase,
  deleteUserFromSupabase
} from './supabase';
import { 
  ShoppingBag, 
  ShoppingCart, 
  Database, 
  Plus, 
  Minus, 
  Trash2, 
  X, 
  ChevronRight, 
  Lock, 
  CheckCircle,
  Truck,
  Sparkles,
  Info,
  Clock,
  ArrowRight,
  ScrollText,
  UserCheck,
  User as UserIcon,
  LogIn as LogInIcon,
  UserPlus as UserPlusIcon,
  MapPin,
  CreditCard,
  Globe,
  Building,
  UserX,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Navigation: 'store' | 'admin' | 'checkout' | 'client-orders'
  const [view, setView] = useState<'store' | 'admin' | 'checkout' | 'client-orders' | 'profile'>('store');

  // Supabase states
  const [supabaseCreds, setSupabaseCreds] = useState(() => getStoredSupabaseCredentials());
  const [supabaseTableStatus, setSupabaseTableStatus] = useState<'checking' | 'ready' | 'missing_tables' | 'error' | 'none'>('none');
  const [supabaseErrorMessage, setSupabaseErrorMessage] = useState<string>('');
  
  // Storage keys
  const PRODUCTS_KEY = 'ecom_stock_products';
  const TRANSACTIONS_KEY = 'ecom_stock_transactions';

  // Persistence of Registered Users (for local simulation database)
  const [usersDb, setUsersDb] = useState<User[]>(() => {
    const saved = localStorage.getItem('ecom_users_db');
    if (saved) return JSON.parse(saved);

    const initialUsers: User[] = [
      {
        id: 'user-admin',
        email: 'andresksa369@gmail.com',
        password: 'admin',
        name: 'Andrés Administrador',
        role: 'administrador',
        avatar: 'AA',
        color: 'bg-violet-650',
      },
      {
        id: 'user-vendedor',
        email: 'vendedor-ventas@nexus.com',
        password: 'ventas',
        name: 'Valeria Vendedora',
        role: 'vendedor',
        avatar: 'VV',
        color: 'bg-emerald-650',
      },
      {
        id: 'user-cliente',
        email: 'ccart-shopper@nexus.com',
        password: 'cliente',
        name: 'Carlos Cliente',
        role: 'cliente',
        avatar: 'CC',
        color: 'bg-indigo-600',
      }
    ];
    localStorage.setItem('ecom_users_db', JSON.stringify(initialUsers));
    return initialUsers;
  });

  // Current logged in user profile (null means Guest/Invitado)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('ecom_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Derived currentRole from currentUser
  const currentRole = currentUser ? currentUser.role : 'cliente';

  // Synchronous and async user updates helper
  const upsertUserToWarmLocals = async (updatedUser: User) => {
    await upsertUserToSupabase(updatedUser);
    const list = [...usersDb];
    const idx = list.findIndex(u => u.id === updatedUser.id);
    if (idx !== -1) {
      list[idx] = updatedUser;
    } else {
      list.push(updatedUser);
    }
    setUsersDb(list);
    localStorage.setItem('ecom_users_db', JSON.stringify(list));
    if (currentUser && currentUser.id === updatedUser.id) {
      setCurrentUser(updatedUser);
      localStorage.setItem('ecom_current_user', JSON.stringify(updatedUser));
    }
  };

  // Auth modal interactive states
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [pendingProductToCart, setPendingProductToCart] = useState<Product | null>(null);

  // Derive visual and title parameters from active session
  const activeProfile = React.useMemo(() => {
    if (currentUser) {
      return {
        name: currentUser.name,
        email: currentUser.email,
        title: currentUser.role === 'administrador' ? 'Súper Administrador' : currentUser.role === 'vendedor' ? 'Agente de Ventas' : 'Cliente Frecuente',
        avatar: currentUser.avatar,
        color: currentUser.role === 'administrador' ? 'bg-violet-600' : currentUser.role === 'vendedor' ? 'bg-emerald-600' : 'bg-indigo-600',
        pill: currentUser.role === 'administrador' ? 'bg-violet-50 text-violet-700 border-violet-200' : currentUser.role === 'vendedor' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
      };
    }
    return {
      name: 'Invitado',
      email: 'invitado@sinergix.com',
      title: 'Cliente Invitado',
      avatar: 'IN',
      color: 'bg-slate-500',
      pill: 'bg-slate-100 text-slate-700 border-slate-200'
    };
  }, [currentUser]);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // System toast notification
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' | 'warn' } | null>(null);
  const showToast = (message: string, type: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ message, type });
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  };
  
  // State loaded from localStorage or fallback
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(PRODUCTS_KEY);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(TRANSACTIONS_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [logs, setLogs] = useState<SystemLog[]>(() => {
    const saved = localStorage.getItem('ecom_system_logs');
    if (saved) return JSON.parse(saved);
    
    const initDate = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return [
      {
        id: 'LOG-3312',
        timestamp: initDate,
        role: 'administrador',
        user: 'andresksa369@gmail.com',
        action: 'SISTEMA',
        details: 'Motor de comercio iniciado localmente y sincronizado en caché local.',
        type: 'success'
      },
      {
        id: 'LOG-1210',
        timestamp: initDate,
        role: 'vendedor',
        user: 'vendedor-ventas@nexus.com',
        action: 'AUDITORÍA',
        details: 'Estructura de niveles de stock verificada correctamente en el almacén local.',
        type: 'info'
      }
    ];
  });

  const [categories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('ecom_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [animateCart, setAnimateCart] = useState(false);
  const [flyingItems, setFlyingItems] = useState<{ id: number; image: string; x: number; y: number }[]>([]);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('ecom_active_role', currentRole);
  }, [currentRole]);

  useEffect(() => {
    localStorage.setItem('ecom_system_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('ecom_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('ecom_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('ecom_users_db', JSON.stringify(usersDb));
  }, [usersDb]);

  // Synchronize cart with local storage and backend Supabase profile
  useEffect(() => {
    localStorage.setItem('ecom_cart', JSON.stringify(cart));

    if (currentUser) {
      const isDifferent = JSON.stringify(currentUser.cartItems || []) !== JSON.stringify(cart);
      if (isDifferent) {
        const updated = {
          ...currentUser,
          cartItems: cart
        };
        // Update Supabase profile asynchronously
        upsertUserToSupabase(updated).catch(err => {
          console.warn("No se pudo sincronizar el carrito con Supabase:", err);
        });
        
        // Also update local cached state lists silently
        setUsersDb(prev => prev.map(u => u.id === updated.id ? updated : u));
        setCurrentUser(updated);
      }
    }
  }, [cart]);

  // Append new systemic action logs
  const addLog = (
    action: string,
    details: string,
    role: 'cliente' | 'vendedor' | 'administrador' = currentRole,
    type: 'info' | 'success' | 'warn' | 'error' = 'info'
  ) => {
    const newLog: SystemLog = {
      id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      role,
      user: currentUser ? currentUser.email : 'invitado@sinergix.com',
      action,
      details,
      type
    };
    setLogs(prev => [newLog, ...prev]);
  };

  // Supabase Data Load Trigger
  const loadDataFromSupabase = async () => {
    if (!supabaseCreds.isConfigured) {
      setSupabaseTableStatus('none');
      return;
    }
    setSupabaseTableStatus('checking');
    setSupabaseErrorMessage('');
    try {
      addLog('SISTEMA', 'Leyendo catálogo y pedidos desde clúster remoto de Supabase...', 'administrador', 'info');
      
      const sbProducts = await fetchProductsFromSupabase();
      
      // If we got here, products query succeeded so the schema exists
      setSupabaseTableStatus('ready');
      
      if (sbProducts && sbProducts.length > 0) {
        setProducts(sbProducts);
        addLog('SISTEMA', `Sincronizados ${sbProducts.length} productos desde Supabase exitosamente.`, 'administrador', 'success');
      } else {
        addLog('SISTEMA', 'Las tablas de productos en Supabase están vacías, operando con caché local.', 'administrador', 'info');
      }

      const sbTransactions = await fetchTransactionsFromSupabase();
      if (sbTransactions) {
        setTransactions(sbTransactions);
        addLog('SISTEMA', `Sincronizados ${sbTransactions.length} pedidos comerciales desde Supabase.`, 'administrador', 'success');
      }

      try {
        const sbUsers = await fetchUsersFromSupabase();
        if (sbUsers && sbUsers.length > 0) {
          setUsersDb(sbUsers);
          addLog('SISTEMA', `Sincronizados ${sbUsers.length} registros de usuarios desde Supabase.`, 'administrador', 'success');
        } else {
          addLog('SISTEMA', 'La tabla de usuarios en Supabase está vacía. Subiendo plantilla inicial de usuarios para desarrollo...', 'administrador', 'info');
          
          const defaultList: User[] = [
            {
              id: 'user-admin',
              email: 'andresksa369@gmail.com',
              password: 'admin',
              name: 'Andrés Administrador',
              role: 'administrador',
              avatar: 'AA',
              color: 'bg-violet-650',
            },
            {
              id: 'user-vendedor',
              email: 'vendedor-ventas@nexus.com',
              password: 'ventas',
              name: 'Valeria Vendedora',
              role: 'vendedor',
              avatar: 'VV',
              color: 'bg-emerald-650',
            },
            {
              id: 'user-cliente',
              email: 'ccart-shopper@nexus.com',
              password: 'cliente',
              name: 'Carlos Cliente',
              role: 'cliente',
              avatar: 'CC',
              color: 'bg-indigo-600',
            },
            { id: 'user-juan', email: 'juan.perez@ejemplo.com', password: 'cliente', name: 'Juan Pérez', role: 'cliente', avatar: 'JP', color: 'bg-indigo-650' },
            { id: 'user-maria', email: 'maria.rod@ejemplo.com', password: 'cliente', name: 'María Rodríguez', role: 'cliente', avatar: 'MR', color: 'bg-emerald-600' },
            { id: 'user-carlosg', email: 'carlos.gomez@ejemplo.com', password: 'cliente', name: 'Carlos Gómez', role: 'cliente', avatar: 'CG', color: 'bg-violet-600' }
          ];

          for (const usr of defaultList) {
            await upsertUserToSupabase(usr);
          }

          const freshSbUsers = await fetchUsersFromSupabase();
          if (freshSbUsers && freshSbUsers.length > 0) {
            setUsersDb(freshSbUsers);
            addLog('SISTEMA', `Se inicializó la tabla en la nube con ${freshSbUsers.length} cuentas de usuario.`, 'administrador', 'success');
          }
        }
      } catch (userErr) {
        console.warn('Could not sync users table from Supabase:', userErr);
        addLog('SISTEMA', 'Tabla sinergix_users ausente o no alcanzable en Supabase.', 'administrador', 'warn');
      }
    } catch (err: any) {
      console.warn('Could not sync with Supabase tables:', err);
      const errMsg = err?.message || String(err);
      setSupabaseErrorMessage(errMsg);
      
      if (errMsg.includes('relation') || errMsg.includes('does not exist') || errMsg.includes('42P01') || errMsg.includes('404')) {
        setSupabaseTableStatus('missing_tables');
      } else {
        setSupabaseTableStatus('error');
      }

      addLog(
        'BASE DE DATOS',
        `Sinergix fallback: Operando en memoria local. Excepción: ${errMsg}. ¡Copia y corre el script de SQL en tu consola de Supabase!`,
        'administrador',
        'warn'
      );
    }
  };

  // Run database sync effect on credentials mutation
  useEffect(() => {
    if (supabaseCreds.isConfigured) {
      loadDataFromSupabase();
    } else {
      setSupabaseTableStatus('none');
    }
  }, [supabaseCreds]);

  // Seeding initial standard products to Supabase
  const handleSeedInitialProductsToSupabase = async () => {
    if (!supabaseCreds.isConfigured) return;
    try {
      addLog('SISTEMA', 'Insertando plantilla de 8 productos modelo en tu Supabase...', 'administrador', 'info');
      for (const prod of INITIAL_PRODUCTS) {
        await upsertProductToSupabase(prod);
      }
      addLog('SISTEMA', 'Catálogo modelo cargado con éxito en PostgreSQL remoto.', 'administrador', 'success');
      await loadDataFromSupabase();
    } catch (err: any) {
      console.error(err);
      addLog('ERROR', `La semilla de datos falló: ${err?.message || err}`, 'administrador', 'error');
      throw err;
    }
  };

  // Seeding initial users to Supabase
  const handleSeedInitialUsersToSupabase = async () => {
    if (!supabaseCreds.isConfigured) return;
    try {
      addLog('SISTEMA', 'Sincronizando plantilla de usuarios en tu Supabase...', 'administrador', 'info');
      for (const usr of usersDb) {
        await upsertUserToSupabase(usr);
      }
      
      // Also ensure we include the other emails that appear in seeded transactions, so FK succeeds!
      const transactionUserEmails = [
        { id: 'user-juan', email: 'juan.perez@ejemplo.com', password: 'cliente', name: 'Juan Pérez', role: 'cliente' as const, avatar: 'JP', color: 'bg-indigo-650' },
        { id: 'user-maria', email: 'maria.rod@ejemplo.com', password: 'cliente', name: 'María Rodríguez', role: 'cliente' as const, avatar: 'MR', color: 'bg-emerald-600' },
        { id: 'user-carlosg', email: 'carlos.gomez@ejemplo.com', password: 'cliente', name: 'Carlos Gómez', role: 'cliente' as const, avatar: 'CG', color: 'bg-violet-600' }
      ];

      for (const tusr of transactionUserEmails) {
        if (!usersDb.some(u => u.email.toLowerCase() === tusr.email.toLowerCase())) {
          await upsertUserToSupabase(tusr);
        }
      }

      addLog('SISTEMA', 'Usuarios base y secundarios insertados con éxito en Supabase.', 'administrador', 'success');
    } catch (err: any) {
      console.error(err);
      addLog('ERROR', `La semilla de usuarios falló: ${err?.message || err}`, 'administrador', 'error');
      throw err;
    }
  };

  // Seeding initial transactions/orders to Supabase (Datos de prueba para historial)
  const handleSeedInitialTransactionsToSupabase = async () => {
    if (!supabaseCreds.isConfigured) return;
    try {
      // Seed users first to enable relational constraints!
      await handleSeedInitialUsersToSupabase();

      addLog('SISTEMA', 'Vaciando e insertando lote de 4 pedidos de prueba en Supabase...', 'administrador', 'info');
      
      const testTxs: Transaction[] = [
        {
          id: 'TX-8841',
          date: new Date(Date.now() - 3600000 * 24 * 3).toISOString().split('T')[0], // 3 days ago
          items: [
            { productId: 'prod-001', name: 'Auriculares Active ANC', price: 189.99, quantity: 1 },
            { productId: 'prod-004', name: 'Cargador Inalámbrico Mag3', price: 49.99, quantity: 2 }
          ],
          total: 289.97,
          customerName: 'Juan Pérez',
          customerEmail: 'juan.perez@ejemplo.com',
          customerPhone: '+54 9 11 5555-0199',
          paymentMethod: 'Tarjeta de Crédito',
          paymentStatus: 'Aprobada',
          fulfillmentStatus: 'Entregado',
          cardBrand: 'Visa',
          cardLast4: '4242'
        },
        {
          id: 'TX-7521',
          date: new Date(Date.now() - 3600000 * 24 * 2).toISOString().split('T')[0], // 2 days ago
          items: [
            { productId: 'prod-003', name: 'Altavoz Inteligente Aura', price: 79.99, quantity: 1 }
          ],
          total: 79.99,
          customerName: 'María Rodríguez',
          customerEmail: 'maria.rod@ejemplo.com',
          paymentMethod: 'PayPal',
          paymentStatus: 'Aprobada',
          fulfillmentStatus: 'Enviado'
        },
        {
          id: 'TX-4310',
          date: new Date(Date.now() - 3600000 * 12).toISOString().split('T')[0], // 12 hours ago
          items: [
            { productId: 'prod-002', name: 'Teclado Mecánico Compacto', price: 129.50, quantity: 1 },
            { productId: 'prod-007', name: 'Botella Térmica Inteligente', price: 34.50, quantity: 1 }
          ],
          total: 164.00,
          customerName: 'Carlos Gómez',
          customerEmail: 'carlos.gomez@ejemplo.com',
          paymentMethod: 'Tarjeta de Débito',
          paymentStatus: 'Aprobada',
          fulfillmentStatus: 'Pendiente',
          cardBrand: 'Mastercard',
          cardLast4: '8811'
        },
        {
          id: 'TX-1209',
          date: new Date().toISOString().split('T')[0], // Today
          items: [
            { productId: 'prod-005', name: 'Monitor UltraWide 34"', price: 449.00, quantity: 1 }
          ],
          total: 449.00,
          customerName: 'Andrés Alarcón',
          customerEmail: 'andresksa369@gmail.com',
          paymentMethod: 'Criptomoneda (BTC)',
          paymentStatus: 'Aprobada',
          fulfillmentStatus: 'Empacado'
        }
      ];

      for (const tx of testTxs) {
        await insertTransactionToSupabase(tx);
      }

      addLog('SISTEMA', 'Lote de transacciones comerciales de prueba insertado con éxito en Supabase.', 'administrador', 'success');
      await loadDataFromSupabase();
    } catch (err: any) {
      console.error(err);
      addLog('ERROR', `La semilla de transacciones falló: ${err?.message || err}`, 'administrador', 'error');
      throw err;
    }
  };

  // Credentials changes handlers
  const handleSaveSupabaseCredentials = (url: string, key: string) => {
    saveSupabaseCredentials(url, key);
    setSupabaseCreds({ url, key, isConfigured: true });
    showToast('Conectando Sinergix con tu nuevo clúster de Supabase...', 'success');
  };

  const handleClearSupabaseCredentials = () => {
    clearSupabaseCredentials();
    setSupabaseCreds({ url: '', key: '', isConfigured: false });
    showToast('Conexión con Supabase cerrada.', 'warn');
  };

  const handleForceFetchSupabase = async () => {
    await loadDataFromSupabase();
  };

  // Handle Login submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!loginEmail || !loginPassword) {
      setAuthError('Por favor completa todos los campos.');
      return;
    }

    let upToDateUsers = usersDb;
    if (supabaseCreds.isConfigured) {
      try {
        const fetched = await fetchUsersFromSupabase();
        if (fetched && fetched.length > 0) {
          upToDateUsers = fetched;
          setUsersDb(fetched);
        }
      } catch (fErr) {
        console.warn('Could not update users list from Supabase on login attempt:', fErr);
      }
    }

    const foundUser = upToDateUsers.find(
      u => u.email.toLowerCase() === loginEmail.toLowerCase() && u.password === loginPassword
    );

    if (!foundUser) {
      setAuthError('Correo electrónico o contraseña incorrectos.');
      return;
    }

    setCurrentUser(foundUser);
    localStorage.setItem('ecom_current_user', JSON.stringify(foundUser));
    
    // Load their saved shopping cart if they have one!
    if (foundUser.cartItems && foundUser.cartItems.length > 0) {
      setCart(foundUser.cartItems);
      localStorage.setItem('ecom_cart', JSON.stringify(foundUser.cartItems));
    } else if (cart.length > 0) {
      // Sync local cart to database
      const updatedUser = { ...foundUser, cartItems: cart };
      upsertUserToSupabase(updatedUser).catch(() => {});
    }

    setIsAuthModalOpen(false);
    setLoginEmail('');
    setLoginPassword('');
    showToast(`¡Bienvenido de vuelta, ${foundUser.name}!`, 'success');
    addLog('CONEXIÓN', `Inicio de sesión exitoso bajo perfil de "${foundUser.role}".`, foundUser.role, 'success');

    // If there was a pending item to add to the cart
    if (pendingProductToCart) {
      const p = pendingProductToCart;
      setPendingProductToCart(null);
      // Wait for state updates then trigger addToCart
      setTimeout(() => {
        handleAddToCart(p);
      }, 100);
    }
  };

  // Handle Registration submission (new users are assigned 'cliente' role strictly)
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!regName || !regEmail || !regPassword) {
      setAuthError('Por favor completa todos los campos requeridos.');
      return;
    }

    const emailExists = usersDb.some(u => u.email.toLowerCase() === regEmail.toLowerCase());
    if (emailExists) {
      setAuthError('Este correo electrónico ya se encuentra registrado.');
      return;
    }

    // Avatar calculation
    const avatarStr = regName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'CL';
    // Generate a random tailwind soft color hue
    const colors = ['bg-indigo-650', 'bg-blue-600', 'bg-sky-600', 'bg-violet-600', 'bg-purple-600'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newUser: User = {
      id: `user-${Date.now()}`,
      email: regEmail,
      password: regPassword,
      name: regName,
      role: 'cliente', // ALWAYS cliente
      avatar: avatarStr,
      color: randomColor
    };

    // Attach any active guest cart items to the new profile
    const registeredUser: User = {
      ...newUser,
      cartItems: cart.length > 0 ? cart : undefined
    };

    const newDb = [...usersDb, registeredUser];
    setUsersDb(newDb);
    localStorage.setItem('ecom_users_db', JSON.stringify(newDb));

    // Synchronize to Supabase in real-time if connected
    if (supabaseCreds.isConfigured) {
      upsertUserToSupabase(registeredUser).catch(err => {
        console.error('Error syncing registration to Supabase:', err);
      });
    }

    // Sign them in automatically
    setCurrentUser(registeredUser);
    localStorage.setItem('ecom_current_user', JSON.stringify(registeredUser));
    setIsAuthModalOpen(false);
    setRegName('');
    setRegEmail('');
    setRegPassword('');
    showToast(`¡Cuenta registrada! Bienvenido, ${newUser.name}`, 'success');
    addLog('REGISTRO', `Nuevo cliente registrado e ingreso automático completado (${newUser.email}).`, 'cliente', 'success');

    // If there was a pending item to add to the cart
    if (pendingProductToCart) {
      const p = pendingProductToCart;
      setPendingProductToCart(null);
      setTimeout(() => {
        handleAddToCart(p);
      }, 100);
    }
  };


  // Count items of a specific product in cart
  const getProductCartCount = (productId: string): number => {
    const item = cart.find(c => c.product.id === productId);
    return item ? item.quantity : 0;
  };

  // Add item to cart observing available stock limits
  const handleAddToCart = (product: Product) => {
    if (!currentUser) {
      setPendingProductToCart(product);
      setAuthTab('login');
      setAuthError('');
      setIsAuthModalOpen(true);
      showToast('Por favor, inicia sesión o regístrate para añadir productos a tu carrito.', 'info');
      return;
    }

    const currentCartQty = getProductCartCount(product.id);
    
    // Check stock rules
    if (currentCartQty >= product.stock) {
      alert(`Lo sentimos, solo quedan ${product.stock} unidades disponibles de este artículo.`);
      return;
    }

    setCart(prev => {
      const exists = prev.find(item => item.product.id === product.id);
      if (exists) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  // Wrap core handleAddToCart adding a physical coordinates parabolic fly tracer
  const handleAddToCartWithAnimation = (product: Product, e?: React.MouseEvent) => {
    handleAddToCart(product);

    if (e && currentUser) {
      // Ensure we don't trigger coordinate particle if stock limit is breached
      const qtyInCart = getProductCartCount(product.id);
      if (qtyInCart >= product.stock) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const startX = rect.left + rect.width / 2;
      const startY = rect.top + rect.height / 2;

      const newItem = {
        id: Date.now() + Math.random(),
        image: product.image,
        x: startX,
        y: startY
      };

      setFlyingItems(prev => [...prev, newItem]);
    }
  };

  // Decrement item quantity or remove if reaches 0
  const handleRemoveFromCart = (productId: string, removeAll = false) => {
    setCart(prev => {
      const exists = prev.find(item => item.product.id === productId);
      if (!exists) return prev;

      if (exists.quantity === 1 || removeAll) {
        return prev.filter(item => item.product.id !== productId);
      }

      return prev.map(item => 
        item.product.id === productId 
          ? { ...item, quantity: item.quantity - 1 } 
          : item
      );
    });
  };

  // Clear cart
  const handleClearCart = () => {
    setCart([]);
  };

  // Compute Cart Stats
  const cartTotals = React.useMemo(() => {
    const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    return { itemsCount, subtotal, tax, total };
  }, [cart]);

  // Launch bouncy spring haptics on cart updates
  useEffect(() => {
    if (cartTotals.itemsCount > 0) {
      setAnimateCart(true);
      const timer = setTimeout(() => setAnimateCart(false), 500);
      return () => clearTimeout(timer);
    }
  }, [cartTotals.itemsCount]);

  // Payment process approved callback
  const handlePaymentApproved = async (
    customerName: string, 
    customerEmail: string, 
    paymentMethod: string, 
    cardBrand: string, 
    cardLast4: string,
    address?: string,
    city?: string,
    country?: string
  ) => {
    // 1. DEDUCT STOCK FROM MASTER PRODUCTS STATE
    const updatedProducts = products.map(product => {
      const cartItem = cart.find(item => item.product.id === product.id);
      if (cartItem) {
        return {
          ...product,
          stock: Math.max(0, product.stock - cartItem.quantity)
        };
      }
      return product;
    });

    setProducts(updatedProducts);

    // 2. CREATE AND SAVE TRANSACTION RECORD
    const newTx: Transaction = {
      id: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }),
      items: cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity
      })),
      total: cartTotals.total,
      customerName,
      customerEmail,
      paymentMethod,
      paymentStatus: 'Aprobada',
      fulfillmentStatus: 'Pendiente',
      cardBrand,
      cardLast4
    };

    setTransactions(prev => [newTx, ...prev]);
    addLog('COMPRA', `Cobro aprobado por $${newTx.total.toFixed(2)} de cliente ${customerName} (${customerEmail}) vía ${paymentMethod}.`, 'cliente', 'success');
    showToast(`¡Pago Aprobado! Gracias por preferirnos ${customerName}.`, 'success');

    // Auto-update user's default shipping details if not yet saved or changed!
    if (currentUser && (address || city || country)) {
      const updatedUser = {
        ...currentUser,
        address: address || currentUser.address,
        city: city || currentUser.city,
        country: country || currentUser.country
      };
      upsertUserToWarmLocals(updatedUser).catch(() => {});
    }

    // Sync to Supabase in background
    if (supabaseCreds.isConfigured) {
      try {
        await insertTransactionToSupabase(newTx);
        // Also update stock for each affected item in Supabase
        for (const item of cart) {
          const matchedProd = updatedProducts.find(p => p.id === item.product.id);
          if (matchedProd) {
            await upsertProductToSupabase(matchedProd);
          }
        }
        addLog('SISTEMA', `Transacción ${newTx.id} y niveles de stock sincronizados en Supabase cloud.`, 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `La compra se guardó localmente, pero falló el volcado a Supabase: ${err?.message || err}`, 'vendedor', 'warn');
      }
    }

    // 3. WIPE CART OUT ON COMPLETION
    setCart([]);
  };

  // Admin callbacks
  const handleAddProduct = async (newProduct: Product) => {
    setProducts(prev => [newProduct, ...prev]);
    addLog('PRODUCTO', `Nuevo producto "${newProduct.name}" (ID: ${newProduct.id}, Stock: ${newProduct.stock}) agregado al almacén.`, currentRole, 'success');

    if (supabaseCreds.isConfigured) {
      try {
        await upsertProductToSupabase(newProduct);
        addLog('SISTEMA', `Producto "${newProduct.name}" registrado en clúster Supabase.`, 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `No se sincronizó "${newProduct.name}" en Supabase: ${err?.message || err}`, 'administrador', 'warn');
      }
    }
  };

  const handleUpdateProduct = async (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    
    // Also update instances in the active cart if they represent the modified product
    setCart(prev => prev.map(item => 
      item.product.id === updatedProduct.id 
        ? { ...item, product: updatedProduct } 
        : item
    ).filter(item => item.product.stock > 0)); // remove from cart if stock becomes 0
    
    addLog('EDICIÓN', `Producto "${updatedProduct.name}" modificado. Unidades: ${updatedProduct.stock}, Precio: $${updatedProduct.price}.`, currentRole, 'info');

    if (supabaseCreds.isConfigured) {
      try {
        await upsertProductToSupabase(updatedProduct);
        addLog('SISTEMA', `Producto "${updatedProduct.name}" actualizado en clúster Supabase.`, 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `No se sincronizó edición en Supabase: ${err?.message || err}`, 'administrador', 'warn');
      }
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const prodName = products.find(p => p.id === productId)?.name || productId;
    setProducts(prev => prev.filter(p => p.id !== productId));
    // also remove from active cart representer
    setCart(prev => prev.filter(item => item.product.id !== productId));
    addLog('BORRADO', `Se eliminó permanentemente el producto "${prodName}" (ID: ${productId}) del catálogo.`, currentRole, 'warn');

    if (supabaseCreds.isConfigured) {
      try {
        await deleteProductFromSupabase(productId);
        addLog('SISTEMA', `Producto "${prodName}" eliminado de clúster Supabase.`, 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `Fallo al eliminar de Supabase: ${err?.message || err}`, 'administrador', 'warn');
      }
    }
  };

  const handleResetDatabase = () => {
    if (confirm('¿Deseas reiniciar la base de datos local? Esto restaurará el catálogo original y borrará el historial de pagos.')) {
      setProducts(INITIAL_PRODUCTS);
      setTransactions([]);
      setCart([]);
      localStorage.removeItem(PRODUCTS_KEY);
      localStorage.removeItem(TRANSACTIONS_KEY);
      addLog('FABRICA', 'Base de datos en caché local restablecida a parámetros iniciales.', 'administrador', 'error');
      showToast('¡Base de datos restablecida con éxito!', 'success');
      
      if (supabaseCreds.isConfigured) {
        addLog('SISTEMA', 'Por seguridad, el reinicio de fábrica solo aplica de forma local. Tu Supabase remoto no se ha visto alterado.', 'administrador', 'info');
      }
    }
  };

  // Advance shipment fulfillment status cycle
  const handleUpdateFulfillmentStatus = async (orderId: string, nextStatus: 'Pendiente' | 'Empacado' | 'Enviado' | 'Entregado') => {
    setTransactions(prev => prev.map(tx => tx.id === orderId ? { ...tx, fulfillmentStatus: nextStatus } : tx));
    addLog('ENVÍO', `Pedido ${orderId} avanzado de fase de entrega a: "${nextStatus}" por operador comercial.`, currentRole, 'info');
    showToast(`Pedido ${orderId} actualizado a: ${nextStatus}`, 'success');

    if (supabaseCreds.isConfigured) {
      try {
        await updateTransactionFulfillmentToSupabase(orderId, nextStatus);
        addLog('SISTEMA', `Estado de entrega para ${orderId} actualizado en Supabase cloud.`, 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `Fallo al sincronizar estado de entrega en Supabase: ${err?.message || err}`, 'administrador', 'warn');
      }
    }
  };

  // Perform bulk warehouse action
  const handleBulkAction = async (actionType: 'addStock' | 'applyDiscount' | 'applyInflation') => {
    let logMessage = '';
    let toastMessage = '';
    let toastType: 'success' | 'warn' = 'success';
    
    let updated: Product[] = [];
    if (actionType === 'addStock') {
      updated = products.map(p => ({
        ...p,
        stock: p.stock + 10,
        initialStock: (p.initialStock || 25) + 10
      }));
      logMessage = 'Abastecimiento masivo completado. Se añadieron +10 unidades de stock a todos los productos del catálogo.';
      toastMessage = '¡Reabastecimiento masivo completado! +10 unidades a todo el almacén.';
    } else if (actionType === 'applyDiscount') {
      updated = products.map(p => ({
        ...p,
        price: parseFloat(Math.max(1, p.price * 0.85).toFixed(2))
      }));
      logMessage = 'Modo de descuento en lote activado. Se aplicó reducción del -15% sobre todo el catálogo.';
      toastMessage = '¡Descuento masivo del -15% aplicado a todos los precios!';
      toastType = 'warn';
    } else if (actionType === 'applyInflation') {
      updated = products.map(p => ({
        ...p,
        price: parseFloat((p.price * 1.05).toFixed(2))
      }));
      logMessage = 'Ajuste de inflación del +5% aplicado a tarifas globales del catálogo activo.';
      toastMessage = '¡Precios ajustados por inflación (+5%) en todo el catálogo!';
      toastType = 'warn';
    }

    setProducts(updated);
    addLog('LOTE', logMessage, 'administrador', toastType);
    showToast(toastMessage, toastType);

    if (supabaseCreds.isConfigured && updated.length > 0) {
      try {
        addLog('SISTEMA', 'Sincronizando lote masivo en Supabase cloud...', 'administrador', 'info');
        for (const prod of updated) {
          await upsertProductToSupabase(prod);
        }
        addLog('SISTEMA', 'Actualizaciones por lote guardadas exitosamente en Supabase.', 'administrador', 'success');
      } catch (err: any) {
        addLog('ERROR_DB', `La acción por lote falló al sincronizar en Supabase: ${err?.message || err}`, 'administrador', 'warn');
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="app-wrapper">
      
      {/* HEADER NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 transition-all duration-150 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            
            {/* BRAND LOGO */}
            <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setView('store')}>
              <div className="h-10 w-10 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-sm">
                <span>S</span>
              </div>
              <div>
                <h1 className="text-lg font-bold font-display tracking-tight text-slate-800 leading-none">
                  Sinergix
                </h1>
                <span className="text-[10px] text-indigo-600 font-bold tracking-widest uppercase mt-0.5 block font-sans">
                  Ecosistema de Comercio
                </span>
              </div>
            </div>

            {/* MAIN NAVIGATION TAB SWITCHERS */}
            <nav className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                id="view-store-nav"
                onClick={() => { setView('store'); setIsCartOpen(false); }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  view === 'store' || view === 'checkout'
                    ? 'bg-indigo-50 text-indigo-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Catálogo
              </button>

              {currentUser && currentRole === 'cliente' && (
                <button
                  type="button"
                  id="view-client-orders-nav"
                  onClick={() => { setView('client-orders'); setIsCartOpen(false); }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    view === 'client-orders'
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Mis Pedidos ({transactions.filter(t => t.customerEmail === currentUser.email).length})</span>
                </button>
              )}

              {currentUser && (currentRole === 'vendedor' || currentRole === 'administrador') && (
                <button
                  type="button"
                  id="view-admin-nav"
                  onClick={() => { setView('admin'); setIsCartOpen(false); }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    view === 'admin'
                      ? 'bg-indigo-50 text-indigo-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>{currentRole === 'administrador' ? 'Consola Admin' : 'Consola Ventas'}</span>
                </button>
              )}
            </nav>

            {/* SHOPPING CART INDICATOR BUTTON & USER ROLE BRAND DROPDOWN */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              
              {/* INTERACTIVE ROLE PROFILE SELECTOR */}
              {currentUser ? (
                <div className="relative" id="role-selector-container">
                  <button
                    type="button"
                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition-all text-left cursor-pointer focus:outline-none shrink-0"
                  >
                    <div className={`h-7 w-7 rounded-lg ${activeProfile.color} text-white font-black text-xs flex items-center justify-center shadow-xs uppercase font-sans`}>
                      {activeProfile.avatar}
                    </div>
                    <div className="hidden md:block select-none leading-none">
                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{activeProfile.title}</p>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">{activeProfile.name}</p>
                    </div>
                    <ChevronRight className={`h-3.5 w-3.5 text-slate-400 transition-transform hidden sm:block ${isProfileMenuOpen ? 'rotate-90' : 'rotate-0'}`} />
                  </button>

                  <AnimatePresence>
                    {isProfileMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 focus:outline-none flex flex-col whitespace-nowrap"
                        >
                          <div className="p-3.5 border-b border-slate-100 flex flex-col items-center text-center">
                            <div className={`h-10 w-10 rounded-xl ${activeProfile.color} text-white font-extrabold text-xs flex items-center justify-center uppercase shadow-xs`}>
                              {activeProfile.avatar}
                            </div>
                            <h4 className="font-bold text-slate-805 mt-2.5 text-xs truncate max-w-full">{activeProfile.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-0.5 font-mono select-all truncate max-w-full">{activeProfile.email}</p>
                            <span className={`mt-2.5 px-2 py-0.5 text-[8.5px] font-black uppercase border rounded-md tracking-wider ${
                              currentRole === 'administrador' ? 'bg-violet-50 text-violet-700 border-violet-200' :
                              currentRole === 'vendedor' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}>
                              {activeProfile.title}
                            </span>
                          </div>

                          <div className="p-1 space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setView('profile');
                                setIsProfileMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-xs font-bold text-slate-750 hover:bg-slate-50 border border-transparent hover:border-slate-100 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                            >
                              <UserIcon className="h-3.5 w-3.5 text-indigo-600" />
                              <span>Mi Cuenta / Configuración</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCurrentUser(null);
                                localStorage.removeItem('ecom_current_user');
                                localStorage.removeItem('ecom_cart');
                                setCart([]);
                                setIsProfileMenuOpen(false);
                                setView('store');
                                addLog('SESIÓN', 'Sesión cerrada por el usuario activo.', 'cliente', 'info');
                                showToast('Sesión de usuario finalizada correctamente', 'info');
                              }}
                              className="w-full text-left px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-all flex items-center gap-2 cursor-pointer animate-none"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Cerrar Sesión</span>
                            </button>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setAuthError('');
                      setIsAuthModalOpen(true);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer hover:bg-slate-50"
                  >
                    Ingresar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setAuthError('');
                      setIsAuthModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer hover:scale-[1.02]"
                  >
                    Registrar
                  </button>
                </div>
              )}

              {/* Floating Cart Indicator */}
              <motion.button
                type="button"
                id="cart-indicator-btn"
                onClick={() => setIsCartOpen(!isCartOpen)}
                animate={animateCart ? { scale: [1, 1.25, 0.95, 1.05, 1] } : { scale: 1 }}
                transition={{
                  duration: animateCart ? 0.45 : 0.2,
                  ease: animateCart ? "easeInOut" : [0.4, 0, 0.2, 1]
                }}
                className={`p-2.5 rounded-xl border transition-all flex items-center justify-center relative cursor-pointer shrink-0 ${
                  cartTotals.itemsCount > 0 
                  ? 'bg-indigo-600 text-white border-transparent shadow-sm hover:bg-indigo-700'
                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ShoppingCart className="h-5 w-5" />
                {cartTotals.itemsCount > 0 && (
                  <motion.span 
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 15 }}
                    className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full h-5 w-5 flex items-center justify-center ring-2 ring-white"
                  >
                    {cartTotals.itemsCount}
                  </motion.span>
                )}
              </motion.button>
            </div>

          </div>
        </div>
      </header>

      {/* PROMO BRAND ANNOUNCEMENT TICKER */}
      <div className="bg-slate-900 py-1.5 text-center text-xs text-slate-200 px-4 font-medium flex items-center justify-center gap-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.1),transparent_60%)]"></div>
        <p className="relative flex items-center gap-1.5 font-sans justify-center">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          <span>🚀 ¡Envío gratis por compras superiores a $150! Código de descuento: <strong className="text-white tracking-wider">SINERGIX150</strong></span>
        </p>
      </div>

      {/* PRIMARY VIEWS LAYOUT CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8" id="primary-main-container">
        
        <AnimatePresence mode="wait">
          
          {/* CATALOGUE VIEW */}
          {view === 'store' && (
            <motion.div
              key="store-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <ProductCatalog
                products={products}
                categories={categories}
                onAddToCart={handleAddToCartWithAnimation}
                cartItemsCount={getProductCartCount}
              />
            </motion.div>
          )}

          {/* ADMIN/SELLER INVENTORY MANAGER VIEW */}
          {view === 'admin' && (
            <motion.div
              key="admin-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <InventoryManager
                products={products}
                categories={categories}
                transactions={transactions}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onResetDatabase={handleResetDatabase}
                currentRole={currentRole}
                onUpdateFulfillmentStatus={handleUpdateFulfillmentStatus}
                onBulkAction={handleBulkAction}
                logs={logs}
                isSupabaseConfigured={supabaseCreds.isConfigured}
                supabaseUrlUsed={supabaseCreds.url}
                supabaseKeyUsed={supabaseCreds.key}
                supabaseTableStatus={supabaseTableStatus}
                supabaseErrorMessage={supabaseErrorMessage}
                onSaveSupabaseCredentials={handleSaveSupabaseCredentials}
                onClearSupabaseCredentials={handleClearSupabaseCredentials}
                onSeedInitialProductsToSupabase={handleSeedInitialProductsToSupabase}
                onSeedInitialTransactionsToSupabase={handleSeedInitialTransactionsToSupabase}
                onForceFetchSupabase={handleForceFetchSupabase}
              />
            </motion.div>
          )}

          {/* SECURED CHECKOUT TERMINAL */}
          {view === 'checkout' && (
            <motion.div
              key="checkout-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <PaymentGateway
                cart={cart}
                products={products}
                onPaymentSuccess={handlePaymentApproved}
                onCancel={() => setView('store')}
                activeUser={currentUser}
              />
            </motion.div>
          )}

          {/* CLIENT ORDERS VIEW ("MIS PEDIDOS") */}
          {currentUser && currentRole === 'cliente' && view === ('client-orders' as any) && (
            <motion.div
              key="client-orders-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 max-w-4xl mx-auto font-sans"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-950 font-display flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-indigo-650" />
                    Mis Pedidos y Envíos
                  </h2>
                  <p className="text-xs text-slate-550 mt-1">
                    Historial de compras y seguimiento de envíos en tiempo real para <strong className="text-slate-800">{currentUser.email}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('store')}
                  className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-center"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>Volver al Catálogo</span>
                </button>
              </div>

              {transactions.filter(t => t.customerEmail === currentUser.email).length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4 shadow-xs">
                  <div className="h-12 w-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 text-slate-400 mx-auto">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-800">No tienes pedidos registrados todavía</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Explora nuestro catálogo, añade auriculares, mesas o artículos inteligentes, completa la pasarela de pagos con tu tarjeta demo ¡y haz tu primer pedido!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('store')}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Ver Catálogo Comercial
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {transactions
                    .filter(t => t.customerEmail === currentUser.email)
                    .map((tx) => {
                      // Cycle details
                      const steps = ['Pendiente', 'Empacado', 'Enviado', 'Entregado'];
                      const currentStepIdx = steps.indexOf(tx.fulfillmentStatus || 'Pendiente');
                      
                      return (
                        <div key={tx.id} className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
                          {/* Inner Header */}
                          <div className="p-5 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-indigo-600 font-mono select-all uppercase">Pedido ID: {tx.id}</span>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                                  tx.fulfillmentStatus === 'Entregado' ? 'bg-green-50 text-green-705 border-green-200' :
                                  tx.fulfillmentStatus === 'Enviado' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                  tx.fulfillmentStatus === 'Empacado' ? 'bg-sky-50 text-sky-700 border-sky-200' :
                                  'bg-amber-50 text-amber-700 border-amber-200'
                                }`}>
                                  {tx.fulfillmentStatus || 'Pendiente'}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Registrado el {tx.date}</p>
                            </div>
                            <div className="sm:text-right">
                              <p className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider">Monto Cobrado</p>
                              <p className="text-sm font-black text-slate-800 font-mono">${tx.total.toFixed(2)}</p>
                            </div>
                          </div>

                          {/* Tracker Timeline */}
                          <div className="p-6 border-b border-slate-100 bg-white">
                            <p className="text-xs font-bold text-slate-800 mb-6">Estado del Envío en Tiempo Real:</p>
                            <div className="grid grid-cols-4 gap-2 relative">
                              {/* Horizontal bar */}
                              <div className="absolute top-2.5 left-6 right-6 h-0.5 bg-slate-100 -z-0" />
                              <div 
                                className="absolute top-2.5 left-6 h-0.5 bg-indigo-605 -z-0 transition-all duration-700" 
                                style={{ width: `${(currentStepIdx / 3) * 100}%` }}
                              />

                              {/* Step 1 */}
                              <div className="flex flex-col items-center text-center relative z-10 text-xs">
                                <div className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] border transition-all ${
                                  currentStepIdx >= 0 ? 'bg-indigo-600 text-white border-transparent' : 'bg-white text-slate-400 border-slate-200'
                                }`}>
                                  1
                                </div>
                                <span className="font-bold text-slate-700 mt-2 text-[10px] hidden sm:inline">Recibido</span>
                              </div>

                              {/* Step 2 */}
                              <div className="flex flex-col items-center text-center relative z-10 text-xs">
                                <div className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] border transition-all ${
                                  currentStepIdx >= 1 ? 'bg-indigo-600 text-white border-transparent' : 'bg-white text-slate-400 border-slate-200'
                                }`}>
                                  2
                                </div>
                                <span className="font-bold text-slate-700 mt-2 text-[10px] hidden sm:inline">Logística</span>
                              </div>

                              {/* Step 3 */}
                              <div className="flex flex-col items-center text-center relative z-10 text-xs">
                                <div className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] border transition-all ${
                                  currentStepIdx >= 2 ? 'bg-indigo-600 text-white border-transparent' : 'bg-white text-slate-400 border-slate-200'
                                }`}>
                                  3
                                </div>
                                <span className="font-bold text-slate-700 mt-2 text-[10px] hidden sm:inline font-sans">En Camino</span>
                              </div>

                              {/* Step 4 */}
                              <div className="flex flex-col items-center text-center relative z-10 text-xs">
                                <div className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] border transition-all ${
                                  currentStepIdx >= 3 ? 'bg-indigo-600 text-white border-transparent' : 'bg-white text-slate-400 border-slate-200'
                                }`}>
                                  4
                                </div>
                                <span className="font-bold text-slate-700 mt-2 text-[10px] hidden sm:inline">Entregado</span>
                              </div>
                            </div>

                            {/* Message Banner for Step */}
                            <div className="mt-5 p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-start gap-2.5 text-xs text-indigo-905">
                              <Truck className="h-4 w-4 text-indigo-650 shrink-0 mt-0.5 animate-pulse" />
                              <div className="space-y-0.5">
                                <p className="font-bold text-indigo-950">
                                  {tx.fulfillmentStatus === 'Entregado' ? '¡Paquete Entregado con éxito!' :
                                   tx.fulfillmentStatus === 'Enviado' ? 'Paquete Despachado (En Ruta) :' :
                                   tx.fulfillmentStatus === 'Empacado' ? 'Paquete Listo para Recolección :' :
                                   'Preparando Paquete de Envío :'}
                                </p>
                                <p className="text-indigo-850/90 leading-relaxed">
                                  {tx.fulfillmentStatus === 'Entregado' ? 'Tu compra ya fue entregada en tu dirección de residencia.' :
                                   tx.fulfillmentStatus === 'Enviado' ? 'Tu paquete va en ruta hacia la aduana regional.' :
                                   tx.fulfillmentStatus === 'Empacado' ? 'El almacén completó el embalaje de protección. El transportista pasará pronto.' :
                                   'Tu pago fue verificado. El departamento de operaciones está empacando tus artículos.'}
                                </p>
                                <p className="text-[10px] text-indigo-655 pt-1.5 font-extrabold flex items-center gap-1">
                                  <span>💡 Truco del simulador:</span>
                                  <span>Alterna arriba al rol "Vendedor" o "Administrador" e interactúa con el flujo del pedido para verlo progresar aquí.</span>
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Items list */}
                          <div className="p-5 space-y-3 bg-white text-xs border-t border-slate-50">
                            <span className="font-bold text-slate-400 uppercase tracking-wide text-[9px]">Artículos incluidos</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700 pt-1">
                              {tx.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                                  <span className="font-semibold text-slate-800">{item.name}</span>
                                  <span className="font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500 font-bold">
                                    Cant: <strong className="text-slate-800">{item.quantity}</strong>
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </motion.div>
          )}

          {/* CLIENT MY ACCOUNT / PROFILE VIEW */}
          {currentUser && view === 'profile' && (
            <motion.div
              key="profile-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 max-w-4xl mx-auto font-sans"
            >
              {/* Back navigation */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setView('store')}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Volver a la Tienda</span>
                </button>
                <div className="text-xs text-slate-500 font-mono">
                  ID de Usuario: <span className="font-bold text-slate-700">{currentUser.id}</span>
                </div>
              </div>

              {/* Title Header banner */}
              <div className="relative bg-slate-900 overflow-hidden rounded-3xl p-6 md:p-8 text-white border border-slate-800 shadow-lg">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.18),transparent_50%)]"></div>
                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full border-2 border-indigo-400 bg-slate-800 flex items-center justify-center text-2xl" style={{ borderColor: currentUser.color || '#6366f1' }}>
                      {currentUser.avatar || '👤'}
                    </div>
                    <div className="text-left">
                      <h2 className="text-2xl font-black tracking-tight font-display flex items-center gap-2">
                        Configuración de Mi Cuenta
                      </h2>
                      <p className="text-xs text-indigo-200 mt-1">
                        Modifica tu información, administra tus métodos de pago, direcciones de envío, o elimina tu cuenta.
                      </p>
                    </div>
                  </div>
                  <span className={`px-3.5 py-1 text-xs font-black uppercase tracking-wider rounded-xl ${
                    currentRole === 'administrador' ? 'bg-violet-600 text-white' :
                    currentRole === 'vendedor' ? 'bg-emerald-600 text-white' :
                    'bg-indigo-600 text-white'
                  }`}>
                    {currentRole}
                  </span>
                </div>
              </div>

              {/* Layout splits */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 1. INFORMACIÓN PERSONAL */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs text-left">
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 border-b border-zinc-100 pb-2">
                    <UserIcon className="h-4 w-4 text-indigo-600" />
                    Detalles Personales
                  </h3>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const nameInput = form.elements.namedItem('usr_name') as HTMLInputElement;
                      const pwdInput = form.elements.namedItem('usr_pwd') as HTMLInputElement;
                      
                      const updated = {
                        ...currentUser,
                        name: nameInput.value,
                        password: pwdInput.value
                      };
                      
                      try {
                        await upsertUserToWarmLocals(updated);
                        setCurrentUser(updated);
                        setUsersDb(prev => prev.map(u => u.id === updated.id ? updated : u));
                        showToast('Detalles de perfil actualizados', 'success');
                        addLog('USUARIO_MODIFICADO', `Usuario ${updated.email} actualizó su nombre/clave`, currentRole as any);
                      } catch (err: any) {
                        showToast(`Sincronización incompleta: ${err.message || err}`, 'warn');
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Nombre Completo *</label>
                      <input
                        name="usr_name"
                        type="text"
                        defaultValue={currentUser.name}
                        required
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50 text-slate-800"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Correo Electrónico (No modificable)</label>
                      <input
                        type="email"
                        value={currentUser.email}
                        disabled
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Nueva Contraseña *</label>
                      <input
                        name="usr_pwd"
                        type="password"
                        defaultValue={currentUser.password}
                        required
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50 text-slate-800"
                      />
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <CheckCircle className="h-4 w-4" />
                        <span>Guardar Cambios</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* 2. DIRECCIONES DE ENVÍO */}
                <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs text-left">
                  <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 border-b border-zinc-100 pb-2">
                    <MapPin className="h-4 w-4 text-emerald-600" />
                    Dirección de Despacho Principal
                  </h3>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const addrVal = (form.elements.namedItem('usr_addr') as HTMLInputElement).value;
                      const cityVal = (form.elements.namedItem('usr_city') as HTMLInputElement).value;
                      const countryVal = (form.elements.namedItem('usr_country') as HTMLInputElement).value;

                      const updated = {
                        ...currentUser,
                        address: addrVal,
                        city: cityVal,
                        country: countryVal
                      };

                      try {
                        await upsertUserToWarmLocals(updated);
                        setCurrentUser(updated);
                        setUsersDb(prev => prev.map(u => u.id === updated.id ? updated : u));
                        showToast('Dirección de despacho registrada con éxito', 'success');
                        addLog('USUARIO_MODIFICADO', `Usuario ${updated.email} actualizó sus datos de entrega.`, currentRole as any);
                      } catch (err: any) {
                        showToast(`Sincronización de base de datos incompleta: ${err.message || err}`, 'warn');
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Dirección Residencial / Oficina *</label>
                      <input
                        name="usr_addr"
                        type="text"
                        placeholder="Calle 123 #45-67, Edificios, Apto o Apartamentos"
                        defaultValue={currentUser.address || ''}
                        required
                        className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50 text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Ciudad *</label>
                        <input
                          name="usr_city"
                          type="text"
                          placeholder="Ej. Bogotá"
                          defaultValue={currentUser.city || ''}
                          required
                          className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50 text-slate-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">País *</label>
                        <input
                          name="usr_country"
                          type="text"
                          placeholder="Ej. Colombia"
                          defaultValue={currentUser.country || ''}
                          required
                          className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50 text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <CheckCircle className="h-4 w-4" />
                        <span>Guardar Dirección</span>
                      </button>
                    </div>
                  </form>
                </div>

              </div>

              {/* 3. MÉTODOS DE PAGO */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs text-left">
                <h3 className="font-extrabold text-slate-800 text-sm tracking-wide uppercase flex items-center gap-2 border-b border-zinc-100 pb-2">
                  <CreditCard className="h-4 w-4 text-indigo-600" />
                  Tarjetas y Métodos de Pago Guardados
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* List existing cards */}
                  <div className="md:col-span-2 space-y-3">
                    {(!currentUser.paymentMethods || currentUser.paymentMethods.length === 0) ? (
                      <div className="h-full min-h-[140px] rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center p-4 text-center">
                        <CreditCard className="h-8 w-8 text-slate-350 animate-bounce" />
                        <p className="text-xs font-bold text-slate-600 mt-2">No tienes tarjetas de crédito guardadas</p>
                        <p className="text-[10.5px] text-slate-400 mt-1">Registra una nueva tarjeta a la derecha para usarla en el checkout.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currentUser.paymentMethods.map(pm => (
                          <div
                            key={pm.id}
                            className="bg-slate-950 text-white rounded-2xl p-4 border border-slate-800 relative flex flex-col justify-between min-h-[125px] shadow-sm font-mono overflow-hidden"
                          >
                            <div className="absolute right-3.5 top-3">
                              <button
                                type="button"
                                title="Eliminar método de pago"
                                onClick={async () => {
                                  const updatedpm = (currentUser.paymentMethods || []).filter(p => p.id !== pm.id);
                                  const updated = {
                                    ...currentUser,
                                    paymentMethods: updatedpm
                                  };
                                  try {
                                    await upsertUserToWarmLocals(updated);
                                    setCurrentUser(updated);
                                    setUsersDb(prev => prev.map(u => u.id === updated.id ? updated : u));
                                    showToast('Método de pago removido correctamente', 'success');
                                  } catch (err: any) {
                                    showToast('Sincronización de tarjeta incompleta: ' + err.message, 'warn');
                                  }
                                }}
                                className="p-1 bg-white/10 hover:bg-rose-600 text-white rounded-lg transition-all cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-[10px] font-black uppercase tracking-widest text-zinc-400 text-left">
                              {pm.brand || 'Card'}
                            </div>

                            <p className="text-sm font-bold tracking-widest mt-4 text-left">
                              •••• •••• •••• {pm.last4}
                            </p>

                            <div className="flex justify-between items-end mt-4">
                              <div className="truncate pr-4 max-w-[140px] text-left">
                                <span className="text-[8px] uppercase tracking-wider block text-zinc-400">Titular</span>
                                <span className="text-[10px] uppercase font-bold truncate block">{pm.nameOnCard}</span>
                              </div>
                              <div className="shrink-0 text-right">
                                <span className="text-[8px] uppercase tracking-wider block text-zinc-400">Expira</span>
                                <span className="text-[10px] font-bold block">{pm.expiryDate || '12/28'}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add card form */}
                  <div className="border border-slate-200 bg-slate-50/50 p-4 rounded-2xl">
                    <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-600 mb-3 block text-left">Registrar Tarjeta de Crédito</h4>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const cNumber = form.elements.namedItem('card_no') as HTMLInputElement;
                        const cName = form.elements.namedItem('card_name') as HTMLInputElement;
                        const cExp = form.elements.namedItem('card_exp') as HTMLInputElement;

                        const rawNumber = cNumber.value.replace(/\D/g, '');
                        if (rawNumber.length < 15) {
                          showToast('Número de tarjeta inválido', 'warn');
                          return;
                        }

                        const brand = rawNumber.startsWith('4') ? 'Visa' : rawNumber.startsWith('5') ? 'Mastercard' : 'American Express';
                        const newPM = {
                          id: `PM-${Math.floor(100000 + Math.random() * 900000)}`,
                          type: 'card' as const,
                          brand,
                          last4: rawNumber.slice(-4),
                          nameOnCard: cName.value,
                          expiryDate: cExp.value
                        };

                        const updated = {
                          ...currentUser,
                          paymentMethods: [...(currentUser.paymentMethods || []), newPM]
                        };

                        try {
                          await upsertUserToWarmLocals(updated);
                          setCurrentUser(updated);
                          setUsersDb(prev => prev.map(u => u.id === updated.id ? updated : u));
                          showToast('Nueva tarjeta registrada exitosamente', 'success');
                          form.reset();
                        } catch (err: any) {
                          showToast('Error al asociar tarjeta: ' + err.message, 'warn');
                        }
                      }}
                      className="space-y-3"
                    >
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-500 block text-left">Número de Tarjeta *</label>
                        <input
                          name="card_no"
                          type="text"
                          required
                          placeholder="4000 1234 5678 9010"
                          maxLength={19}
                          className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-500 block text-left">Titular de Tarjeta *</label>
                        <input
                          name="card_name"
                          type="text"
                          required
                          placeholder="Nombre Impreso"
                          className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-500 block text-left font-sans">Expira (MM/YY) *</label>
                        <input
                          name="card_exp"
                          type="text"
                          required
                          placeholder="MM/YY"
                          maxLength={5}
                          className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs font-sans"
                      >
                        Asociar Tarjeta
                      </button>
                    </form>
                  </div>

                </div>
              </div>

              {/* 4. DANGER ZONE: ACCOUNT DELETION */}
              <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 text-left space-y-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-rose-500 text-white rounded-2xl shrink-0 mt-0.5">
                      <UserX className="h-6 w-6" />
                    </div>
                    <div className="space-y-1 grow text-left">
                      <h3 className="font-extrabold text-rose-950 text-sm tracking-wide uppercase">
                        Zona de Peligro: Eliminar Cuenta Permanentemente
                      </h3>
                      <p className="text-[11.5px] leading-relaxed text-rose-800">
                        Al presionar este botón, tu cuenta, perfil, métodos de pago vinculados y datos personales de Sinergix serán **completamente purgados** de nuestra base de datos remota SQL. Esta acción es definitiva y no puede ser deshecha.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const confirmDeletion = window.confirm(
                        "🛑 ATENCIÓN: ¿Estás totalmente seguro de que deseas eliminar tu cuenta permanentemente?\n" +
                        "Perderás el acceso a tu casillero de inmediato."
                      );
                      if (!confirmDeletion) return;
                      
                      try {
                        await deleteUserFromSupabase(currentUser.id);
                        setUsersDb(prev => prev.filter(u => u.id !== currentUser.id));
                        setCurrentUser(null);
                        localStorage.removeItem('ecom_current_user');
                        setView('store');
                        addLog('ELIMINAR_CUENTA', `El usuario ${currentUser.email} ha eliminado su perfil permanentemente de la plataforma.`, 'cliente', 'warn');
                        showToast('Tu cuenta Sinergix ha sido eliminada permanentemente y de manera segura.', 'info');
                      } catch (err: any) {
                        showToast('Fallo al purgar cuenta: ' + err.message, 'warn');
                      }
                    }}
                    className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs tracking-wide rounded-xl uppercase transition-all shadow-md shadow-rose-600/10 hover:shadow-rose-600/20 shrink-0 cursor-pointer w-full md:w-auto text-center"
                  >
                    Eliminar Cuenta
                  </button>
                </div>
              </div>

            </motion.div>
          )}

        </AnimatePresence>

      </main>

      {/* Floating System Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl shadow-xl flex items-center gap-3 border bg-white max-w-sm font-sans"
          >
            <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
              toast.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 animate-pulse' :
              toast.type === 'warn' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
              'bg-indigo-50 text-indigo-600 border border-indigo-100'
            }`}>
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="text-xs font-bold text-slate-800 leading-snug">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-16 text-center text-xs text-slate-400 font-sans">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 Sinergix. Todos los derechos reservados.</p>
          <div className="flex gap-4 items-center">
            <span className="font-semibold text-slate-500">andresksa369@gmail.com</span>
            <span className="h-4 w-px bg-slate-200"></span>
            <span className="flex items-center gap-1.5 text-emerald-600 font-bold uppercase tracking-wider text-[10px]">
              <Lock className="h-3.5 w-3.5" /> Pago Encriptado
            </span>
          </div>
        </div>
      </footer>

      {/* CLIENT CART SLIDING DRAWER DIALOG */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden" id="cart-drawer-overlay">
            {/* Backdrop click to close */}
            <div 
              className="absolute inset-0 bg-slate-950/45 backdrop-blur-md transition-opacity" 
              onClick={() => setIsCartOpen(false)}
            />

            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="pointer-events-auto h-full w-screen max-w-md bg-white/90 backdrop-blur-xl border-l border-white/20 flex flex-col shadow-2xl"
                id="cart-drawer-body"
              >
                {/* Header of Drawer */}
                <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 bg-indigo-50 border border-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                      <ShoppingCart className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-base font-display">Tu Carrito de Compra</h3>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg shrink-0 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Main list scroll area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-3.5">
                      <div className="h-14 w-14 bg-slate-50 border border-slate-200 rounded-full flex items-center justify-center text-slate-300">
                        <ShoppingCart className="h-6.5 w-6.5" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">Tu carrito está completamente vacío</p>
                        <p className="text-xs text-slate-400 mt-1">Explora productos en el catálogo y agrégalos para verlos aquí.</p>
                      </div>
                      <button
                        onClick={() => setIsCartOpen(false)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-bold"
                      >
                        Continuar explorando
                      </button>
                    </div>
                  ) : (
                    cart.map((item) => {
                      const availItemStock = item.product.stock;

                      return (
                        <div key={item.product.id} className="flex gap-4 p-3.5 bg-slate-50/50 border border-slate-100 rounded-2xl relative group hover:border-slate-200 hover:bg-slate-50 transition-all">
                          <img
                             src={item.product.image}
                             alt={item.product.name}
                             referrerPolicy="no-referrer"
                             className="h-16 w-16 object-cover rounded-xl bg-slate-50 shrink-0 border border-slate-150"
                          />
                          
                          <div className="flex-1 flex flex-col justify-between space-y-1.5 min-w-0 pr-7">
                            <div>
                              <h4 className="font-semibold text-slate-900 text-xs truncate" title={item.product.name}>
                                {item.product.name}
                              </h4>
                              <p className="text-[10px] text-slate-400 uppercase font-mono mt-0.5">
                                ${item.product.price.toFixed(2)} unit.
                              </p>
                            </div>

                            <div className="flex justify-between items-center">
                              {/* Quantity controls */}
                              <div className="flex items-center gap-1.5 border border-slate-200 bg-white rounded-lg p-0.5">
                                <button
                                  onClick={() => handleRemoveFromCart(item.product.id)}
                                  className="p-1 hover:bg-slate-105 hover:bg-slate-50 rounded text-slate-500 shrink-0 cursor-pointer"
                                  title="Quitar uno"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="font-mono text-xs text-slate-800 font-bold px-1 min-w-[14px] text-center">
                                  {item.quantity}
                                </span>
                                <button
                                  disabled={item.quantity >= availItemStock}
                                  onClick={() => handleAddToCart(item.product.id ? item.product : item.product)}
                                  className="p-1 hover:bg-slate-105 hover:bg-slate-50 rounded text-slate-500 shrink-0 disabled:text-slate-300 disabled:hover:bg-transparent cursor-pointer"
                                  title="Agregar uno"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              {/* Price */}
                              <span className="font-mono font-bold text-xs text-indigo-600">
                                ${(item.product.price * item.quantity).toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {/* Quick delete button */}
                          <button
                            onClick={() => handleRemoveFromCart(item.product.id, true)}
                            className="absolute top-2.5 right-2.5 p-1 text-slate-300 hover:text-rose-500 rounded-md transition-colors cursor-pointer"
                            title="Quitar este artículo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}

                  {cart.length > 0 && (() => {
                    const cartProductIds = cart.map(item => item.product.id);
                    const cartAccs = products.filter(p => 
                      p.isAccessory && 
                      p.compatibleWith?.some(parentId => cartProductIds.includes(parentId)) && 
                      !cartProductIds.includes(p.id)
                    );
                    if (cartAccs.length === 0) return null;
                    return (
                      <div className="mt-6 pt-5 border-t border-slate-200 space-y-3 sm:pb-2">
                        <div className="flex justify-between items-center">
                          <h4 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-display">
                            <span>⚡ Completa tu ecosistema</span>
                          </h4>
                          <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider scale-90">Recomendado</span>
                        </div>
                        <div className="space-y-2.5 animate-fade-in">
                          {cartAccs.slice(0, 2).map(acc => (
                            <div key={acc.id} className="bg-slate-50/70 border border-slate-200 p-2.5 rounded-2xl flex items-center justify-between gap-3 shadow-3xs hover:border-indigo-200 hover:bg-white transition-all">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={acc.image}
                                  alt={acc.name}
                                  className="h-9 w-9 object-cover rounded-xl border border-slate-100 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="min-w-0">
                                  <h5 className="text-[11px] font-bold text-slate-800 truncate" title={acc.name}>{acc.name}</h5>
                                  <p className="text-[9.5px] text-slate-400 font-medium truncate max-w-[155px]">{acc.description}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10.5px] font-mono font-bold text-indigo-600">${acc.price.toFixed(2)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(acc)}
                                  className="p-1 px-2.5 bg-indigo-650 hover:bg-indigo-700 text-white text-[9.5px] font-extrabold rounded-lg cursor-pointer shrink-0 transition-colors"
                                >
                                  + Añadir
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Subtotals and Checkout bottom footer */}
                {cart.length > 0 && (
                  <div className="p-6 border-t border-slate-200 space-y-4 bg-slate-50/70">
                    <div className="space-y-2 text-xs text-slate-500">
                      <div className="flex justify-between">
                        <span>Subtotal de artículos</span>
                        <span className="font-mono text-slate-705">${cartTotals.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Impuesto regulado (IVA 16%)</span>
                        <span className="font-mono text-slate-705">${cartTotals.tax.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-3 mt-1.5 text-sm font-display">
                        <span>Total de Compra</span>
                        <span className="font-mono text-indigo-600 text-base font-extrabold">
                          ${cartTotals.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                       <button
                         onClick={() => {
                           if (!currentUser) {
                             setAuthTab('login');
                             setAuthError('');
                             setIsAuthModalOpen(true);
                             showToast('Por favor, inicia sesión para completar tu compra.', 'info');
                             return;
                           }
                           setView('checkout');
                           setIsCartOpen(false);
                         }}
                         className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
                       >
                        <Lock className="h-3.5 w-3.5 text-indigo-100" />
                        <span>Continuar al Pago Seguro</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>

                      <button
                        onClick={handleClearCart}
                        className="w-full py-2 text-center text-[10px] text-slate-400 hover:text-rose-500 hover:underline transition-colors font-semibold cursor-pointer"
                      >
                        Vaciar Carrito de Compras
                      </button>
                    </div>

                    <div className="flex justify-center items-center gap-1.5 text-[9px] text-slate-400 font-sans">
                      <Truck className="h-3.5 w-3.5 text-emerald-500" />
                      <span>¡Envío garantizado en menos de 24 horas!</span>
                    </div>
                  </div>
                )}

              </motion.div>
            </div>

          </div>
        )}
      </AnimatePresence>

      {/* AUTHENTICATION OVERLAY DIALOG MODAL */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAuthModalOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-md cursor-pointer"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="bg-white/90 backdrop-blur-xl border border-white/20 rounded-3xl w-full max-w-md shadow-2xl relative z-10 overflow-hidden font-sans"
            >
              {/* Decorative top header gradient */}
              <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500" />

              <div className="p-6 sm:p-8">
                {/* Header with Close */}
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 font-display">
                      {authTab === 'login' ? 'Bienvenido a Sinergix' : 'Crea tu Cuenta'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {authTab === 'login' ? 'Gestiona tus compras y accede a consolas' : 'Regístrate por primera vez en nuestra plataforma'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Tab Switcher Buttons */}
                <div className="grid grid-cols-2 p-1.5 bg-slate-50 border border-slate-100 rounded-2xl mb-6">
                  <button
                    type="button"
                    onClick={() => { setAuthTab('login'); setAuthError(''); }}
                    className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      authTab === 'login' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    <LogInIcon className="h-3.5 w-3.5" />
                    <span>Ingresar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthTab('register'); setAuthError(''); }}
                    className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      authTab === 'register' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    <UserPlusIcon className="h-3.5 w-3.5" />
                    <span>Registrarse</span>
                  </button>
                </div>

                {/* Validation Error Banner */}
                {authError && (
                  <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-750 text-xs flex items-start gap-2.5">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="font-semibold leading-relaxed">{authError}</span>
                  </div>
                )}

                {/* Form area */}
                {authTab === 'login' ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label id="lbl-login-email" className="block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="ejemplo@correo.com"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-350 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label id="lbl-login-pass" className="block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-350 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/10 cursor-pointer hover:scale-[1.01] transition-transform"
                    >
                      Iniciar Sesión Seguro
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label id="lbl-reg-name" className="block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Nombre Completo
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Juan Andrés Pérez"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-350 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label id="lbl-reg-email" className="block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="juan.perez@ejemplo.com"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-350 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label id="lbl-reg-pass" className="block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                        Crea una Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs placeholder:text-slate-350 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-sans"
                      />
                    </div>

                    <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-[10.5px] text-indigo-750 flex items-start gap-2 leading-relaxed">
                      <UserIcon className="h-4 w-4 shrink-0 mt-0.5 text-indigo-500" />
                      <span>Nota: Como lo solicitaste, todo registro nuevo se asignará <strong>estrictamente al rol de "Cliente"</strong>. El ingreso es inmediato.</span>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/10 cursor-pointer hover:scale-[1.01] transition-transform"
                    >
                      Completar Registro e Ingresar
                    </button>
                  </form>
                )}

                {/* Default testing accounts guide */}
                <div className="mt-6 pt-5 border-t border-slate-100">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Cuentas de Prueba Preestablecidas
                  </span>
                  <div className="space-y-1.5 text-[10px] text-slate-550 leading-relaxed font-mono">
                    <div className="flex justify-between p-1.5 bg-violet-50/40 rounded border border-violet-100/40">
                      <span className="font-bold text-violet-700">Administrador:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail('andresksa369@gmail.com');
                          setLoginPassword('admin');
                          setAuthTab('login');
                        }}
                        className="text-right text-indigo-600 hover:underline cursor-pointer"
                        title="Autocompletar Administrador"
                      >
                        andresksa369@gmail.com (contraseña: admin)
                      </button>
                    </div>
                    <div className="flex justify-between p-1.5 bg-emerald-50/40 rounded border border-emerald-100/40">
                      <span className="font-bold text-emerald-700">Agente Ventas:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail('vendedor-ventas@nexus.com');
                          setLoginPassword('ventas');
                          setAuthTab('login');
                        }}
                        className="text-right text-indigo-600 hover:underline cursor-pointer"
                        title="Autocompletar Agente"
                      >
                        vendedor-ventas@nexus.com (contraseña: ventas)
                      </button>
                    </div>
                    <div className="flex justify-between p-1.5 bg-indigo-50/40 rounded border border-indigo-100/40">
                      <span className="font-bold text-indigo-700">Cliente Demo:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginEmail('ccart-shopper@nexus.com');
                          setLoginPassword('cliente');
                          setAuthTab('login');
                        }}
                        className="text-right text-indigo-600 hover:underline cursor-pointer"
                        title="Autocompletar Cliente"
                      >
                        ccart-shopper@nexus.com (contraseña: cliente)
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sinergix AI Assistant */}
      <AIChatBot />

      {/* Dynamic Parabolic Fly Animation Overlay */}
      <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
        <AnimatePresence>
          {flyingItems.map(item => (
            <motion.div
              key={item.id}
              initial={{ x: item.x - 24, y: item.y - 24, scale: 1, opacity: 1 }}
              animate={{
                x: [item.x - 24, item.x - 90, window.innerWidth - 65],
                y: [item.y - 24, item.y - 180, 24],
                scale: [1, 1.25, 0.25],
                opacity: [1, 0.95, 0]
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.85,
                ease: [0.25, 0.1, 0.25, 1],
              }}
              onAnimationComplete={() => {
                setFlyingItems(prev => prev.filter(f => f.id !== item.id));
              }}
              className="fixed w-12 h-12 rounded-full border-2 border-indigo-500 bg-white shadow-xl flex items-center justify-center overflow-hidden"
              style={{ left: 0, top: 0 }}
            >
              <img src={item.image} alt="Animación" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
