---
name: lenguaje-digno
description: Revisa todos los textos visibles para el usuario (pantallas, mensajes de error, correos, README) y detecta palabras estigmatizantes como pobre, necesitado o caridad, o un tono frío o técnico, y propone alternativas cálidas en español colombiano. Úsala al agregar o cambiar cualquier texto de la app o de los correos.
---
# Lenguaje digno

Quien usa la app ya siente vergüenza de pedir comida. El lenguaje debe quitar esa carga, no sumarla.

## Palabras y tonos a evitar
- **Prohibidas:** "pobre", "necesitado/a", "caridad", y sus derivados ("pobreza" para referirse a personas, "limosna", "beneficiario" en pantallas al estudiante).
- **Frías o técnicas:** "usuario", "solicitud denegada", "error 409", "cupo agotado" sin explicar, mensajes en mayúsculas.
- **Culpabilizantes:** "no recogiste", "incumpliste", "has abusado". Los recordatorios son amables y no bloquean a nadie.
- **Que expongan a la persona:** textos que digan que alguien "no tiene para comer".

## Alternativas
| En vez de | Usa |
|---|---|
| Ayuda para pobres | Plato solidario / Plato disponible |
| Solicitar ayuda | Reclamar mi plato |
| Estudiantes necesitados | Estudiantes de la comunidad Univalle |
| Hacer caridad | Dejar un plato pagado / Compartir un almuerzo |
| Cupo agotado | Ese plato se acabó justo ahora. Mira si hay otros disponibles |
| No recogiste 3 reservas | Si no puedes ir, cancela a tiempo para que otra persona pueda usarlo |

## Pasos
1. Busca textos en `frontend/src/**/*.tsx`, `backend/src/**/*.ts` (mensajes de `HttpError` y `enviarCorreo`), `README.md` y `docs/`. Una búsqueda útil: `grep -rniE "pobre|necesitad|caridad" frontend/src backend/src README.md`.
2. Para cada texto, evalúa: ¿es respetuoso?, ¿explica qué pasó y qué hacer?, ¿suena cercano y en español colombiano (tú, no usted rígido ni voseo)?
3. Entrega una tabla: archivo, texto actual, problema, texto propuesto.
4. Aplica solo los cambios aprobados. Si el texto aparece en una prueba (por ejemplo una expresión regular sobre un mensaje), actualiza la prueba para que siga pasando.
5. Corre `cd backend && npm test`.

## Excepción
Las palabras prohibidas pueden aparecer solo en documentos internos que definan la regla (por ejemplo `product.md` y esta skill), nunca en textos que vea una persona usuaria.
