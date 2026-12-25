// Partes de la pose de la ruleta.
// p = precio base en monedas. d = datos para dibujar (ángulos en grados, 0 = hacia abajo).
module.exports = [
  { id: "head", n: "Cabeza", o: [
    { n: "Mirando al techo", p: 5, d: [-22, "smile"] }, { n: "Cabeza de lado", p: 5, d: [22, "smile"] },
    { n: "Cara de susto", p: 10, d: [0, "o"] }, { n: "Sacando la lengua", p: 10, d: [0, "tongue"] } ] },
  { id: "armL", n: "Brazo izquierdo", o: [
    { n: "Brazo arriba", p: 5, d: [140, 175] }, { n: "Saludando", p: 5, d: [115, 170] },
    { n: "Mano en la cintura", p: 5, d: [50, -25] }, { n: "Aleteando como pollito", p: 10, d: [85, 40] } ] },
  { id: "armR", n: "Brazo derecho", o: [
    { n: "Brazo arriba", p: 5, d: [140, 175] }, { n: "Señalando a un lado", p: 5, d: [90, 90] },
    { n: "Mano en la cabeza", p: 10, d: [100, -155] }, { n: "Estilo bailarín", p: 10, d: [125, 60] } ] },
  { id: "legL", n: "Pierna izquierda", o: [
    { n: "Firme y recta", p: 5, d: [9, 3] }, { n: "Rodilla arriba", p: 5, d: [80, 5] },
    { n: "Bien abierta", p: 10, d: [38, 38] }, { n: "Pateando", p: 10, d: [85, 85] } ] },
  { id: "legR", n: "Pierna derecha", o: [
    { n: "Firme y recta", p: 5, d: [9, 3] }, { n: "Rodilla arriba", p: 5, d: [80, 5] },
    { n: "Bien abierta", p: 10, d: [38, 38] }, { n: "Pateando", p: 10, d: [85, 85] } ] },
  { id: "extra", n: "Gesto o sonido", o: [
    { n: "Gritar ¡Feliz Navidad!", p: 10 }, { n: "Cara de Grinch", p: 10 },
    { n: "Imitar a un reno", p: 15 }, { n: "Quedarse congelado 10 s", p: 5 } ] }
];
