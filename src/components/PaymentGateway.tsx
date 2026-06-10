import React, { useState, useEffect } from 'react';
import { CartItem, Transaction, Product, User } from '../types';
import { CreditCard, Shield, User as UserIcon, Calendar, Key, AlertCircle, Sparkles, CheckCircle2, RotateCcw, ArrowLeft, Printer, ShoppingBag, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Synthesized physical audio feedback engine with standard Web Audio API
const playHapticSound = (type: 'click' | 'success' | 'cancel' | 'brush' | 'empty') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // Resume context if suspended (Browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;

    if (type === 'click') {
      // Wood click/light tactile tick sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.08);
      
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.09);
    } else if (type === 'brush') {
      // Light premium sliding click sound for focus and select switch
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.07);
      
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.08);
    } else if (type === 'success') {
      // Rich luxury major chord sweep (staggered oscillator bells)
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25]; // C major elegant chord notes
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.1, now + idx * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.6);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.7);
      });
    } else if (type === 'empty' || type === 'cancel') {
      // Soft organic mechanical swoosh/slide for Zen transitions
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
      
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.26);
    }
  } catch (e) {
    console.warn("Haptic Web Audio failed to play:", e);
  }
};

interface PaymentGatewayProps {
  cart: CartItem[];
  onPaymentSuccess: (customerName: string, customerEmail: string, paymentMethod: string, cardBrand: string, cardLast4: string, address?: string, city?: string, country?: string) => void;
  onCancel: () => void;
  products: Product[];
  activeUser?: User | null;
}

