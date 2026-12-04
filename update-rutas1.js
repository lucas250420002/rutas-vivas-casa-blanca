const fs = require('fs');

const noticesPart1 = [
  {
    id: "1",
    category: "Viñas",
    title: "Un brindis por el valle: vive la experiencia de Viña Casas del Bosque",
    summary: "Recorre sus viñedos en bicicleta, descubre los aromas de nuestros vinos y disfruta una tarde inolvidable entre las colinas del valle de Casablanca.",
    establishment: "Viña Casas del Bosque",
    image: "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&q=80&w=1200",
    address: "Camino a Lo Ovalle s/n, Casablanca",
    schedule: "Lunes a domingo · 10:00–18:00",
    lat: -33.308,
    lng: -71.435,
    date: "Hace 2 horas",
    status: "Publicado",
    featured: true
  },
  {
    id: "2",
    category: "Mercados",
    title: "Del campo a tu mesa: vuelve la feria tradicional de productores locales",
    summary: "Frutas de estación, verduras frescas del valle y productos artesanales hechos con dedicación. Este sábado, ven a compartir con quienes cultivan nuestra tierra.",
    establishment: "Feria de Productores de Casablanca",
    image: "https://images.unsplash.com/photo-1488459716770-3445839ff579?auto=format&fit=crop&q=80&w=1200",
    address: "Plaza de Armas, Constitución 100, Casablanca",
    schedule: "Sábados · 09:00–14:00",
    lat: -33.319,
    lng: -71.407,
    date: "Hace 4 horas",
    status: "Publicado"
  },
  {
    id: "3",
    category: "Gastronomía",
    title: "Sabores que cuentan nuestra historia: nuevo menú en Restaurante Tanino",
    summary: "Una cocina de autor inspirada en la temporada, reuniendo lo mejor del valle y el mar en cada plato con maridaje de excelencia.",
    establishment: "Restaurante Tanino",
    image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200",
    address: "Camino a Lo Ovalle s/n, Casablanca",
    schedule: "Martes a domingo · 12:30–17:00",
    lat: -33.311,
    lng: -71.437,
    date: "Hace 5 horas",
    status: "Publicado"
  },
  {
    id: "4",
    category: "Noticias",
    title: "Quintay nos espera: una escapada al encuentro del mar y la historia",
    summary: "La caleta de pescadores, su museo ballenero y un paisaje costero único que invita a detenerse y disfrutar en familia.",
    establishment: "Caleta Quintay",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1200",
    address: "Caleta Quintay, Casablanca",
    schedule: "Acceso público · Todos los días",
    lat: -33.191,
    lng: -71.702,
    date: "Hace 7 horas",
    status: "Publicado"
  }
];
fs.writeFileSync('notices1.json', JSON.stringify(noticesPart1, null, 2));
console.log('Part 1 written');
