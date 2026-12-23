# Carrera de Derivadas

[![HTML5](https://img.shields.io/badge/HTML-5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/es/docs/Web/HTML)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/es/docs/Web/JavaScript/Guide/Modules)
[![GeoGebra](https://img.shields.io/badge/GeoGebra-Interactivo-6557D2?logo=geogebra&logoColor=white)](https://geogebra.github.io/docs/reference/en/GeoGebra_Apps_Embedding/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

Juego educativo de cálculo en el que conduces una nave por tres carriles. Cada puerta propone una respuesta a un problema de derivadas. Explora la función en GeoGebra, lee la pendiente de la recta tangente y elige el carril que corresponde.

## Instalación con Docker

Necesitas [Docker Desktop](https://docs.docker.com/get-docker/) con el motor de contenedores Linux activo, o bien [Docker Engine y el complemento Compose](https://docs.docker.com/compose/install/) en Linux. Abre una terminal en la carpeta que contiene `compose.yaml`. Si descargaste el código desde GitHub como ZIP, extrae primero la carpeta.

```sh
docker compose version
docker compose up --build --wait
```

Abre **[http://127.0.0.1:8080](http://127.0.0.1:8080)**. Compose construye la imagen y espera a que NGINX pueda servir la página. El puerto se publica en la interfaz local. El navegador necesita conexión a Internet para cargar **GeoGebra**. El juego sigue disponible si falla la gráfica.

Para comprobar el estado o diagnosticar un fallo de inicio, ejecuta estos comandos.

```sh
docker compose ps
docker compose logs juego
```

Si el puerto 8080 está ocupado, elige otro. En PowerShell ejecuta lo siguiente y abre **[http://127.0.0.1:8081](http://127.0.0.1:8081)**.

```powershell
$env:CARRERA_PORT = "8081"
docker compose up --build --wait
```

En Bash, el equivalente es `CARRERA_PORT=8081 docker compose up --build --wait`. Vuelve a usar `docker compose up --build --wait` después de editar el código para reconstruir la imagen. Detén y retira el contenedor con `docker compose down`.

## Cómo jugar

1. Pulsa **Comenzar carrera**. Cada ronda dura 18 segundos de juego activo.
2. En el primer mundo, abre **Explorar en GeoGebra**. Arrastra el punto A sobre la curva o usa el control de x para alcanzar el valor exacto del ejercicio. Lee la pendiente **m** de la tangente. Por ejemplo, si `f(x) = 2x² − x + 1`, entonces `f′(−2) = −9`.
3. Vuelve a la pista y selecciona una puerta. Puedes cambiar de carril hasta que llegue a la meta. Usa **Acelerar** cuando esté disponible para adelantar la llegada.
4. Haz cuatro aciertos seguidos para avanzar. Una respuesta equivocada o dejar pasar la ronda sin elegir cuesta una vida y rompe la racha. Cada mundo comienza con tres vidas. Si las agotas, puedes reintentar ese mundo.
5. En el segundo mundo, deriva un monomio con la regla de la potencia. Por ejemplo, `f(x) = −3x⁴` da `f′(x) = −12x³`. En GeoGebra puedes comparar la pendiente en `x = 1` y `x = 2` con las expresiones de las puertas.

| Acción | Controles |
| --- | --- |
| Elegir carril | `1`, `2`, `3`, clic o toque sobre el carril |
| Cambiar al carril adyacente | `A` / `D` o `←` / `→` |
| Acelerar | Botón **Acelerar**, `S`, `↓` o `Espacio` con el foco en la pista |
| Volver desde la gráfica | Botón **Volver a la pista** o `Esc` |
| Ajustar el sonido | **Silenciar** y control de volumen |

Abrir GeoGebra o cambiar de pestaña pausa el tiempo. Los aciertos consecutivos suman 10, 20, 30 y 40 puntos. La puntuación de un mundo superado se conserva al avanzar o reintentar el siguiente.

## Estructura del proyecto

| Archivo | Contenido |
| --- | --- |
| [`index.html`](index.html) y [`style.css`](style.css) | Interfaz adaptable, pista, marcador y diálogos |
| [`script.js`](script.js) | Rondas, controles, reloj, vidas, puntuación y sonido |
| [`problems.js`](problems.js) | Banco de 96 preguntas de pendiente y 32 de regla de la potencia, con tres opciones por ronda |
| [`geogebra.js`](geogebra.js) | Carga del applet, curva, punto móvil, tangente y pendiente |
| [`audio/`](audio/) | Música de fondo y efectos de acierto y error |
| [`Dockerfile`](Dockerfile), [`compose.yaml`](compose.yaml) y [`nginx.conf`](nginx.conf) | Imagen, servidor estático y comprobación de estado |

El navegador ejecuta toda la lógica del juego. Para levantar el proyecto con Docker basta el código fuente y Compose.

## Créditos y publicación

La gráfica se integra con [GeoGebra](https://www.geogebra.org/) y se sirve desde su infraestructura. © GeoGebra. Consulta la [licencia de GeoGebra](https://www.geogebra.org/license) para sus condiciones de uso.
