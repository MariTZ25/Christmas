
class graph:
 def __init__(self):
  self.vertices={}
  self.datos={}

 def agregarVertice(self, valor, datos=None):
  if valor not in self.vertices:
   self.vertices[valor]={}
   self.datos[valor]=datos or {}
 def agregarArista(self, inicio, final, peso):
  if inicio in self.vertices and final in self.vertices:
   self.vertices[inicio][final]=peso
   self.vertices[final][inicio]=peso
 def obtenerVertices(self):
  return list(self.vertices.keys())
 def obtenerAristas(self):
  aristas=[]
  vistos=set()
  for vertice in self.vertices:
   for adyacente, peso in self.vertices[vertice].items():
    if (adyacente, vertice) not in vistos:
     aristas.append((vertice, adyacente, peso))
     vistos.add((vertice, adyacente))
  return aristas
 def obtenerPeso(self, inicio, final):
  return self.vertices[inicio].get(final,0)

 def vecinos(self,user):
  return self.vertices[user]



 #Provisional de prueba---------------------------------------------------------------------------------
 def afinidad(self,u1, u2):
    s_musica = len(u1["musica"] & u2["musica"]) / len(u1["musica"] | u2["musica"])
    s_impulsividad = max(0, 1 - abs(u1["impulsividad"] - u2["impulsividad"]) / 30)
    s_sociabilidad = 1 if u1["sociabilidad"] == u2["sociabilidad"] else 0
    return 0.6 * s_musica + 0.25 * s_impulsividad + 0.15 * s_sociabilidad
  
 def conectarPorAfinidad(self, umbral=0.2):
        usuarios = self.obtenerVertices() 
        for i in range(len(usuarios)):
            for j in range(i + 1, len(usuarios)):
                a, b = usuarios[i], usuarios[j]
                w = self.afinidad(self.datos[a], self.datos[b])
                if w >= umbral:
                    self.agregarArista(a, b, round(w, 3))


 def mejoresMatches(self, usuario, k=3):
        vecinos = self.vertices[usuario].items()
        return sorted(vecinos, key=lambda x: x[1], reverse=True)[:k]


g = graph()
g.agregarVertice("ana",   { "musica": {"reguetton", "salsa", "merengue"}, "impulsividad": 5, "sociabilidad": 8})
g.agregarVertice("luis",  { "musica": {"salsa", "rap", "música en inglés"}, "impulsividad": 7, "sociabilidad": 6})
g.agregarVertice("pedro", {"musica": {"salsa", "reguetton"}, "impulsividad": 3, "sociabilidad": 9})

g.conectarPorAfinidad()
print(g.obtenerAristas())
print(g.mejoresMatches("ana"))

