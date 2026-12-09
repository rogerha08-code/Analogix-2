import se2020Image from "@/assets/iphone-se-2020-blue.png";
const image1 = { url: "/images/iphone-cutouts/iphone-se-2022-cutout.png" };
const image2 = { url: "/images/iphone-cutouts/iphone-11-cutout.png" };
const image3 = { url: "/images/iphone-cutouts/iphone-11-pro-cutout.png" };
const image4 = { url: "/images/iphone-cutouts/iphone-11-pro-max-cutout.png" };
const image5 = { url: "/images/iphone-cutouts/iphone-12-cutout.png" };
const image6 = { url: "/images/iphone-cutouts/iphone-12-mini-cutout.png" };
const image7 = { url: "/images/iphone-cutouts/iphone-12-pro-cutout.png" };
const image8 = { url: "/images/iphone-cutouts/iphone-12-pro-max-cutout.png" };
const image9 = { url: "/images/iphone-cutouts/iphone-13-cutout.png" };
const image10 = { url: "/images/iphone-cutouts/iphone-13-mini-cutout.png" };
const image11 = { url: "/images/iphone-cutouts/iphone-13-pro-cutout.png" };
const image12 = { url: "/images/iphone-cutouts/iphone-13-pro-max-cutout.png" };
const image13 = { url: "/images/iphone-cutouts/iphone-14-cutout.png" };
const image14 = { url: "/images/iphone-cutouts/iphone-14-plus-cutout.png" };
const image15 = { url: "/images/iphone-cutouts/iphone-14-pro-cutout.png" };
const image16 = { url: "/images/iphone-cutouts/iphone-14-pro-max-cutout.png" };
const image17 = { url: "/images/iphone-cutouts/iphone-15-cutout.png" };
const image18 = { url: "/images/iphone-cutouts/iphone-15-plus-cutout.png" };
const image19 = { url: "/images/iphone-cutouts/iphone-15-pro-cutout.png" };
const image20 = { url: "/images/iphone-cutouts/iphone-15-pro-max-cutout.png" };
const image21 = { url: "/images/iphone-cutouts/iphone-16-cutout.png" };
const image22 = { url: "/images/iphone-cutouts/iphone-16-pro-cutout.png" };
const image23 = { url: "/images/iphone-cutouts/iphone-16-pro-max-cutout.png" };
import type { IPhone } from "./iphone-filters";

