import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Product, Transaction, User } from './types';

// Storage keys for client-side override setup
const OVERRIDE_URL_KEY = 'sinergix_supabase_url_override';
const OVERRIDE_KEY_KEY = 'sinergix_supabase_key_override';

export function getStoredSupabaseCredentials() {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

  const localUrl = localStorage.getItem(OVERRIDE_URL_KEY);
  const localKey = localStorage.getItem(OVERRIDE_KEY_KEY);

  // Use local storage overrides first, then environment variables, then default URL (from screenshot)
  const url = localUrl || envUrl || 'https://oafttdsgiksmrufmsl.supabase.co';
  const key = localKey || (envKey !== 'YOUR_SUPABASE_ANON_KEY' ? envKey : '') || '';

  const isConfigured = !!url && !!key && !key.includes('YOUR_');

  return { url, key, isConfigured };
}

export function saveSupabaseCredentials(url: string, key: string) {
  if (url) localStorage.setItem(OVERRIDE_URL_KEY, url.trim());
  if (key) localStorage.setItem(OVERRIDE_KEY_KEY, key.trim());
}

export function clearSupabaseCredentials() {
  localStorage.removeItem(OVERRIDE_URL_KEY);
  localStorage.removeItem(OVERRIDE_KEY_KEY);
}

// Lazy initialization of active Supabase Client
let clientInstance: SupabaseClient | null = null;
let clientInstanceUrl = '';

export function getSupabase(): SupabaseClient | null {
  const { url, key, isConfigured } = getStoredSupabaseCredentials();
  if (!isConfigured) return null;

  try {
    // Re-create if credentials changed
    if (!clientInstance || clientInstanceUrl !== url) {
      clientInstance = createClient(url, key, {
        auth: { persistSession: false }
      });
      clientInstanceUrl = url;
    }
    return clientInstance;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
}

// SQL needed for Supabase. Having this programmatic is spectacular for helping developers bootstrap
export const SUPABASE_SQL_MUTATION = `-- 1. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS sinergix_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'cliente', 'vendedor', 'administrador'
  avatar TEXT NOT NULL,
  color TEXT NOT NULL,
  address TEXT,
  city TEXT,
  country TEXT,
  payment_methods JSONB,
  cart_items JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar acceso de lectura y escritura libre para anon (Políticas RLS básicas para demo)
ALTER TABLE sinergix_users ENABLE ROW LEVEL SECURITY;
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

-- Habilitar acceso de lectura y escritura libre para anon (Políticas RLS básicas para demo)
ALTER TABLE sinergix_products ENABLE ROW LEVEL SECURITY;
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
CREATE POLICY "Acceso libre lectura transacciones" ON sinergix_transactions FOR SELECT USING (true);
CREATE POLICY "Acceso libre inserción transacciones" ON sinergix_transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Acceso libre actualización transacciones" ON sinergix_transactions FOR UPDATE USING (true);
CREATE POLICY "Acceso libre borrado transacciones" ON sinergix_transactions FOR DELETE USING (true);`;

// Helpers to synchronize or communicate CRUD with Supabase
export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('sinergix_products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Error fetching products from Supabase:', error);
    throw error;
  }

  // Map database snake_case/camelCase appropriately
  return (data || []).map(row => ({
    id: row.id,
    name: row.name,
    description: row.description || '',
    price: Number(row.price),
    category: row.category,
    image: row.image || '',
    stock: Number(row.stock),
    initialStock: Number(row.initial_stock || row.stock || 0)
  }));
}

export async function upsertProductToSupabase(product: Product): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const dbRow = {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    category: product.category,
    image: product.image,
    stock: product.stock,
    initial_stock: product.initialStock
  };

  const { error } = await client
    .from('sinergix_products')
    .upsert(dbRow, { onConflict: 'id' });

  if (error) {
    console.error('Error upserting product to Supabase:', error);
    throw error;
  }
}

