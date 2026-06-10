# ⚜️ Sinergix — Ecosistema de Comercio Premium & Asistencia IA

¡Bienvenido a **Sinergix**! Una sofisticada e inmersiva boutique tecnológica diseñada con los más altos estándares de desarrollo visual y técnico. Este proyecto implementa una arquitectura full-stack moderna (React + Express) que combina un catálogo interactivo con venta cruzada computada, una pasarela de pago interactiva con tarjetas holográficas en 3D, una consola de auditoría/administrador de inventario en tiempo real, de la mano de un asistente inteligente integrado mediante el SDK oficial de **Google Gemini API**.

---

## 🎨 Filosofía de Diseño y Experiencia de Usuario (UX)

Sinergix rompe el molde de los comercios electrónicos tradicionales. Basándose en un estilo moderno y minimalista, la interfaz gira en torno a:
- **Tema Slate & High-Contrast**: Uso elegante de grises profundos, verdes esmeralda para el stock y acentos índigo para las llamadas a la acción.
- **Tipografía Editorial**: Títulos visuales con gran presencia pareados con fuentes monoespaciadas para los códigos SKU y la pasarela financiera.
- **Transiciones e Interacciones Fluídas**: Animaciones de entrada escalonadas y efectos de rebote controlados gracias a `motion/react` (Framer Motion).
- **Consistencia Visual**: Tarjetas con bordes sutiles, generoso espacio negativo y ausencia de ruido visual innecesario ("anti-AI slop").

---

## 🚀 Arquitectura Técnica y Capacidades

Este ecosistema ha sido concebido para funcionar tanto de manera local óptima como desplegado en contenedores de **Cloud Run** dentro de AI Studio, apoyándose en las siguientes características:

### 1. Front-end Interactiva (Single-Page Application)
- **Vite + React 18 (TypeScript)**: Rendimiento sobresaliente con tipado estricto en todas las interacciones de inventario, carrito y pasarela.
- **Tailwind CSS**: Estilizado utility-first optimizado para pantallas retina y dispositivos móviles.
- **Visualizador de Ecosistemas de Accesorios**: Los accesorios de bajo costo están ocultos del catálogo general por defecto, pero se revelan automáticamente de forma inteligente en el catálogo interno de un producto compatible, o como recomendación interactiva de compra ("*Completa tu ecosistema*") directo dentro del carrito lateral si tienes su host compatible añadido.

### 2. Pasarela Interactiva "Masiv-Pay™" (3D Credit Card Gateway)
- **Flipping Holográfico de Tarjeta**: Simulación fotorrealista en 3D interactiva de la tarjeta de crédito que se gira automáticamente bocabajo al enfocar el código CVV, y hacia adelante al escribir datos del tarjetahabiente.
- **Nivel de Membresía Dinámico**: Las tarjetas cambian de diseño, patrones vectoriales, colores metálicos y detalles visuales instantáneamente según el tier seleccionado: **Clásica**, **Platino**, **Negra** y **Cripto**.
- **Seguridad visual avanzada**: Ocultamiento inteligente de datos de seguridad en tiempo real.

### 3. Servidor Full-Stack (Express.js)
Un servidor personalizado robusto que gestiona:
- **Modo Híbrido**: Sirve el servidor de desarrollo bajo Vite Middleware en tiempo local y sirve los archivos distribuidos optimizados estáticos en producción.
- **Compilación de Alta Eficiencia**: Diseñado mediante un script para compilar el backend TypeScript en un único archivo CJS autónomo en `dist/server.cjs` a través de `esbuild`, resolviendo paths relativos en tiempo de construcción y previniendo caídas en producción.
- **Backend Seguro**: Canaliza las peticiones de inteligencia artificial, manteniendo las claves de API resguardadas en el lado del servidor sin fugas al navegador.

