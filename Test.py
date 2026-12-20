import random


vistos = []
estiloPregunta = ["musica", "impulsividad", "sociabilidad"]
granjaMusica= ["reguetton", "salsa", "merengue", "rap", "música en inglés"] 
granjaImpulsividad= [1, 3, 5, 7, 9]
estiloSeleccionado = random.choice(estiloPregunta)
if estiloSeleccionado in vistos:
    estiloSeleccionado = random.choice(estiloPregunta)


vistos.append(estiloSeleccionado)