export async function deleteProductFromSupabase(productId: string): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const { error } = await client
    .from('sinergix_products')
    .delete()
    .eq('id', productId);

  if (error) {
    console.error('Error deleting product from Supabase:', error);
    throw error;
  }
}

export async function fetchTransactionsFromSupabase(): Promise<Transaction[] | null> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('sinergix_transactions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Error fetching transactions from Supabase:', error);
    throw error;
  }

  return (data || []).map(row => ({
    id: row.id,
    date: row.date,
    total: Number(row.total),
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone || undefined,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status as any,
    fulfillmentStatus: row.fulfillment_status as any,
    cardBrand: row.card_brand || undefined,
    cardLast4: row.card_last4 || undefined,
    items: row.items // Already parsed from jsonb column
  }));
}

export async function insertTransactionToSupabase(tx: Transaction): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const dbRow = {
    id: tx.id,
    date: tx.date,
    total: tx.total,
    customer_name: tx.customerName,
    customer_email: tx.customerEmail,
    customer_phone: tx.customerPhone || null,
    payment_method: tx.paymentMethod,
    payment_status: tx.paymentStatus,
    fulfillment_status: tx.fulfillmentStatus || 'Pendiente',
    card_brand: tx.cardBrand || null,
    card_last4: tx.cardLast4 || null,
    items: tx.items // Sent directly as jsonb field
  };

  const { error } = await client
    .from('sinergix_transactions')
    .insert(dbRow);

  if (error) {
    console.error('Error inserting transaction to Supabase:', error);
    throw error;
  }
}

export async function updateTransactionFulfillmentToSupabase(orderId: string, status: string): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const { error } = await client
    .from('sinergix_transactions')
    .update({ fulfillment_status: status })
    .eq('id', orderId);

  if (error) {
    console.error('Error updating transaction in Supabase:', error);
    throw error;
  }
}

export async function fetchUsersFromSupabase(): Promise<User[] | null> {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('sinergix_users')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    console.warn('Error fetching users from Supabase:', error);
    throw error;
  }

  return (data || []).map(row => ({
    id: row.id,
    email: row.email,
    password: row.password,
    name: row.name,
    role: row.role as any,
    avatar: row.avatar,
    color: row.color,
    address: row.address || undefined,
    city: row.city || undefined,
    country: row.country || undefined,
    paymentMethods: row.payment_methods ? (typeof row.payment_methods === 'string' ? JSON.parse(row.payment_methods) : row.payment_methods) : undefined,
    cartItems: row.cart_items ? (typeof row.cart_items === 'string' ? JSON.parse(row.cart_items) : row.cart_items) : undefined
  }));
}

export async function upsertUserToSupabase(user: User): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const fullRow = {
    id: user.id,
    email: user.email,
    password: user.password || '',
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    color: user.color,
    address: user.address || null,
    city: user.city || null,
    country: user.country || null,
    payment_methods: user.paymentMethods || null,
    cart_items: user.cartItems || null
  };

  try {
    const { error } = await client
      .from('sinergix_users')
      .upsert(fullRow, { onConflict: 'email' });

    if (error) {
      if (error.code === '42703' || error.message?.includes('column')) {
        console.warn('Supabase profile columns do not exist. Retrying with basic columns.');
        const basicRow = {
          id: user.id,
          email: user.email,
          password: user.password || '',
          name: user.name,
          role: user.role,
          avatar: user.avatar,
          color: user.color
        };
        const { error: basicError } = await client
          .from('sinergix_users')
          .upsert(basicRow, { onConflict: 'email' });
        if (basicError) throw basicError;
      } else {
        throw error;
      }
    }
  } catch (err) {
    console.error('Error upserting user to Supabase:', err);
    throw err;
  }
}

export async function deleteUserFromSupabase(userId: string): Promise<void> {
  const client = getSupabase();
  if (!client) return;

  const { error } = await client
    .from('sinergix_users')
    .delete()
    .eq('id', userId);

  if (error) {
    console.error('Error deleting user from Supabase:', error);
    throw error;
  }
}

