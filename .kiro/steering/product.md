---
inclusion: always
---
# Producto: Plato Solidario Univalle

Banco de alimentos estudiantil digital para la Universidad del Valle (sede Meléndez, Cali, Colombia).
Proyecto del Kirothon. La especificación completa está en `.kiro/specs/plato-solidario/`.

## Problema
Muchos estudiantes (estratos 1 a 3, varios de otros municipios del Valle y del Pacífico) pasan el día en el campus sin comer bien. La ayuda actual es informal (invitaciones, colectas, WhatsApp), así que:
1. Quien necesita ayuda no la pide por vergüenza.
2. Donantes y estudiantes no se encuentran.
3. Las cafeterías botan comida en buen estado.
4. Bienestar Universitario no tiene datos para decidir.

## Usuarios
| Rol | Qué hace |
|---|---|
| Estudiante | Ve platos disponibles, reclama uno y recibe un QR. Solo con correo `@correounivalle.edu.co` |
| Donante | Paga cupos en una cafetería aliada y los registra. Puede donar de forma anónima |
| Aliado | Cafetería del campus: publica cupos y excedentes, confirma donaciones, valida QR. Queda "pendiente" hasta que el admin lo apruebe |
| Admin | Bienestar Universitario: aprueba aliados, fija límites y ve estadísticas anónimas |

## Principios (guían toda decisión de diseño)
- **Dignidad primero.** Nadie debe sentirse humillado por usar la app. Por eso el lenguaje es respetuoso y los botones dicen "Reclamar mi plato" o "Plato disponible".
- **Anonimato.** Donante y cafetería nunca ven nombre, código estudiantil ni correo del estudiante, solo un QR temporal. Es la razón por la que un estudiante se anima a usar la app. Ver `privacidad-y-anonimato.md`.
- **Simplicidad.** Reclamar un plato toma 3 toques o menos desde que se abre la app.
- **Sin manejo de dinero.** La app no procesa pagos: el donante paga en la cafetería. Evita riesgos legales y de seguridad en el MVP.
- **Justicia.** Hay límites de uso (1 plato por tipo al día, 1 reserva activa) para que la ayuda alcance a más personas. Los límites son configurables y nunca se bloquea a nadie automáticamente.
- **Móvil primero.** La mayoría usa el celular con datos limitados: nada de fuentes ni imágenes pesadas.

## Lenguaje prohibido
Nunca uses en textos visibles, correos, documentación para usuarios ni nombres de rutas: **"pobre"**, **"necesitado"**, **"caridad"**.
Por qué: etiquetan a la persona y generan la vergüenza que la app busca evitar. Usa expresiones como "Reclamar mi plato", "Plato disponible", "cupo solidario", "estudiantes de la comunidad".
Tono: cercano, cálido, en español colombiano, sin tecnicismos.

## Fuera del MVP
Pagos en línea, notificaciones push, mercados para llevar, integración con sistemas de Univalle y app nativa.
