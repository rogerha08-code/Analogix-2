import redmi from "@/assets/redmi.png";
import poco from "@/assets/poco.png";
import s22 from "@/assets/s22.png";
import s23 from "@/assets/s23.png";
import s24 from "@/assets/s24.png";
import a56 from "@/assets/a56.png";
import iphone13 from "@/assets/iphone13.png";
import iphone14 from "@/assets/iphone14.png";

export const products: Product[] = [
  {
    id: "redmi",
    name: "Redmi Note 13",
    brand: "XIAOMI",
    image: redmi,
    price: 249,
    oldPrice: null,
    offer: false,
    description: "Pantalla AMOLED de 6.67\", cámara de 108 MP y batería de 5,000 mAh con carga rápida. Ideal para el día a día.",
    colors: ["Negro", "Azul", "Blanco"],
  },
  {
    id: "poco",
    name: "POCO X6",
    brand: "POCO",
    image: poco,
    price: 279,
    oldPrice: null,
    offer: false,
    description: "Potencia para juegos con pantalla de 120 Hz, cámara de 64 MP con OIS y carga turbo de 67 W.",
    colors: ["Negro", "Amarillo"],
    storage: [256, 512], // no está en los catálogos completos
  },
  {
    id: "s22",
    name: "Galaxy S22",
    brand: "SAMSUNG",
    image: s22,
    price: 449,
    oldPrice: null,
    offer: false,
    description: "Flagship compacto con cámara nocturna de 50 MP, pantalla Dynamic AMOLED 2X y diseño premium.",
    colors: ["Negro", "Blanco", "Verde"],
  },
  {
    id: "s23",
    name: "Galaxy S23",
    brand: "SAMSUNG",
    image: s23,
    price: 599,
    oldPrice: null,
    offer: false,
    description: "Snapdragon 8 Gen 2, cámara de 50 MP con gran angular y batería para todo el día.",
    colors: ["Crema", "Negro", "Lavanda"],
  },
  {
    id: "s24",
    name: "Galaxy S24",
    brand: "SAMSUNG",
    image: s24,
    price: 749,
    oldPrice: null,
    offer: false,
    description: "Galaxy AI integrada, pantalla de 120 Hz ultra brillante y armazón de titanio. Lo más nuevo de Samsung.",
    colors: ["Gris titanio", "Negro", "Violeta"],
  },
  {
    id: "a56",
    name: "Galaxy A56",
    brand: "SAMSUNG",
    image: a56,
    price: 399,
    oldPrice: null,
    offer: false,
    description: "El equilibrio perfecto: pantalla Super AMOLED de 6.7\", cámara de 50 MP y 6 años de actualizaciones.",
    colors: ["Lavanda", "Negro", "Verde"],
  },
  {
    id: "iphone13",
    name: "iPhone 13",
    brand: "APPLE",
    image: iphone13,
    price: 549,
    oldPrice: null,
    offer: false,
    description: "Chip A15 Bionic, sistema de doble cámara con modo Cine y pantalla Super Retina XDR de 6.1\".",
    colors: ["Medianoche", "Blanco estelar", "Rojo"],
  },
  {
    id: "iphone14",
    name: "iPhone 14",
    brand: "APPLE",
    image: iphone14,
    price: 649,
    oldPrice: null,
    offer: false,
    description: "Detección de choques, cámara principal mejorada con Photonic Engine y batería para todo el día.",
    colors: ["Azul", "Medianoche", "Blanco estelar"],
  },
];

export type Product = {
  id: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  oldPrice: number | null;
  offer: boolean;
  description: string;
  colors: string[];
  /** Tamaños de almacenamiento disponibles (si no se indica, se busca en los catálogos por nombre). */
  storage?: number[];
  storagePrices?: Record<string, number>;
};

export { formatPrice } from "@/lib/currency";