### 4. Inteligencia Artificial: "Sinergix AI"
Utiliza el SDK oficial moderno `@google/genai` para habilitar un chatbot inteligente integrado con el modelo `gemini-3.5-flash`:
- **Instrucciones de Sistema Exclusivas**: Equipado con el catálogo real del backend en formato JSON estructurado. Reconoce las compatibilidades de accesorios, recomienda tácticas de cross-selling y asiste amablemente si un producto no tiene stock, proponiendo alternativas personalizadas para el usuario.
- **Markdown Directo**: Renderizador optimizado a nivel visual con formateador personalizado de negritas aplicadas, viñetas de lista, y diseño compacto scannable adaptado a dispositivos móviles.

---

## 📂 Estructura Principal del Proyecto

```text
├── package.json               # Configuración de dependencias, scripts de dev/construcción y producción.
├── server.ts                  # Servidor Express, endpoints de chat de IA y control híbrido de activos.
├── vite.config.ts             # Configuración de bundles de Vite para React.
├── .env.example               # Estructura requerida para variables de entorno (ej: GEMINI_API_KEY).
├── index.html                 # Punto de entrada HTML.
└── src/
    ├── main.tsx               # Index de ejecución principal del cliente React.
    ├── App.tsx                # Layout unificado de la aplicación, carritos y orquestación de compras.
    ├── data.ts                # Base de datos local inicial de productos, accesorios y compatibilidades estructuradas.
    ├── types.ts               # Interfaces TypeScript estrictas compartidas globalmente.
    └── components/
        ├── AIChatBot.tsx      # Interfaz de conversación e interacción flotante con Sinergix AI.
        ├── ProductCatalog.tsx # Catálogo premium de productos, filtros avanzados y accesorios emparejados.
        ├── PaymentGateway.tsx # Pasarela financiera Masiv-Pay con tarjeta giratoria interactiva en 3D.
        └── InventoryManager.tsx # Panel de Administración, monitoreo de stock en vivo y consola de logs.
```

---

## 🔧 Instalación y Puesta en Marcha

Sigue estas sencillas instrucciones para arrancar Sinergix en tu máquina local:

### 1. Prerrequisitos
Asegúrate de poseer Node.js (versión 18 o superior) y npm en tu computadora.

### 2. Configurar Variables de Entorno
Crea un archivo `.env` en la raíz del proyecto guiándote del ejemplo provisto en `.env.example`:

```env
# Clave oficial de API de Google Gemini para habilitar el agente de ventas
GEMINI_API_KEY=tu_clave_de_gemini_aqui
```

### 3. Instalar Dependencias
Ejecuta la descarga e instalación de los módulos necesarios para compilar y ejecutar el ecosistema:

```bash
npm install
```

### 4. Ejecutar en Entorno de Desarrollo (Dev Mode)
Inicia el servidor local de desarrollo con recargas en vivo:

```bash
npm run dev
```
*Esto encenderá el servidor en el puerto **3000** (por defecto en el ecosistema).*

### 5. Compilar y Arrancar en Producción (Build & Run)
Si deseas simular al 100% el comportamiento idéntico al de los servidores distribuidos en la nube en producción:

```bash
# Compila los estáticos del cliente y empaqueta server.ts en un bundle CJS seguro
npm run build

# Levanta el servidor Express compilado interpretando los archivos de dist/
npm start
```

---

## ⚡ Calidad de Código y Mantenibilidad

- **Verificación Continua**: El proyecto cuenta con un sistema integrado de chequeo mediante `tsc --noEmit` para garantizar la máxima seguridad en tipos estáticos de TypeScript ante cualquier edición.
- **Control Antidependencias**: El linter pasará limpio ante cada cambio.
- **Control de re-renderizados**: Todos los manejadores de estado, timers y dependencias en los hooks de react de los componentes de carritos flotantes han sido estabilizados con precisión para evitar loops infinitos y conservar recursos críticos de rendimiento.

---
 Desarrollado con esmero y diseño premium por el asistente de **AI Studio**. ¡Disfruta la experiencia inmersiva de compra inteligente en Sinergix!
