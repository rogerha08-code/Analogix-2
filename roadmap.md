# Roadmap — AnalogixTech

## Completado
- [x] Página en negro con detalles rojos y blancos
- [x] Entrada animada con logo (corta, ~1.8s)
- [x] Carrusel con las 3 diapositivas originales (próximo iPhone, Galaxy S24, ofertas) y un solo botón "Ver productos"
- [x] Cabecera más grande con Productos, Ofertas, Opiniones, Categorías, Contacto y carrito
- [x] 8 celulares con precios, fotos en alta resolución (704×944) y animación de borde solo al pasar el cursor
- [x] Detalle de producto grande: descripción, selector de color, cantidad y fondo oscuro difuminado
- [x] Carrito lateral con cantidades, color, eliminar y total
- [x] Sección de ofertas (6 modelos) con etiqueta de fuego
- [x] Comentarios sin reseñas inventadas; estado vacío hasta recibir opiniones verificadas
- [x] Sección Categorías: iPhone, Samsung, Google Pixel, Tablets, Relojes inteligentes, Audífonos, Consolas
- [x] Página independiente de iPhone: 24 modelos, fotos de Apple, búsqueda automática, filtros verificados, banner con frases, tarjetas progresivas, selección de color/capacidad y enlaces al inicio
- [x] Fotos recuperadas de los 24 modelos, iPhone 13/14 del ZIP, fondos exteriores blancos eliminados, RAM eliminada, precios de ejemplo, 6 ofertas y 3 comentarios ficticios identificados
- [x] Palabra “ejemplo” retirada de la página; opiniones siguen identificadas como ficticias y foto del SE 2020 recoloreada azul y comprobada
- [x] Catálogo Samsung en /samsung: 24 modelos, series A/S/Z, 24 fotos comprobadas, búsqueda, filtros, banner animado, 8 ofertas y opiniones ficticias identificadas
- [x] Zona de relojes inteligentes en /relojes: 24 modelos de 7 marcas (Apple, Samsung, Google, Xiaomi, Huawei, Garmin, Amazfit), búsqueda, filtros, ofertas, carrito y carpeta de fotos src/assets/relojes con LEEME.txt
- [x] Zona de consolas en /consolas: 15 modelos de 7 marcas (Sony, Microsoft, Nintendo, Valve, ASUS, Lenovo, MSI) en el orden pedido, búsqueda, filtros, ofertas, carrito y carpeta de fotos src/assets/consolas con LEEME.txt
- [x] Zona de audífonos en /audifonos: 15 modelos de 9 marcas (Apple, Sony, JBL, Beats, Bose, Huawei, Soundcore, Skullcandy, Sennheiser) en el orden pedido, búsqueda, filtros, ofertas, carrito y carpeta de fotos src/assets/audifonos con LEEME.txt
- [x] Zona de cuenta en /cuenta: registro, inicio de sesión, aviso de responsabilidad obligatorio, datos de contacto/entrega y tarjeta (solo titular, vencimiento y últimos 4 dígitos), botón de cuenta en todas las cabeceras y autocompletado en Finalizar compra
- [x] Zona de tablets en /tablets: 16 modelos de 6 marcas (Apple, Samsung, Xiaomi, Lenovo, Huawei, Honor), búsqueda, filtros, ofertas, carrito y carpeta de fotos src/assets/tablets con LEEME.txt
- [x] Cuenta: "Iniciar sesión" en lugar de "Entrar", beneficios del registro más arriba y barra de "Perfil completado" oculta al llegar al 100%
- [x] Zona de reseñas en /resenas: con sesión iniciada y el código de compra (el número de pedido AX-########), el cliente reseña cada producto de esa compra una sola vez; las reseñas se muestran en un carrusel (inicio y /resenas) con la etiqueta "Compra verificada"
- [x] Banners con imagen sin fondo en Android, Consolas, Tablets, Relojes y Audífonos

## Pendiente (espera datos del usuario)
- [ ] Revisar imágenes pixeladas, recuperar originales nítidos y entregar ZIP local actualizado
- [ ] Precios, descuentos, disponibilidad y valoraciones reales del catálogo iPhone para reemplazar los ejemplos
- [ ] Precios y modelos reales de la tienda (los actuales son inventados)
- [x] Cuentas reales con servidor y base de datos (Supabase Auth + tablas, ver supabase_schema.sql)
- [ ] Guardar tarjetas de verdad mediante la pasarela de pago (tokenización); el número completo y el CVV no se guardan
- [ ] Revisión legal del aviso de responsabilidad (src/lib/account.ts)
- [ ] Pago real en "Finalizar compra" (hoy muestra aviso de "pronto")
- [ ] Fotos de los relojes en src/assets/relojes (ver LEEME.txt) y precios reales
- [ ] Fotos de las consolas en src/assets/consolas (ver LEEME.txt) y precios reales
- [ ] Fotos de los audífonos en src/assets/audifonos (ver LEEME.txt) y precios reales
- [ ] Fotos de las tablets en src/assets/tablets (ver LEEME.txt) y precios reales
- [x] Códigos de compra y reseñas validados en la base de datos (funciones check_purchase_code y submit_review)
- [ ] Moderación de reseñas (hoy el administrador puede borrarlas pero no aprobarlas antes de publicarse)
