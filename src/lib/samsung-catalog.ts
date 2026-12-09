const image0 = { url: "/images/samsung/galaxy-a14.png" };
const image1 = { url: "/images/samsung/galaxy-a15.png" };
const image2 = { url: "/images/samsung/galaxy-a16.png" };
const image3 = { url: "/images/samsung/galaxy-a25.png" };
const image4 = { url: "/images/samsung/galaxy-a26.png" };
const image5 = { url: "/images/samsung/galaxy-a34.png" };
const image6 = { url: "/images/samsung/galaxy-a35.png" };
const image7 = { url: "/images/samsung/galaxy-a36.png" };
const image8 = { url: "/images/samsung/galaxy-a54.png" };
const image9 = { url: "/images/samsung/galaxy-a55.png" };
const image10 = { url: "/images/samsung/galaxy-a56.png" };
const image11 = { url: "/images/samsung/galaxy-s21.png" };
const image12 = { url: "/images/samsung/galaxy-s21-ultra.png" };
const image13 = { url: "/images/samsung/galaxy-s22.png" };
const image14 = { url: "/images/samsung/galaxy-s22-ultra.png" };
const image15 = { url: "/images/samsung/galaxy-s23.png" };
const image16 = { url: "/images/samsung/galaxy-s23-ultra.png" };
const image17 = { url: "/images/samsung/galaxy-s24.png" };
const image18 = { url: "/images/samsung/galaxy-s24-ultra.png" };
const image19 = { url: "/images/samsung/galaxy-s25.png" };
const image20 = { url: "/images/samsung/galaxy-s25-ultra.png" };
const image21 = { url: "/images/samsung/galaxy-z-flip6.png" };
const image22 = { url: "/images/samsung/galaxy-z-flip7.png" };
const image23 = { url: "/images/samsung/galaxy-z-fold7.png" };
import type { SamsungPhone } from "./samsung-filters";

