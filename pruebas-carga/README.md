# Pruebas de carga de PokéClase

## 1. Lo que ya se probó (2 de diciembre)

Se probó desde un navegador contra la base de datos real (Supabase). Cada "alumno" hizo los 4 pedidos que hace la app: ver el ranking, guardar un puntaje, guardar su Pokémon y buscar rivales. Todos los alumnos empezaron **al mismo tiempo**.

| Alumnos a la vez | Pedidos | Errores | Tiempo típico (p50) | Pedidos por segundo |
|---|---|---|---|---|
| 10  | 40  | 0 | 0,57 s | 8,3  |
| 50  | 200 | 0 | 0,44 s | 11,4 |
| 100 | 400 | 0 | 0,45 s | 11,7 |
| 200 | 800 | 0 | 0,61 s | 18,8 |

**Conclusión:** con 200 alumnos atacando a la vez no falló ningún pedido. Un pedido solo tarda unos 0,3–0,4 s.

Los tiempos más altos (p90 de 10–20 s) no los causa el servidor. Un solo navegador abre pocas conexiones a la vez y los demás pedidos esperan en cola dentro de esa misma computadora. En el aula cada alumno usa su propia PC y no comparte esa cola.

En clase, 100 alumnos hacen unos 5 pedidos por minuto cada uno, es decir unos 8 pedidos por segundo. La prueba aguantó más del doble sin errores.

## 2. Cómo hallar el máximo con JMeter (desde tu PC)

1. Instala Java 17 o más y descarga Apache JMeter (jmeter.apache.org → Download → el .zip "Binaries"). Descomprímelo y abre `bin/jmeter.bat`.
2. En JMeter: **File → Open →** `pruebas-carga/pokeclase-carga.jmx`.
3. Haz clic en el Test Plan y en **Variables** completa:
   - `SUPABASE_URL`: solo el dominio, por ejemplo `abcd1234.supabase.co` (sin `https://`).
   - `SUPABASE_KEY`: la **publishable** key de `src/environments/environment.ts`. Nunca la secret.
4. En **Alumnos** (Thread Group) pon el número de usuarios y dale al botón verde ▶.
5. Mira el **Aggregate Report**.

### Escalera para hallar el máximo

Prueba en este orden: **100 → 200 → 400 → 800 → 1500** usuarios. Deja la subida en 10 s y 3 vueltas, y presiona el botón de la escoba entre cada prueba para limpiar los resultados.

Si prefieres la consola (es más ligera y da resultados más exactos):

```
jmeter -n -t pokeclase-carga.jmx -Jurl=abcd1234.supabase.co -Jkey=TU_KEY -Jusuarios=400 -l r400.csv -e -o informe400
```

Este comando crea la carpeta `informe400` con un reporte HTML y gráficos que sirven para el informe del TF.

### Cómo leer el resultado

| Columna | Qué significa | Está bien si… |
|---|---|---|
| **Error %** | pedidos que fallaron | es 0 % (hasta 1 % se tolera) |
| **90% Line** | 9 de cada 10 pedidos tardaron menos que esto | está por debajo de 2000 ms |
| **Throughput** | pedidos por segundo que atendió | sube cuando subes usuarios |

**El máximo** es el último escalón en que Error % = 0 y 90% Line < 2 s. Cuando aparezcan errores **429** (demasiados pedidos), **5xx** o *timeouts*, ese escalón ya se pasó del límite.

> BlazeMeter (la extensión de Chrome que usaron en Diseño de Experimentos) sirve para **grabar** un recorrido en la página y exportarlo como .jmx. Con este plan no hace falta grabar nada, porque los 4 pedidos ya están armados.

## 3. Al terminar

- Entra a `/admin` → **Reiniciar todo** para borrar los jugadores de prueba (`jmeter-*` y `carga-*`).
- **No** se prueba la carga de PokéAPI: es un servicio gratuito de terceros. La app guarda la lista de Pokémon en memoria y la pide una sola vez por alumno.

## 4. Qué se cambió para que no se cuelgue en el colegio

El juego **¿Quién es?** ahora usa imágenes pequeñas (~5 KB) en vez del arte oficial (~200 KB). Para 100 alumnos el consumo baja de unos 600 MB a unos 15 MB, y así el internet del colegio no se satura.