// Colors, capacities and screen sizes: Apple model identification and linked specifications.
// Prices and discounts are user-authorized demo values, not confirmed store prices.
export const iphones: IPhone[] = [
  {
    "id": "iphone-se-2020",
    "name": "iPhone SE (2020)",
    "storage": [
      64,
      128,
      256
    ],
    "colors": [
      "Blanco",
      "Negro",
      "(PRODUCT)RED"
    ],
    "source": "https://support.apple.com/kb/SP820?locale=es_ES",
    "screen": 4.7,
    "chip": "A13 Bionic",
    "fiveG": false,
    "price": 149,
    "oldPrice": null,
    "image": se2020Image
  },
  {
    "id": "iphone-se-2022",
    "name": "iPhone SE (2022)",
    "storage": [
      64,
      128,
      256
    ],
    "colors": [
      "(PRODUCT)RED",
      "Blanco estrella",
      "Medianoche"
    ],
    "source": "https://support.apple.com/kb/SP867?locale=es_ES",
    "screen": 4.7,
    "chip": null,
    "fiveG": null,
    "price": 249,
    "oldPrice": null,
    "image": image1.url
  },
  {
    "id": "iphone-11",
    "name": "iPhone 11",
    "storage": [
      64,
      128,
      256
    ],
    "colors": [
      "Malva",
      "Verde",
      "Amarillo",
      "Negro",
      "Blanco",
      "(PRODUCT)RED"
    ],
    "source": "https://support.apple.com/kb/SP804?locale=es_ES",
    "screen": 6.1,
    "chip": "A13 Bionic",
    "fiveG": false,
    "price": 299,
    "oldPrice": 349,
    "image": image2.url
  },
  {
    "id": "iphone-11-pro",
    "name": "iPhone 11 Pro",
    "storage": [
      64,
      256,
      512
    ],
    "colors": [
      "Plata",
      "Gris espacial",
      "Oro",
      "Verde noche"
    ],
    "source": "https://support.apple.com/kb/SP805?locale=es_ES",
    "screen": 5.8,
    "chip": "A13 Bionic",
    "fiveG": false,
    "price": 349,
    "oldPrice": null,
    "image": image3.url
  },
  {
    "id": "iphone-11-pro-max",
    "name": "iPhone 11 Pro Max",
    "storage": [
      64,
      256,
      512
    ],
    "colors": [
      "Plata",
      "Gris espacial",
      "Oro",
      "Verde noche"
    ],
    "source": "https://support.apple.com/kb/SP806?locale=es_ES",
    "screen": 6.5,
    "chip": "A13 Bionic",
    "fiveG": false,
    "price": 399,
    "oldPrice": null,
    "image": image4.url
  },
  {
    "id": "iphone-12",
    "name": "iPhone 12",
    "storage": [
      64,
      128,
      256
    ],
    "colors": [
      "Negro",
      "Blanco",
      "(PRODUCT)RED",
      "Verde",
      "Azul",
      "Morado"
    ],
    "source": "https://support.apple.com/kb/SP830?locale=es_ES",
    "screen": 6.1,
    "chip": "A14 Bionic",
    "fiveG": true,
    "price": 399,
    "oldPrice": 449,
    "image": image5.url
  },
  {
    "id": "iphone-12-mini",
    "name": "iPhone 12 mini",
    "storage": [
      64,
      128,
      256
    ],
    "colors": [
      "Negro",
      "Blanco",
      "(PRODUCT)RED",
      "Verde",
      "Azul",
      "Morado"
    ],
    "source": "https://support.apple.com/kb/SP829?locale=es_ES",
    "screen": 5.4,
    "chip": "A14 Bionic",
    "fiveG": true,
    "price": 349,
    "oldPrice": null,
    "image": image6.url
  },
  {
    "id": "iphone-12-pro",
    "name": "iPhone 12 Pro",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Plata",
      "Grafito",
      "Oro",
      "Azul pacífico"
    ],
    "source": "https://support.apple.com/kb/SP831?locale=es_ES",
    "screen": 6.1,
    "chip": "A14 Bionic",
    "fiveG": true,
    "price": 449,
    "oldPrice": null,
    "image": image7.url
  },
  {
    "id": "iphone-12-pro-max",
    "name": "iPhone 12 Pro Max",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Plata",
      "Grafito",
      "Oro",
      "Azul pacífico"
    ],
    "source": "https://support.apple.com/kb/SP832?locale=es_ES",
    "screen": 6.7,
    "chip": null,
    "fiveG": null,
    "price": 499,
    "oldPrice": null,
    "image": image8.url
  },
  {
    "id": "iphone-13",
    "name": "iPhone 13",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "(PRODUCT)RED",
      "Blanco estrella",
      "Medianoche",
      "Azul",
      "Rosa",
      "Verde"
    ],
    "source": "https://support.apple.com/kb/SP851?locale=es_ES",
    "screen": 6.1,
    "chip": null,
    "fiveG": null,
    "price": 549,
    "oldPrice": 629,
    "image": image9.url
  },
  {
    "id": "iphone-13-mini",
    "name": "iPhone 13 mini",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "(PRODUCT)RED",
      "Blanco estrella",
      "Medianoche",
      "Azul",
      "Rosa",
      "Verde"
    ],
    "source": "https://support.apple.com/kb/SP847?locale=es_ES",
    "screen": 5.4,
    "chip": "A15 Bionic",
    "fiveG": true,
    "price": 499,
    "oldPrice": null,
    "image": image10.url
  },
  {
    "id": "iphone-13-pro",
    "name": "iPhone 13 Pro",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Grafito",
      "Oro",
      "Plata",
      "Azul sierra",
      "Verde alpino"
    ],
    "source": "https://support.apple.com/kb/SP852?locale=es_ES",
    "screen": 6.1,
    "chip": "A15 Bionic",
    "fiveG": true,
    "price": 649,
    "oldPrice": null,
    "image": image11.url
  },
  {
    "id": "iphone-13-pro-max",
    "name": "iPhone 13 Pro Max",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Grafito",
      "Oro",
      "Plata",
      "Azul sierra",
      "Verde alpino"
    ],
    "source": "https://support.apple.com/kb/SP848?locale=es_ES",
    "screen": 6.7,
    "chip": "A15 Bionic",
    "fiveG": true,
    "price": 699,
    "oldPrice": null,
    "image": image12.url
  },
  {
    "id": "iphone-14",
    "name": "iPhone 14",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Medianoche",
      "Blanco estrella",
      "(PRODUCT)RED",
      "Azul",
      "Morado",
      "Amarillo"
    ],
    "source": "https://support.apple.com/kb/SP873?locale=es_ES",
    "screen": 6.1,
    "chip": null,
    "fiveG": null,
    "price": 649,
    "oldPrice": 729,
    "image": image13.url
  },
  {
    "id": "iphone-14-plus",
    "name": "iPhone 14 Plus",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Medianoche",
      "Blanco estrella",
      "(PRODUCT)RED",
      "Azul",
      "Morado",
      "Amarillo"
    ],
    "source": "https://support.apple.com/kb/SP874?locale=es_ES",
    "screen": 6.7,
    "chip": null,
    "fiveG": null,
    "price": 699,
    "oldPrice": null,
    "image": image14.url
  },
  {
    "id": "iphone-14-pro",
    "name": "iPhone 14 Pro",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Plata",
      "Oro",
      "Negro espacial",
      "Morado oscuro"
    ],
    "source": "https://support.apple.com/kb/SP875?locale=es_ES",
    "screen": 6.1,
    "chip": null,
    "fiveG": null,
    "price": 749,
    "oldPrice": null,
    "image": image15.url
  },
  {
    "id": "iphone-14-pro-max",
    "name": "iPhone 14 Pro Max",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Plata",
      "Oro",
      "Negro espacial",
      "Morado oscuro"
    ],
    "source": "https://support.apple.com/kb/SP876?locale=es_ES",
    "screen": 6.7,
    "chip": "A16 Bionic",
    "fiveG": true,
    "price": 799,
    "oldPrice": null,
    "image": image16.url
  },
  {
    "id": "iphone-15",
    "name": "iPhone 15",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Negro",
      "Azul",
      "Verde",
      "Amarillo",
      "Rosa"
    ],
    "source": "https://support.apple.com/kb/SP901?locale=es_ES",
    "screen": 6.1,
    "chip": null,
    "fiveG": null,
    "price": 749,
    "oldPrice": 829,
    "image": image17.url
  },
  {
    "id": "iphone-15-plus",
    "name": "iPhone 15 Plus",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Negro",
      "Azul",
      "Verde",
      "Amarillo",
      "Rosa"
    ],
    "source": "https://support.apple.com/kb/SP902?locale=es_ES",
    "screen": 6.7,
    "chip": null,
    "fiveG": null,
    "price": 799,
    "oldPrice": null,
    "image": image18.url
  },
  {
    "id": "iphone-15-pro",
    "name": "iPhone 15 Pro",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio blanco",
      "Titanio azul",
      "Titanio natural"
    ],
    "source": "https://support.apple.com/kb/SP903?locale=es_ES",
    "screen": 6.1,
    "chip": "A17 Pro",
    "fiveG": true,
    "price": 899,
    "oldPrice": null,
    "image": image19.url
  },
  {
    "id": "iphone-15-pro-max",
    "name": "iPhone 15 Pro Max",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio blanco",
      "Titanio azul",
      "Titanio natural"
    ],
    "source": "https://support.apple.com/kb/SP904?locale=es_ES",
    "screen": 6.7,
    "chip": null,
    "fiveG": null,
    "price": 999,
    "oldPrice": null,
    "image": image20.url
  },
  {
    "id": "iphone-16",
    "name": "iPhone 16",
    "storage": [
      128,
      256,
      512
    ],
    "colors": [
      "Negro",
      "Blanco",
      "Rosa",
      "Verde azulado",
      "Azul ultramar"
    ],
    "source": "https://support.apple.com/121029",
    "screen": 6.1,
    "chip": "A18",
    "fiveG": true,
    "price": 849,
    "oldPrice": 949,
    "image": image21.url
  },
  {
    "id": "iphone-16-pro",
    "name": "iPhone 16 Pro",
    "storage": [
      128,
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio blanco",
      "Titanio natural",
      "Titanio desierto"
    ],
    "source": "https://support.apple.com/121031",
    "screen": 6.3,
    "chip": "A18 Pro",
    "fiveG": true,
    "price": 1099,
    "oldPrice": null,
    "image": image22.url
  },
  {
    "id": "iphone-16-pro-max",
    "name": "iPhone 16 Pro Max",
    "storage": [
      256,
      512,
      1024
    ],
    "colors": [
      "Titanio negro",
      "Titanio blanco",
      "Titanio natural",
      "Titanio desierto"
    ],
    "source": "https://support.apple.com/121032",
    "screen": 6.9,
    "chip": null,
    "fiveG": null,
    "price": 1199,
    "oldPrice": null,
    "image": image23.url
  }
];
