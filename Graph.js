/* Versión en JavaScript de la clase graph de Graph.py, adaptada a las rondas del juego. */
(function (root) {
  var UMBRAL = 0.2;                 // igual que conectarPorAfinidad(umbral=0.2)
  var PESOS = [0.6, 0.25, 0.15];    // música, impulsividad, sociabilidad (como en afinidad)
  var POR_BANCO = 2;                // preguntas por banco (PER_BANK en server.js)

  function Graph() { this.vertices = Object.create(null); this.datos = Object.create(null); }
  Graph.prototype.agregarVertice = function (v, datos) {
    if (!(v in this.vertices)) { this.vertices[v] = Object.create(null); this.datos[v] = datos || {}; }
  };
  Graph.prototype.agregarArista = function (a, b, peso) {
    if (a in this.vertices && b in this.vertices) { this.vertices[a][b] = peso; this.vertices[b][a] = peso; }
  };
  Graph.prototype.obtenerVertices = function () { return Object.keys(this.vertices); };
  Graph.prototype.obtenerPeso = function (a, b) { return this.vertices[a][b] || 0; };
  Graph.prototype.coincidencias = function (a, b) {
    var x = this.datos[a], y = this.datos[b], n = 0;
    for (var k in x) if (x[k] === y[k]) n++;
    return n;
  };
  // Las respuestas llegan en orden: q0-q1 música, q2-q3 impulsividad, q4-q5 sociabilidad.
  Graph.prototype.afinidad = function (a, b) {
    var x = this.datos[a], y = this.datos[b], total = 0;
    PESOS.forEach(function (peso, banco) {
      for (var i = 0; i < POR_BANCO; i++) {
        var k = "q" + (banco * POR_BANCO + i);
        if (x[k] !== undefined && x[k] === y[k]) total += peso / POR_BANCO;
      }
    });
    return Math.round(total * 1000) / 1000;
  };
  Graph.prototype.conectarPorAfinidad = function (umbral) {
    if (umbral === undefined) umbral = UMBRAL;
    var u = this.obtenerVertices();
    for (var i = 0; i < u.length; i++)
      for (var j = i + 1; j < u.length; j++) {
        var w = this.afinidad(u[i], u[j]);
        if (w >= umbral) this.agregarArista(u[i], u[j], w);
      }
  };
  // Amigo(s) más cercano(s): solo el mayor peso. Si varios lo comparten, van todos.
  Graph.prototype.masCercanos = function (v) {
    var vecinos = this.vertices[v] || {}, lista = Object.keys(vecinos);
    var max = Math.max.apply(null, lista.map(function (x) { return vecinos[x]; }));
    return lista.filter(function (x) { return vecinos[x] === max; });
  };

  root.Graph = Graph;
  if (typeof module !== "undefined") module.exports = Graph;
})(this);