export default function PaymentGateway({
  cart,
  onPaymentSuccess,
  onCancel,
  products,
  activeUser
}: PaymentGatewayProps) {
  // Client forms
  const [name, setName] = useState(activeUser?.name || '');
  const [email, setEmail] = useState(activeUser?.email || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [address, setAddress] = useState(activeUser?.address || '');
  const [city, setCity] = useState(activeUser?.city || '');
  const [country, setCountry] = useState(activeUser?.country || '');
  const [error, setError] = useState<string | null>(null);

  // States for interactive card rotation and tiers
  const [isCvvFocused, setIsCvvFocused] = useState(false);
  const [cardTier, setCardTier] = useState<'classic' | 'platinum' | 'black' | 'crypto'>('classic');
  const [isZenMode, setIsZenMode] = useState(false);

  // Sync state with activeUser prop changes
  useEffect(() => {
    if (activeUser) {
      setName(activeUser.name || '');
      setEmail(activeUser.email || '');
      setAddress(activeUser.address || '');
      setCity(activeUser.city || '');
      setCountry(activeUser.country || '');
    }
  }, [activeUser]);

  // Loading/Terminal States
  const [checkoutStatus, setCheckoutStatus] = useState<'idle' | 'validating' | 'contacting_bank' | 'deducting_stock' | 'approved' | 'failed'>('idle');
  const [currentStepText, setCurrentStepText] = useState('');
  const [receiptData, setReceiptData] = useState<Transaction | null>(null);

  // Cart prices calculations
  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const taxes = subtotal * 0.16; // 16% IVA
  const total = subtotal + taxes;

  // Auto-fill button for testing convenience!
  const handleDemoFill = () => {
    setName('Carlos Andrés Arciniegas');
    setEmail('andresksa369@gmail.com');
    setCardNumber('4000 1234 5678 9010');
    setExpiry('11/29');
    setCvv('552');
    setError(null);
  };

  // Live card styling based on typed number
  const cardBrand = (() => {
    const cleanNum = cardNumber.replace(/\D/g, '');
    if (cleanNum.startsWith('4')) return { name: 'Visa', color: 'from-blue-600 to-indigo-800' };
    if (cleanNum.startsWith('5')) return { name: 'Mastercard', color: 'from-orange-500 to-rose-700' };
    if (cleanNum.startsWith('3')) return { name: 'American Express', color: 'from-teal-600 to-cyan-800' };
    return { name: 'Método de Pago', color: 'from-slate-700 to-slate-900 animate-pulse-slow' };
  })();

  // Premium Card Styling configurations based on chosen tier
  const cardStyles = {
    classic: {
      color: 'from-blue-600 via-indigo-700 to-indigo-900 border-white/10 text-white',
      textColor: 'text-white',
      subTextColor: 'text-indigo-200',
      lblColor: 'text-indigo-300',
      chipColor: 'bg-gradient-to-tr from-amber-400 to-yellow-300 border border-amber-300',
      sealColor: 'bg-white/20 text-white border-white/25',
      badge: 'CLÁSICA',
      pattern: 'radial-gradient(circle at 10% 20%, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.06) 90%, transparent 90%)'
    },
    platinum: {
      color: 'from-slate-200 via-zinc-300 to-slate-400 border-slate-300/40 shadow-xl text-slate-950',
      textColor: 'text-slate-950 font-extrabold',
      subTextColor: 'text-slate-700 font-medium',
      lblColor: 'text-slate-500 font-bold',
      chipColor: 'bg-gradient-to-tr from-indigo-300 to-slate-100 border border-indigo-200',
      sealColor: 'bg-indigo-950/10 text-slate-800 border-indigo-950/20',
      badge: 'PLATINUM VIP',
      pattern: 'linear-gradient(135deg, rgba(255,255,255,0.1) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.1) 75%, transparent 75%, transparent)'
    },
    black: {
      color: 'from-neutral-950 via-zinc-900 to-neutral-950 border-amber-500/30 shadow-[0_15px_30px_rgba(0,0,0,0.6)] text-amber-200',
      textColor: 'text-amber-200 font-black tracking-wide font-display',
      subTextColor: 'text-neutral-400 font-semibold',
      lblColor: 'text-amber-400/60 font-semibold',
      chipColor: 'bg-gradient-to-tr from-yellow-500 via-amber-400 to-yellow-600 border border-yellow-400',
      sealColor: 'bg-amber-400/10 text-amber-300 border border-amber-400/20',
      badge: 'BLACK DIAMOND',
      pattern: 'repeating-linear-gradient(45deg, rgba(217,119,6,0.02) 0px, rgba(217,119,6,0.02) 2px, transparent 2px, transparent 10px)'
    },
    crypto: {
      color: 'from-slate-950 via-purple-950 to-indigo-950 border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.25)] text-cyan-200',
      textColor: 'text-cyan-200 font-mono tracking-tight font-bold',
      subTextColor: 'text-purple-300 font-mono',
      lblColor: 'text-cyan-400/70 font-semibold',
      chipColor: 'bg-gradient-to-tr from-cyan-400 via-cyan-300 to-purple-500 border border-cyan-300',
      sealColor: 'bg-cyan-950/40 text-cyan-300 border border-cyan-500/40',
      badge: 'CYBER METROPOLIS',
      pattern: 'linear-gradient(90deg, rgba(6,182,212,0.04) 1px, transparent 1px), linear-gradient(rgba(6,182,212,0.04) 1px, transparent 1px)'
    }
  };

  // Card formatting
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    // Add spaces in groups of 4
    const formatted = value.match(/.{1,4}/g)?.join(' ') || '';
    setCardNumber(formatted);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.slice(0, 4);
    if (value.length > 2) {
      value = value.slice(0, 2) + '/' + value.slice(2);
    }
    setExpiry(value);
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 4) setCvv(value);
  };

  // Submit payment handler with simulation steps
  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validations
    if (!name.trim()) return setError('El nombre del tarjetahabiente es obligatorio.');
    if (!email.trim() || !email.includes('@')) return setError('Ingresa un correo electrónico válido.');
    if (!address.trim()) return setError('La dirección de despacho/envío es obligatoria.');
    if (!city.trim()) return setError('La ciudad es obligatoria.');
    if (!country.trim()) return setError('El país es obligatorio.');
    
    const cleanCard = cardNumber.replace(/\D/g, '');
    if (cleanCard.length < 13) return setError('El número de tarjeta es muy corto.');
    if (expiry.length < 5) return setError('La fecha de vencimiento es inválida (MM/YY).');
    if (cvv.length < 3) return setError('El CVV es inválido (debe tener 3 o 4 dígitos).');

    // Double-check real-time stock
    for (const item of cart) {
      const dbProduct = products.find(p => p.id === item.product.id);
      if (!dbProduct || dbProduct.stock < item.quantity) {
        setCheckoutStatus('failed');
        setError(`Lo sentimos, el producto "${item.product.name}" ya no cuenta con suficiente stock (${dbProduct?.stock ?? 0} disponibles).`);
        return;
      }
    }

    // Begin processing pipeline simulation
    setCheckoutStatus('validating');
  };

  useEffect(() => {
    let t1: NodeJS.Timeout;
    let t2: NodeJS.Timeout;
    let t3: NodeJS.Timeout;
    let t4: NodeJS.Timeout;

    if (checkoutStatus === 'validating') {
      setCurrentStepText('Validando formato de tarjeta y firma digital...');
      t1 = setTimeout(() => {
        setCheckoutStatus('contacting_bank');
      }, 1500);
    } else if (checkoutStatus === 'contacting_bank') {
      setCurrentStepText('Enviando cargo via pasarela segura de 256 bits...');
      t2 = setTimeout(() => {
        setCheckoutStatus('deducting_stock');
      }, 1500);
    } else if (checkoutStatus === 'deducting_stock') {
      setCurrentStepText('Aprobado por el banco. Actualizando stock en almacén e inventario...');
      t3 = setTimeout(() => {
        // Build receipt metadata
        const last4 = cardNumber.replace(/\D/g, '').slice(-4);
        const cardType = cardBrand.name;
        
        setCheckoutStatus('approved');
        playHapticSound('success');
        
        // Execute the inventory updater parent callback with shipping details
        onPaymentSuccess(name, email, 'Tarjeta Bancaria', cardType, last4, address, city, country);
        
        // Save simulated receipt data to display
        const simulatedTransaction: Transaction = {
          id: `TX-${Math.floor(100000 + Math.random() * 900000)}`,
          date: new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }),
          items: cart.map(item => ({
            productId: item.product.id,
            name: item.product.name,
            price: item.product.price,
            quantity: item.quantity
          })),
          total: total,
          customerName: name,
          customerEmail: email,
          paymentMethod: 'Tarjeta Bancaria',
          paymentStatus: 'Aprobada',
          cardBrand: cardType,
          cardLast4: last4
        };
        setReceiptData(simulatedTransaction);
      }, 1800);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [checkoutStatus]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={`max-w-4xl mx-auto space-y-6 transition-all duration-500 p-4 sm:p-6 rounded-3xl ${
      isZenMode ? 'bg-slate-950/5 border border-slate-900/10 backdrop-blur-md shadow-inner' : ''
    }`} id="payment-gateway-root">
      {/* Back to Cart Option & Zen Mode controller */}
      {checkoutStatus !== 'approved' && (
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 py-1 border-b border-transparent">
          <button
            onClick={onCancel}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-indigo-600 transition-colors py-1 cursor-pointer"
            id="back-to-cart-btn"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al carrito de compras</span>
          </button>

          {/* Zen Mode control pill */}
          <div className="flex items-center gap-2.5 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs text-xs font-semibold">
            <span className="text-slate-700 flex items-center gap-1 select-none">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
              <span>Modo Zen de Pago</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setIsZenMode(!isZenMode);
                playHapticSound('empty');
              }}
              className={`h-5 w-9 rounded-full p-0.5 transition-all outline-none duration-250 cursor-pointer ${
                isZenMode ? 'bg-indigo-600 shadow-xs' : 'bg-slate-300'
              }`}
              title="Aísla la interfaz ocultando el resumen para evitar distracciones"
            >
              <div className={`h-4 w-4 rounded-full bg-white shadow-xs transition-all duration-250 ${
                isZenMode ? 'translate-x-4' : 'translate-x-0'
              }`} />
            </button>
          </div>
        </div>
      )}

      {/* Main Payment Layout with responsive layout resizing on Zen activation */}
      <div className={`grid grid-cols-1 gap-8 transition-all duration-500 ${
        isZenMode && (checkoutStatus === 'idle' || checkoutStatus === 'failed') ? 'max-w-2xl mx-auto' : 'lg:grid-cols-12'
      }`}>
        
        {/* LEFT COLUMN: Input Form & Simulated Card Terminal */}
        <div className={`space-y-6 transition-all duration-500 ${
          isZenMode && (checkoutStatus === 'idle' || checkoutStatus === 'failed') ? 'col-span-1 lg:col-span-12' : 'lg:col-span-7'
        }`}>
          <AnimatePresence mode="wait">
            
            {/* IDLE state checkout inputs */}
            {(checkoutStatus === 'idle' || checkoutStatus === 'failed') && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 space-y-6"
                id="checkout-form-container"
              >
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg font-display flex items-center gap-2">
                      <Shield className="h-5 w-5 text-indigo-600" />
                      Pasarela Masiv-Pay™
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">
                      Pago directamente encriptado SSL de 256 bits
                    </p>
                  </div>
                  
                  {/* Demo Autocompleter */}
                  <button
                    type="button"
                    onClick={handleDemoFill}
                    className="self-start text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    title="Llena el formulario mágicamente"
                  >
                    <Sparkles className="h-3 w-3 animate-pulse" />
                    Llenar datos prueba
                  </button>
                </div>

                {error && (
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl flex items-start gap-2.5 my-2 animate-shake" id="checkout-error">
                    <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Error en transacción</p>
                      <p>{error}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitPayment} className="space-y-4">
                  {activeUser?.paymentMethods && activeUser.paymentMethods.length > 0 && (
                    <div className="bg-indigo-50/50 border border-indigo-100/70 p-4 rounded-2xl text-left space-y-2 mb-2 animate-fadeIn">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block flex items-center gap-1">
                        <CreditCard className="h-3.5 w-3.5" /> Usar Método de Pago Guardado:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeUser.paymentMethods.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => {
                              if (pm.type === 'card') {
                                setCardNumber(`4111 2222 3333 ${pm.last4}`);
                                setExpiry('12/28');
                                setCvv('425');
                                setName(pm.nameOnCard || activeUser.name);
                              }
                            }}
                            className="flex items-center gap-2.5 p-2.5 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-indigo-300 rounded-xl transition-all text-left cursor-pointer text-xs font-bold text-slate-700 font-sans"
                          >
                            <CreditCard className="h-4.5 w-4.5 text-indigo-600 shrink-0" />
                            <div className="leading-tight">
                              <p className="font-extrabold">{pm.brand} •••• {pm.last4}</p>
                              <p className="text-[9.5px] text-slate-400 font-medium">{pm.nameOnCard}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Customer personal details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                        Tarjetahabiente
                      </label>
                      <div className="relative">
                        <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="Nombre impreso en tarjeta"
                          value={name}
                          onFocus={() => { setIsCvvFocused(false); playHapticSound('brush'); }}
                          onChange={(e) => { setName(e.target.value); playHapticSound('click'); }}
                          className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm text-slate-800 animate-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                        Correo Recibo
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          required
                          placeholder="correo@ejemplo.com"
                          value={email}
                          onFocus={() => { setIsCvvFocused(false); playHapticSound('brush'); }}
                          onChange={(e) => { setEmail(e.target.value); playHapticSound('click'); }}
                          className="w-full pl-3.5 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Premium Interactive 3D Card Simulator Card View */}
                  <div className="py-2.5 flex flex-col items-center select-none" id="card-3d-visualizer">
                    {/* Tier Selector Pills */}
                    <div className="flex bg-slate-100/90 p-1 rounded-xl gap-1 mb-4 text-xs font-bold border border-slate-200 shadow-xs">
                      {(['classic', 'platinum', 'black', 'crypto'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            setCardTier(tier);
                            playHapticSound('brush');
                            // Prime a demo card number format matching the tier if empty
                            if (tier === 'classic' && !cardNumber) setCardNumber('4000 1234 5678 9010');
                            if (tier === 'platinum' && !cardNumber) setCardNumber('5100 9876 5432 0123');
                            if (tier === 'black' && !cardNumber) setCardNumber('3700 8888 9999 1111');
                            if (tier === 'crypto' && !cardNumber) setCardNumber('8800 0000 1111 2222');
                          }}
                          className={`px-3.5 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                            cardTier === tier
                              ? 'bg-white shadow-xs text-indigo-600 font-extrabold'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {tier === 'classic' ? 'Clásica' : tier === 'platinum' ? 'Platino' : tier === 'black' ? 'Negra' : 'Cripto'}
                        </button>
                      ))}
                    </div>

                    <div 
                      className="w-full max-w-[380px] h-[215px]"
                      style={{ perspective: 1200 }}
                    >
                      <motion.div
                        animate={{ rotateY: isCvvFocused ? 180 : 0 }}
                        transition={{ type: "spring", stiffness: 220, damping: 22 }}
                        className="w-full h-full relative"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        
                        {/* CARD FRONT CONTAINER */}
                        <div 
                          className={`absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br ${cardStyles[cardTier].color} p-6 flex flex-col justify-between shadow-xl border cursor-pointer overflow-hidden`}
                          style={{ 
                            backfaceVisibility: 'hidden', 
                            WebkitBackfaceVisibility: 'hidden'
                          }}
                        >
                          {/* Inner pattern overlay */}
                          {cardStyles[cardTier].pattern && (
                            <div 
                              className="absolute inset-0 opacity-20 pointer-events-none mix-blend-overlay"
                              style={{ backgroundImage: cardStyles[cardTier].pattern }}
                            />
                          )}
                          <div 
                            className="absolute inset-0 pointer-events-none opacity-45 mix-blend-screen"
                            style={{ backgroundImage: 'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.22) 0%, transparent 68%)' }}
                          />

                          {/* Card Header */}
                          <div className="flex justify-between items-start relative z-10">
                            <div className="flex gap-2 items-center">
                              <div className={`w-10 h-7 ${cardStyles[cardTier].chipColor} rounded-md flex items-center justify-center overflow-hidden`}>
                                <div className="grid grid-cols-3 w-full h-full opacity-30 gap-px p-1">
                                  {Array.from({ length: 9 }).map((_, i) => (
                                    <div key={i} className="bg-slate-900 shrink-0"></div>
                                  ))}
                                </div>
                              </div>
                              {/* Contactless Wifi icon */}
                              <svg className="h-4 w-4 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 8a9 9 0 0 1 14 0" /><path d="M7.5 11.5a5 5 0 0 1 9 0" /><path d="M10 15a1 1 0 0 1 4 0" /></svg>
                            </div>
                            <span className={`text-[9px] font-black tracking-widest px-2.5 py-1 rounded-md uppercase font-sans border border-current/15 ${cardStyles[cardTier].sealColor}`}>
                              {cardStyles[cardTier].badge}
                            </span>
                          </div>

                          {/* Card Number */}
                          <div className="my-1 text-center relative z-10">
                            <span className={`text-base md:text-lg font-mono tracking-[0.16em] ${cardStyles[cardTier].textColor} drop-shadow-xs block w-full`}>
                              {cardNumber || '•••• •••• •••• ••••'}
                            </span>
                          </div>

                          {/* Card Footer */}
                          <div className="flex justify-between items-end relative z-10">
                            <div className="flex flex-col">
                              <span className={`text-[8px] uppercase tracking-wider ${cardStyles[cardTier].lblColor}`}>Tarjetahabiente</span>
                              <span className={`text-[11px] font-mono uppercase tracking-wide truncate max-w-[190px] font-bold ${cardStyles[cardTier].textColor}`}>
                                {name || 'TITULAR DE TARJETA'}
                              </span>
                            </div>

                            <div className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <span className={`text-[8px] uppercase tracking-wider ${cardStyles[cardTier].lblColor}`}>Vence</span>
                                <span className={`text-[11px] font-mono font-bold ${cardStyles[cardTier].textColor}`}>
                                  {expiry || '--/--'}
                                </span>
                              </div>
                              <div className="flex flex-col items-center">
                                <span className={`text-[8px] uppercase tracking-wider ${cardStyles[cardTier].lblColor}`}>CVV</span>
                                <span className={`text-[11px] font-mono font-bold ${cardStyles[cardTier].textColor}`}>
                                  {cvv ? '•••' : '---'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* CARD BACK CONTAINER */}
                        <div 
                          className={`absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br ${cardStyles[cardTier].color} py-5 flex flex-col justify-between shadow-xl border cursor-pointer overflow-hidden`}
                          style={{ 
                            backfaceVisibility: 'hidden', 
                            transform: 'rotateY(180deg)',
                            WebkitBackfaceVisibility: 'hidden'
                          }}
                        >
                          {/* Inner pattern overlay */}
                          {cardStyles[cardTier].pattern && (
                            <div 
                              className="absolute inset-0 opacity-20 pointer-events-none mix-blend-overlay"
                              style={{ backgroundImage: cardStyles[cardTier].pattern }}
                            />
                          )}
                          <div 
                            className="absolute inset-0 pointer-events-none opacity-45 mix-blend-screen"
                            style={{ backgroundImage: 'radial-gradient(circle at 65% 65%, rgba(255,255,255,0.22) 0%, transparent 68%)' }}
                          />

                          {/* Magnetic stripe strip */}
                          <div className="w-full h-11 bg-slate-900/90 mt-1 relative z-10" />

                          {/* Signature and CVV box */}
                          <div className="px-6 my-2 relative z-10">
                            <div className={`text-[8px] uppercase tracking-wider ${cardStyles[cardTier].lblColor} mb-1`}>Firma Autorizada</div>
                            <div className="flex items-center h-8 bg-white/10 rounded-md border border-white/15 overflow-hidden">
                              <div 
                                className="flex-1 h-full px-3 flex items-center bg-stripe font-sans italic text-slate-400 text-xs font-semibold select-none bg-[radial-gradient(#ffffff_15%,transparent_16%)] bg-[length:6px_6px]"
                                style={{ opacity: 0.6 }}
                              >
                                Secure Signature
                              </div>
                              <div className="bg-amber-100 text-slate-900 font-mono text-center font-bold text-xs h-full w-12 flex items-center justify-center italic shadow-inner">
                                {cvv || '•••'}
                              </div>
                            </div>
                          </div>

                          {/* Info label footer */}
                          <div className={`px-6 flex justify-between items-center text-[8.5px] ${cardStyles[cardTier].lblColor} font-mono leading-tight relative z-10`}>
                            <p className="max-w-[200px]">Este documento es personal e intransferible. El uso indebido está penado por la ley.</p>
                            <p className="font-extrabold tracking-widest text-[10px]">{cardBrand.name}</p>
                          </div>
                        </div>

                      </motion.div>
                    </div>
                  </div>

                  {/* Real-time input details */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                        Número de Tarjeta
                      </label>
                      <div className="relative">
                        <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="4000 1234 5678 9010"
                          value={cardNumber}
                          onFocus={() => { setIsCvvFocused(false); playHapticSound('brush'); }}
                          onChange={(e) => { handleCardNumberChange(e); playHapticSound('click'); }}
                          className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm font-mono text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                          Expira (MM/YY)
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="text"
                            required
                            placeholder="MM/YY"
                            value={expiry}
                            onFocus={() => { setIsCvvFocused(false); playHapticSound('brush'); }}
                            onChange={(e) => { handleExpiryChange(e); playHapticSound('click'); }}
                            maxLength={5}
                            className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm font-mono text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
                          CVV Segur.
                        </label>
                        <div className="relative">
                          <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="password"
                            required
                            placeholder="123"
                            value={cvv}
                            onFocus={() => { setIsCvvFocused(true); playHapticSound('brush'); }}
                            onBlur={() => { setIsCvvFocused(false); }}
                            onChange={(e) => { handleCvvChange(e); playHapticSound('click'); }}
                            maxLength={4}
                            className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-sm font-mono text-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Shipping address info */}
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl text-left space-y-3">
                    <h5 className="text-[11px] font-black uppercase text-slate-600 tracking-wider flex items-center gap-1.5 border-b border-slate-200/60 pb-1.5">
                      <Truck className="h-3.5 w-3.5 text-indigo-600 shrink-0" /> Dirección de Despacho / Entrega a Domicilio
                    </h5>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Dirección Residencial / Oficina *</label>
                      <input
                        type="text"
                        required
                        placeholder="Calle, Avenida, Edificio, Apartamento, Barrio"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Ciudad *</label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Bogotá, Medellín"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">País *</label>
                        <input
                          type="text"
                          required
                          placeholder="Ej. Colombia, México"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-indigo-600/20 duration-150 cursor-pointer"
                  >
                    Pagar ${total.toFixed(2)} Seguro
                  </button>
                  
                  <p className="text-[10px] text-slate-400 text-center flex items-center justify-center gap-1 mt-2">
                    <Shield className="h-3 w-3 text-emerald-500" /> Tus datos personales nunca son guardados en servidores remotos.
                  </p>
                </form>
              </motion.div>
            )}

            {/* Simulated Payment terminal Processing states */}
            {(checkoutStatus === 'validating' || checkoutStatus === 'contacting_bank' || checkoutStatus === 'deducting_stock') && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gray-950 text-white rounded-3xl p-8 md:p-12 border border-gray-800 text-center space-y-8 flex flex-col items-center justify-center shadow-2xl min-h-[450px]"
                id="processing-stage-view"
              >
                {/* Glowing Loader */}
                <div className="relative h-20 w-20 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin"></div>
                  <Shield className="h-8 w-8 text-indigo-400 animate-pulse" />
                </div>

                <div className="space-y-3 max-w-sm">
                  <h4 className="text-xl font-bold font-display tracking-tight text-white">
                    Procesando Transacción
                  </h4>
                  <p className="text-xs uppercase tracking-wider text-indigo-400 font-bold font-sans">
                    {checkoutStatus === 'validating' && 'Etapa 1 de 3'}
                    {checkoutStatus === 'contacting_bank' && 'Etapa 2 de 3'}
                    {checkoutStatus === 'deducting_stock' && 'Etapa 3 de 3'}
                  </p>
                  
                  {/* Stage-by-stage messaging text */}
                  <motion.p
                    key={currentStepText}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-gray-400 min-h-[3rem]"
                  >
                    {currentStepText}
                  </motion.p>
                </div>

                <div className="w-full max-w-xs bg-gray-900 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    className="bg-indigo-500 h-full rounded-full" 
                    initial={{ width: '0%' }}
                    animate={{ 
                      width: checkoutStatus === 'validating' 
                        ? '33%' 
                        : checkoutStatus === 'contacting_bank' 
                          ? '66%' 
                          : '100%' 
                    }}
                    transition={{ duration: 1.2 }}
                  />
                </div>
              </motion.div>
            )}

            {/* APPROVED & RECEIPT SCREEN */}
            {checkoutStatus === 'approved' && receiptData && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-gray-150 rounded-3xl shadow-xl overflow-hidden"
                id="receipt-container"
              >
                {/* Header approval strip */}
                <div className="bg-emerald-500 p-6 text-white text-center space-y-2 relative">
                  <div className="mx-auto h-12 w-12 bg-white/20 rounded-full flex items-center justify-center mb-1">
                    <CheckCircle2 className="h-6 w-6 text-white" />
                  </div>
                  <h4 className="font-bold font-display text-xl">Transacción Aprobada</h4>
                  <p className="text-xs text-emerald-100 font-mono select-all">Código: {receiptData.id}</p>
                </div>

                {/* Receipt Details Body */}
                <div className="p-6 md:p-8 space-y-6 text-sm text-gray-600 font-sans leading-relaxed" id="receipt-printable-area">
                  <div className="flex flex-col sm:flex-row justify-between border-b pb-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-400 uppercase font-semibold">Cliente</p>
                      <p className="font-semibold text-gray-800">{receiptData.customerName}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{receiptData.customerEmail}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs text-gray-400 uppercase font-semibold">Fecha</p>
                      <p className="font-semibold text-gray-800 font-mono">{receiptData.date}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Vía {receiptData.paymentMethod} ({receiptData.cardBrand} •••• {receiptData.cardLast4})</p>
                    </div>
                  </div>

                  {/* List of items */}
                  <div>
                    <p className="text-xs text-gray-400 uppercase font-semibold mb-2.5">Detalle del Cargo</p>
                    <div className="space-y-2 border-b pb-4">
                      {receiptData.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-xs py-0.5">
                          <span className="text-gray-800 font-medium">
                            {item.name} <span className="text-gray-400 ml-1 font-semibold">x{item.quantity}</span>
                          </span>
                          <span className="font-mono text-gray-900">${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total break */}
                  <div className="space-y-1.5 flex flex-col items-end">
                    <div className="flex justify-between w-full max-w-[200px] text-xs">
                      <span className="text-gray-400">Subtotal:</span>
                      <span className="font-mono text-gray-700">${(subtotal).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between w-full max-w-[200px] text-xs">
                      <span className="text-gray-400">IVA (16%):</span>
                      <span className="font-mono text-gray-700">${(taxes).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between w-full max-w-[200px] text-base font-bold border-t pt-2 mt-1">
                      <span className="text-gray-900 font-display">Total Cobrado:</span>
                      <span className="font-mono text-indigo-600">${receiptData.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 flex gap-2.5 text-xs text-emerald-800 leading-relaxed">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <p>El inventario ha sido actualizado automáticamente. Se han restado las cantidades de la base de datos local.</p>
                  </div>
                </div>

                {/* Operations bar */}
                <div className="bg-gray-50 border-t p-4 flex flex-col sm:flex-row gap-3 justify-end items-center">
                  <button
                    onClick={handlePrint}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 flex items-center justify-center gap-1.5 hover:bg-gray-150 rounded-xl transition-colors cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimir Recibo
                  </button>

                  <button
                    onClick={onCancel} // This behaves as 'Close / Back to Catalog'
                    className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl text-center shadow-xs cursor-pointer"
                  >
                    Seguir Comprando
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN: Real-time Order Summary (Visible only outside of Zen Mode) */}
        {!isZenMode && (
          <div className="lg:col-span-5" id="right-summary-column">
            <div className="bg-white border border-gray-150 rounded-3xl p-6 space-y-6 sticky top-6">
              <h4 className="font-bold text-gray-900 font-display text-base pb-3 border-b border-gray-100 flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-indigo-500" /> Esbozo del Pedido
              </h4>

              {/* List scrollbar with items detail */}
              <div className="max-h-[220px] overflow-y-auto space-y-4 pr-1 animate-fadeIn">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex gap-3 justify-between items-start text-xs">
                    <div className="flex gap-2.5 items-center">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 object-cover rounded-lg bg-gray-50 shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-gray-900 line-clamp-1">{item.product.name}</p>
                        <p className="text-gray-400 font-mono mt-0.5">
                          ${item.product.price.toFixed(2)} x {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-gray-800 shrink-0">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price list breaks */}
              <div className="space-y-2 border-t pt-4 text-xs font-sans">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span className="font-mono text-gray-700">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>IVA (16% de impuestos)</span>
                  <span className="font-mono text-gray-700">${taxes.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 text-sm border-t pt-3 mt-1 font-display">
                  <span>Total Estimado</span>
                  <span className="font-mono text-indigo-600 text-base">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
