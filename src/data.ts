import { Product, Category } from './types';

export const INITIAL_CATEGORIES: Category[] = [
  { id: '1', name: 'Tecnología', slug: 'tecnologia' },
  { id: '2', name: 'Hogar Inteligente', slug: 'hogar' },
  { id: '3', name: 'Estilo de Vida', slug: 'estilo' },
  { id: '4', name: 'Productividad', slug: 'productividad' }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Auriculares Active ANC',
    description: 'Auriculares de diadema inalámbricos con cancelación activa de ruido adaptativa, autonomía de 45 horas y sonido de alta fidelidad con graves profundos.',
    price: 189.99,
    category: 'tecnologia',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600',
    stock: 12,
    initialStock: 25
  },
  {
    id: 'prod-002',
    name: 'Teclado Mecánico Compacto',
    description: 'Teclado mecánico premium con interruptores táctiles silenciosos, retroiluminación RGB personalizable y chasis de aluminio pulido. Excelente sensación de escritura.',
    price: 129.50,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=600',
    stock: 8,
    initialStock: 15
  },
  {
    id: 'prod-003',
    name: 'Altavoz Inteligente Aura',
    description: 'Altavoz inteligente con asistente de voz integrado, sonido de 360 grados, conectividad WiFi/Bluetooth y luz ambiental dinámica que se sincroniza con tus listas de reproducción.',
    price: 79.99,
    category: 'hogar',
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&q=80&w=600',
    stock: 4, // Trigger a low stock alert out of the box (threshold is 5)
    initialStock: 20
  },
  {
    id: 'prod-004',
    name: 'Cargador Inalámbrico Mag3',
    description: 'Base de carga rápida inalámbrica de 15W integrada con diseño ultrafino de cuero vegano y base antideslizante para cargar smartphone, auriculares y smartwatch simultáneamente.',
    price: 49.99,
    category: 'tecnologia',
    image: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?auto=format&fit=crop&q=80&w=600',
    stock: 18,
    initialStock: 30
  },
  {
    id: 'prod-005',
    name: 'Monitor UltraWide 34"',
    description: 'Monitor curvo de 34 pulgadas con resolución ultrawide, tasa de refresco de 144Hz y panel IPS con cobertura del 99% sRGB. Ideal para programar y maximizar la productividad.',
    price: 449.00,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=600',
    stock: 3, // Trigger low stock
    initialStock: 10
  },
  {
    id: 'prod-006',
    name: 'Mesa de Café Minimalista',
    description: 'Mesa de centro contemporánea fabricada en madera de roble sostenible y patas de acero negro texturizado. Almacenamiento oculto para mandos y cables.',
    price: 210.00,
    category: 'hogar',
    image: 'https://images.unsplash.com/photo-1581428982868-e410dd047a90?auto=format&fit=crop&q=80&w=600',
    stock: 6,
    initialStock: 8
  },
  {
    id: 'prod-007',
    name: 'Botella Térmica Inteligente',
    description: 'Botella de acero inoxidable con pantalla térmica LED en la tapa que indica la temperatura exacta del líquido, con recordatorios inteligentes para beber agua e hidratarte.',
    price: 34.50,
    category: 'estilo',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=600',
    stock: 25,
    initialStock: 50
  },
  {
    id: 'prod-008',
    name: 'Mochila Impermeable Urbana',
    description: 'Mochila ergonómica repelente al agua para portátil de 16 pulgadas, con compartimentos de seguridad ocultos, puerto de carga USB exterior y bolsillos de acceso rápido.',
    price: 85.00,
    category: 'estilo',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600',
    stock: 0, // Out of stock out of the box to demo restock functionality!
    initialStock: 12
  },
  {
    id: 'acc-001',
    name: 'Almohadillas de Gel Confort',
    description: 'Almohadillas de gel refrigerante transpirables, ideales para largas sesiones de uso con tus Auriculares Active ANC.',
    price: 24.99,
    category: 'tecnologia',
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&q=80&w=600',
    stock: 15,
    initialStock: 25,
    isAccessory: true,
    compatibleWith: ['prod-001']
  },
  {
    id: 'acc-002',
    name: 'Estuche Rígido Nomad Carbon',
    description: 'Estuche reforzado de fibra de carbono resistente al agua con cremallera termosellada para tus auriculares.',
    price: 19.99,
    category: 'tecnologia',
    image: 'https://images.unsplash.com/photo-1608156639585-b3a032ef9689?auto=format&fit=crop&q=80&w=600',
    stock: 20,
    initialStock: 30,
    isAccessory: true,
    compatibleWith: ['prod-001']
  },
  {
    id: 'acc-003',
    name: 'Reposamuñecas Ergonómico de Gel',
    description: 'Base ergonómica con memory foam y acabado antideslizante, diseñada a la medida exacta de tu Teclado Mecánico.',
    price: 29.99,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&q=80&w=600',
    stock: 12,
    initialStock: 15,
    isAccessory: true,
    compatibleWith: ['prod-002']
  },
  {
    id: 'acc-004',
    name: 'Cable USB-C de Nylon Trenzado 2m',
    description: 'Cable reforzado de nylon trenzado con conductores de kevlar de alta velocidad (100W PD), el complemento perfecto para tus periféricos de productividad.',
    price: 14.99,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&q=80&w=600',
    stock: 40,
    initialStock: 50,
    isAccessory: true,
    compatibleWith: ['prod-001', 'prod-002', 'prod-004']
  },
  {
    id: 'acc-005',
    name: 'Base Metálica Ajustable Aura',
    description: 'Soporte de aluminio cepillado con almohadillas amortiguadoras acústicas, perfecto para realzar el diseño del Altavoz Aura.',
    price: 25.00,
    category: 'hogar',
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&q=80&w=600',
    stock: 8,
    initialStock: 15,
    isAccessory: true,
    compatibleWith: ['prod-003']
  },
  {
    id: 'acc-006',
    name: 'Cargador de Pared GaN 65W Ultra',
    description: 'Cargador compacto de nitruro de galio de alta eficiencia de triple puerto, ideal para alimentar a máxima velocidad el Cargador Inalámbrico Mag3.',
    price: 39.99,
    category: 'tecnologia',
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80&w=600',
    stock: 18,
    initialStock: 30,
    isAccessory: true,
    compatibleWith: ['prod-004']
  },
  {
    id: 'acc-007',
    name: 'Brazo Hidráulico Articulado Pro',
    description: 'Brazo de soporte para monitor con pistón de gas de alta resistencia, rotación 360 y organización de cables integrada, ideal para tu Monitor UltraWide.',
    price: 69.99,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=600',
    stock: 7,
    initialStock: 10,
    isAccessory: true,
    compatibleWith: ['prod-005']
  },
  {
    id: 'acc-008',
    name: 'Tira LED RGB Ambient Inteligente',
    description: 'Iluminación inmersiva trasera reactiva mediante USB para tu pantalla curva de 34", compatible con sincronización de imagen.',
    price: 22.50,
    category: 'productividad',
    image: 'https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&q=80&w=600',
    stock: 25,
    initialStock: 30,
    isAccessory: true,
    compatibleWith: ['prod-005']
  },
  {
    id: 'acc-009',
    name: 'Posavasos Térmicos Sinergix',
    description: 'Set de 4 posavasos de silicona premium texturizada y base magnética, ideales para proteger tu Mesa de Café Minimalista.',
    price: 18.00,
    category: 'hogar',
    image: 'https://images.unsplash.com/photo-1581428982868-e410dd047a90?auto=format&fit=crop&q=80&w=600',
    stock: 30,
    initialStock: 50,
    isAccessory: true,
    compatibleWith: ['prod-006']
  },
  {
    id: 'acc-010',
    name: 'Sanitizador UV Recargable Sinergix',
    description: 'Cepillo avanzado con base emisora de luz UV-C para mantener tu Botella Térmica libre de bacterias y olores de manera autónoma.',
    price: 15.99,
    category: 'estilo',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=600',
    stock: 15,
    initialStock: 20,
    isAccessory: true,
    compatibleWith: ['prod-007']
  },
  {
    id: 'acc-011',
    name: 'Bolsa Organizadora de Cables Pro',
    description: 'Estuche organizador de accesorios súper compacto de nylon balístico resistente al agua, diseñado para encajar a la perfección en tu Mochila Urbana.',
    price: 19.50,
    category: 'estilo',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600',
    stock: 22,
    initialStock: 30,
    isAccessory: true,
    compatibleWith: ['prod-008']
  }
];

