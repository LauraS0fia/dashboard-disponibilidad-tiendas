# REQUIREMENTS.md: Dashboard de disponibilidad de tiendas (versión 1 hora)

## 1. Descripción del proyecto

Aplicación web sencilla, de una sola página, que muestra datos históricos de disponibilidad de tiendas (online/offline) y permite consultarlos con un chatbot. Se desarrolla en 60 minutos con agentes de IA gratuitos.

## 2. Problema identificado

Los cambios de estado de las tiendas se guardan en CSV que, en crudo, no permiten ver su comportamiento ni responder preguntas sin análisis manual.

## 3. Objetivos

1. Mostrar el comportamiento de la disponibilidad de un vistazo.
2. Permitir explorar los datos por periodo.
3. Responder preguntas en lenguaje natural sin inventar cifras.
4. Entregar una aplicación desplegada que el desarrollador pueda explicar.

## 4. Usuarios y actores

| Actor | Necesidad |
|---|---|
| Operaciones | Ver el comportamiento de la disponibilidad |
| Analista de datos y negocio | Revisar tendencias y métricas |
| Usuario técnico | Preguntar en lenguaje natural |
| Desarrollador | Construir y explicar la solución con ayuda de agentes |
| Proveedor de LLM | Interpretar preguntas (capa gratuita) |

## 5. Alcance funcional

Una página con indicadores, un gráfico histórico, una tabla, un filtro de fechas y un chat.

## 6. Exclusiones

- Autenticación y roles.
- Base de datos (salvo que el volumen lo obligue).
- Carga de archivos por el usuario.
- Datos en tiempo real.
- Predicciones, alertas y exportaciones.
- Historial y memoria de la conversación.
- Gráficos generados desde el chat.
- Filtros avanzados y ordenamiento de la tabla.

## 7. Requisitos funcionales (RF)

| ID | Requisito | Tipo | MoSCoW |
|---|---|---|---|
| RF-01 | Preprocesar los CSV y generar un conjunto de datos limpio y ligero | Obligatorio | Must |
| RF-02 | Mostrar 3 indicadores clave, definidos según los datos | Obligatorio | Must |
| RF-03 | Mostrar 1 gráfico histórico de disponibilidad | Obligatorio | Must |
| RF-04 | Mostrar una tabla paginada de registros | Obligatorio | Must |
| RF-05 | Filtrar indicadores, gráfico y tabla por rango de fechas | Obligatorio | Must |
| RF-06 | Responder en un chat preguntas sobre los datos del dashboard, con cálculos hechos por el código | Obligatorio | Must |
| RF-07 | Indicar cuándo una pregunta no puede responderse con los datos | Obligatorio | Must |
| RF-08 | Mostrar 3 preguntas de ejemplo en el chat | Opcional | Should |
| RF-09 | Añadir un filtro por otra dimensión disponible | Opcional | Could |

## 8. Requisitos no funcionales (RNF)

| ID | Requisito | MoSCoW |
|---|---|---|
| RNF-01 | Dashboard y chat usan las mismas funciones de cálculo | Must |
| RNF-02 | El LLM elige la consulta y redacta; no calcula las cifras | Must |
| RNF-03 | La clave del LLM queda en el servidor, fuera del repositorio | Must |
| RNF-04 | No se publican los CSV originales ni contraseñas | Must |
| RNF-05 | Los filtros responden en 2 s o menos | Should |
| RNF-06 | La página se puede usar en móvil y en escritorio | Should |
| RNF-07 | Datos, cálculos, interfaz y chat en archivos separados | Should |

## 9. Criterios de aceptación

| ID | Cubre | Criterio verificable |
|---|---|---|
| CA-01 | RF-01 | El preprocesamiento informa registros leídos, cargados y descartados |
| CA-02 | RF-02, RF-03 | Un indicador y un punto del gráfico coinciden con un cálculo manual |
| CA-03 | RF-04, RF-05 | Al cambiar las fechas, indicadores, gráfico y tabla muestran el mismo subconjunto |
| CA-04 | RF-06, RNF-01 | De 5 preguntas de prueba, al menos 4 son correctas y las cifras coinciden con el dashboard |
| CA-05 | RF-07 | Ante 2 preguntas fuera de alcance, el chat declara la limitación y no inventa |
| CA-06 | RNF-03, RNF-04 | El repositorio no contiene claves, contraseñas ni CSV originales |

## 10. Restricciones y supuestos

### Restricciones

- 60 minutos de desarrollo, individual.
- Solo agentes de IA, APIs y alojamiento en planes gratuitos.
- La prueba exige: enlace desplegado, repositorio en GitHub y presentación sobre las herramientas de AI usadas, cómo y por qué.

### Supuestos (por validar al ver los datos)

- Los registros permiten ubicar cada dato en el tiempo y conocer el estado o la disponibilidad.
- Cada registro es un cambio de estado, como indica el enunciado.
- El tamaño de los datos ya procesados permite desplegarlos junto a la aplicación.
- Los datos pueden consultarse mediante un LLM externo sin enviarle los archivos completos.

### Plan de trabajo

| Paso | Minutos |
|---|---|
| Inspeccionar datos, definir métricas y probar la clave del LLM | 10 |
| Preprocesar datos y crear funciones de cálculo | 10 |
| Dashboard y primer despliegue | 20 |
| Chatbot | 12 |
| Pruebas y despliegue final | 5 |
| Presentación y envío | 3 |
| **Total** | **60** |

### Forma de trabajo con agentes

- Entregar este documento al agente como contexto.
- Pedir una tarea a la vez y probarla antes de continuar.
- Guardar cada avance que funcione con un commit.
- Anotar qué hizo cada agente, para la presentación.

## 11. Riesgos

| Riesgo | Mitigación |
|---|---|
| Se agota la cuota gratuita del agente | Tareas pequeñas y un segundo agente como respaldo |
| Falla o se limita la API del LLM | Mensaje de error claro; el dashboard sigue funcionando |
| Los datos son grandes o irregulares | Preprocesar y agregar antes de construir la interfaz |
| Cifras erróneas | RNF-02 y pruebas CA-02 y CA-04 |
| No alcanza el tiempo | Hacer solo los Must; dejar el chat simple |

## 12. Priorización MoSCoW

| Prioridad | Contenido |
|---|---|
| Must | RF-01 a RF-07, RNF-01 a RNF-04, entregables |
| Should | RF-08, RNF-05 a RNF-07 |
| Could | RF-09 |
| Won't | Exclusiones de la sección 6 |

## 13. Definition of Done

- [ ] Los requisitos Must funcionan en la aplicación desplegada.
- [ ] Se cumplen CA-01 a CA-06.
- [ ] El repositorio tiene un README breve con instalación y definición de métricas.
- [ ] La presentación está lista.
- [ ] El desarrollador puede explicar cada parte.
- [ ] Los entregables se enviaron a los correos del enunciado, con asunto `AI Interns Prueba`.