// Model specifications: linked model references. A14/A15 are 5G variants; A16 is 4G.
// Prices and discounts are sample values pending store confirmation.
export const samsungPhones: SamsungPhone[] = [
  {
    "id": "galaxy-a14",
    "name": "Samsung Galaxy A14",
    "series": "A",
    "storage": [
      64,
      128
    ],
    "colors": [
      "Negro",
      "Plata",
      "Verde",
      "Rojo oscuro"
    ],
    "screen": 6.6,
    "chip": null,
    "fiveG": true,
    "price": 149,
    "oldPrice": 179,
    "source": "https://www.gsmarena.com/samsung_galaxy_a14-12151.php",
    "image": image0.url
  },
  {
    "id": "galaxy-a15",
    "name": "Samsung Galaxy A15",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Azul negro",
      "Azul",
      "Amarillo"
    ],
    "screen": 6.5,
    "chip": null,
    "fiveG": true,
    "price": 179,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a15-12637.php",
    "image": image1.url
  },
  {
    "id": "galaxy-a16",
    "name": "Samsung Galaxy A16",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Verde claro",
      "Gris"
    ],
    "screen": 6.7,
    "chip": null,
    "fiveG": false,
    "price": 199,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a16-13383.php",
    "image": image2.url
  },
  {
    "id": "galaxy-a25",
    "name": "Samsung Galaxy A25",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Azul",
      "Amarillo"
    ],
    "screen": 6.5,
    "chip": null,
    "fiveG": true,
    "price": 229,
    "oldPrice": 279,
    "source": "https://www.gsmarena.com/samsung_galaxy_a25-12555.php",
    "image": image3.url
  },
  {
    "id": "galaxy-a26",
    "name": "Samsung Galaxy A26",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Blanco",
      "Verde menta",
      "Rosa"
    ],
    "screen": 6.7,
    "chip": null,
    "fiveG": true,
    "price": 259,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a26-13679.php",
    "image": image4.url
  },
  {
    "id": "galaxy-a34",
    "name": "Samsung Galaxy A34",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Grafito",
      "Lima",
      "Plata",
      "Violeta"
    ],
    "screen": 6.6,
    "chip": null,
    "fiveG": true,
    "price": 279,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a34-12074.php",
    "image": image5.url
  },
  {
    "id": "galaxy-a35",
    "name": "Samsung Galaxy A35",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Azul marino",
      "Azul hielo",
      "Lila",
      "Limón"
    ],
    "screen": 6.6,
    "chip": null,
    "fiveG": true,
    "price": 299,
    "oldPrice": 349,
    "source": "https://www.gsmarena.com/samsung_galaxy_a35-12705.php",
    "image": image6.url
  },
  {
    "id": "galaxy-a36",
    "name": "Samsung Galaxy A36",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Blanco",
      "Lima",
      "Lavanda"
    ],
    "screen": 6.7,
    "chip": null,
    "fiveG": true,
    "price": 329,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a36-13497.php",
    "image": image7.url
  },
  {
    "id": "galaxy-a54",
    "name": "Samsung Galaxy A54",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Grafito",
      "Lima",
      "Blanco",
      "Violeta"
    ],
    "screen": 6.4,
    "chip": null,
    "fiveG": true,
    "price": 349,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a54-12070.php",
    "image": image8.url
  },
  {
    "id": "galaxy-a55",
    "name": "Samsung Galaxy A55",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Azul marino",
      "Azul hielo",
      "Lila",
      "Limón"
    ],
    "screen": 6.6,
    "chip": null,
    "fiveG": true,
    "price": 369,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_a55-12824.php",
    "image": image9.url
  },
  {
    "id": "galaxy-a56",
    "name": "Samsung Galaxy A56",
    "series": "A",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Grafito",
      "Gris claro",
      "Oliva",
      "Rosa"
    ],
    "screen": 6.7,
    "chip": null,
    "fiveG": true,
    "price": 399,
    "oldPrice": 449,
    "source": "https://www.samsung.com/uk/smartphones/galaxy-a/galaxy-a56-5g-awesome-graphite-256gb-sm-a566bzkceub/",
    "image": image10.url
  },
  {
    "id": "galaxy-s21",
    "name": "Samsung Galaxy S21",
    "series": "S",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Gris",
      "Blanco",
      "Violeta",
      "Rosa"
    ],
    "screen": 6.2,
    "chip": null,
    "fiveG": true,
    "price": 349,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s21_5g-10626.php",
    "image": image11.url
  },
  {
    "id": "galaxy-s21-ultra",
    "name": "Samsung Galaxy S21 Ultra",
    "series": "S",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Negro",
      "Plata"
    ],
    "screen": 6.8,
    "chip": null,
    "fiveG": true,
    "price": 499,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s21_ultra_5g-10596.php",
    "image": image12.url
  },
  {
    "id": "galaxy-s22",
    "name": "Samsung Galaxy S22",
    "series": "S",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Blanco",
      "Verde",
      "Oro rosa"
    ],
    "screen": 6.1,
    "chip": null,
    "fiveG": true,
    "price": 449,
    "oldPrice": 549,
    "source": "https://www.gsmarena.com/samsung_galaxy_s22_5g-11253.php",
    "image": image13.url
  },
  {
    "id": "galaxy-s22-ultra",
    "name": "Samsung Galaxy S22 Ultra",
    "series": "S",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Negro",
      "Blanco",
      "Verde",
      "Borgoña"
    ],
    "screen": 6.8,
    "chip": null,
    "fiveG": true,
    "price": 599,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s22_ultra_5g-11251.php",
    "image": image14.url
  },
  {
    "id": "galaxy-s23",
    "name": "Samsung Galaxy S23",
    "series": "S",
    "storage": [
      128,
      256
    ],
    "colors": [
      "Negro",
      "Crema",
      "Verde",
      "Lavanda"
    ],
    "screen": 6.1,
    "chip": null,
    "fiveG": true,
    "price": 599,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s23-12082.php",
    "image": image15.url
  },
  {
    "id": "galaxy-s23-ultra",
    "name": "Samsung Galaxy S23 Ultra",
    "series": "S",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Negro",
      "Crema",
      "Verde",
      "Lavanda"
    ],
    "screen": 6.8,
    "chip": null,
    "fiveG": true,
    "price": 799,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s23_ultra-12024.php",
    "image": image16.url
  },
  {
    "id": "galaxy-s24",
    "name": "Samsung Galaxy S24",
    "series": "S",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Negro",
      "Gris",
      "Violeta",
      "Amarillo"
    ],
    "screen": 6.2,
    "chip": null,
    "fiveG": true,
    "price": 749,
    "oldPrice": 829,
    "source": "https://www.gsmarena.com/samsung_galaxy_s24-12773.php",
    "image": image17.url
  },
  {
    "id": "galaxy-s24-ultra",
    "name": "Samsung Galaxy S24 Ultra",
    "series": "S",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio gris",
      "Titanio violeta",
      "Titanio amarillo"
    ],
    "screen": 6.8,
    "chip": null,
    "fiveG": true,
    "price": 949,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s24_ultra-12771.php",
    "image": image18.url
  },
  {
    "id": "galaxy-s25",
    "name": "Samsung Galaxy S25",
    "series": "S",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Azul marino",
      "Azul hielo",
      "Plata",
      "Verde menta"
    ],
    "screen": 6.2,
    "chip": null,
    "fiveG": true,
    "price": 849,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s25-13610.php",
    "image": image19.url
  },
  {
    "id": "galaxy-s25-ultra",
    "name": "Samsung Galaxy S25 Ultra",
    "series": "S",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio gris",
      "Titanio plata azul",
      "Titanio blanco plata"
    ],
    "screen": 6.9,
    "chip": null,
    "fiveG": true,
    "price": 1099,
    "oldPrice": null,
    "source": "https://www.gsmarena.com/samsung_galaxy_s25_ultra-13322.php",
    "image": image20.url
  },
  {
    "id": "galaxy-z-flip6",
    "name": "Samsung Galaxy Z Flip6",
    "series": "Z",
    "storage": [
      256,
      512
    ],
    "colors": [
      "Plata",
      "Azul",
      "Verde menta",
      "Amarillo"
    ],
    "screen": 6.7,
    "chip": null,
    "fiveG": true,
    "price": 799,
    "oldPrice": 899,
    "source": "https://www.gsmarena.com/samsung_galaxy_z_flip6-13192.php",
    "image": image21.url
  },
  {
    "id": "galaxy-z-flip7",
    "name": "Samsung Galaxy Z Flip7",
    "series": "Z",
    "storage": [
      256,
      512
    ],
    "colors": [
      "Azul",
      "Negro",
      "Rojo coral"
    ],
    "screen": 6.9,
    "chip": null,
    "fiveG": true,
    "price": 999,
    "oldPrice": null,
    "source": "https://www.samsung.com/us/smartphones/galaxy-z-flip7/",
    "image": image22.url
  },
  {
    "id": "galaxy-z-fold7",
    "name": "Samsung Galaxy Z Fold7",
    "series": "Z",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Azul",
      "Negro",
      "Plata"
    ],
    "screen": 8.0,
    "chip": null,
    "fiveG": true,
    "price": 1799,
    "oldPrice": 1999,
    "source": "https://www.samsung.com/us/smartphones/galaxy-z-fold7/",
    "image": image23.url
  }
];
