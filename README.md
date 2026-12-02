# ⚡ PokéClase: guía completa

Taller para alumnos de 4.° y 5.° de secundaria, hecho por estudiantes de Ingeniería de Sistemas de Información (UPC).
Está hecho en **Angular 21 + Angular Material**, con **Supabase** para la base de datos y el ranking, y consume 2 APIs públicas (**PokéAPI** y **DiceBear**).

---

## 1. Qué hace la app

| Página | Ruta | Qué hacen los alumnos |
|---|---|---|
| Inicio | `/inicio` | Escriben su nombre y se les genera un avatar (DiceBear) |
| ¿Quién es ese Pokémon? | `/quien-es` | Adivinan siluetas en 60 s. Su puntaje entra al ranking |
| Crea tu Pokémon | `/crea-tu-pokemon` | Escriben `new Pokemon("Chispita", "fuego", 40, 35, 25)` repartiendo 100 puntos |
| Batallas | `/batalla` | Pelean por turnos contra compañeros o salvajes: eligen Atacar, Ataque especial, Defenderse o Curarse. Cada victoria suma al ranking |
| Ranking | `/ranking` | Los 2 rankings en vivo, con insignias y aviso de "¡nuevo líder!" con confeti. Para el proyector |
| Gran Torneo | `/torneo` | Todos los Pokémon de la clase pelean en llaves eliminatorias hasta que queda un campeón |
| Panel | `/admin` | Solo para ustedes (con PIN): borrar un nombre inapropiado o reiniciar todo |
| Cierre | `/cierre` | Pantalla final sobre la carrera |

---

## 2. Correrlo en tu PC

```bash
npm install
npm start
```
Abre http://localhost:4200

Funciona con tu Node 24.14 porque usa Angular 21, igual que EcoRecicla.
Sin Supabase configurado, el juego de siluetas funciona, pero no se guardan puntajes ni Pokémon.

---

## 3. Configurar Supabase (15 min)

1. Entra a https://supabase.com e inicia sesión (puedes entrar con GitHub).
2. **New project**: ponle un nombre (`pokeclase`) y una contraseña de base de datos (guárdala), elige la región más cercana (São Paulo, si aparece) y dale **Create**. Espera unos 2 minutos.
3. Menú izquierdo **SQL Editor → New query**: pega TODO el archivo `supabase.sql` y aprieta **Run**. Debe decir *Success*.
4. Arriba aprieta **Connect** (o ve a **Project Settings → API Keys**) y copia:
   - la **Project URL**, que se ve así: `https://abcdxyz.supabase.co`
   - la **publishable key** (empieza con `sb_publishable_`). Si tu proyecto muestra la **anon key**, también sirve.
5. Pégalas en `src/environments/environment.ts`:
   ```ts
   supabaseUrl: 'https://abcdxyz.supabase.co',
   supabaseKey: 'sb_publishable_xxxxxxxx',
   ```
6. Reinicia `npm start`, juega una partida y revisa en **Table Editor → puntajes** que aparezca la fila.

⚠️ **Nunca** pongas la `secret key` ni la `service_role key` en el código: esa clave da control total de la base de datos.

**Seguridad (por si les preguntan):** la app solo puede **leer** las tablas, **insertar puntajes** y usar 2 funciones de la base de datos (`guardar_pokemon` y `registrar_batalla`). Nadie puede borrar ni editar a mano los Pokémon de otro. Además, la base de datos vuelve a revisar la regla de los 100 puntos.

**Antes de la clase**, entren a `/admin` y aprieten **Reiniciar todo**, o en el SQL Editor:
```sql
delete from public.puntajes;
delete from public.pokemones;
```

---

## 4. Publicarlo en Vercel (10 min)

1. Sube el proyecto a un repositorio de GitHub (sin `node_modules`, que el `.gitignore` ya excluye).
2. En https://vercel.com: **Add New → Project** y elige el repositorio.
3. **Framework Preset:** Angular. Si te pide **Output Directory**, pon `dist/pokeclase/browser`.
4. **Deploy**. Te da un link como `pokeclase.vercel.app`. Ese es el link para los alumnos.
5. El archivo `vercel.json` ya está incluido para que funcionen las rutas (`/batalla`, `/ranking`) al recargar.

Cada vez que hagas `git push`, Vercel se actualiza solo.

---

## 5. Cómo está armado (igual que EcoRecicla)

```
src/app/
├── models/
│   ├── Pokemon.ts            ⭐ LA CLASE (POO): atributos, constructor que valida, métodos
│   ├── PokemonJugadorDTO.ts  ← fila de la tabla "pokemones"
│   ├── PuntajeDTOInsert.ts / PuntajeDTOList.ts
│   └── PokemonApiDTO.ts      ← lo que usamos de la PokéAPI
├── services/
│   ├── pokeapiservice.ts         ← API 1: PokéAPI (list() y salvajeAleatorio())
│   ├── avatarservice.ts          ← API 2: DiceBear (avatares)
│   ├── puntajeservice.ts         ← Supabase: insert() y ranking()
│   ├── pokemonjugadorservice.ts  ← Supabase: list(), guardar(), registrarBatalla()
│   └── jugadorservice.ts         ← guarda el nombre en el navegador
├── components/
│   ├── homecomponent/        ← formulario reactivo + avatar
│   ├── quienescomponent/     ← juego de siluetas
│   ├── creapokemoncomponent/ ← lee el código y hace new Pokemon(...)
│   ├── batallacomponent/     ← usa atacar(), recibirDanio(), estaVivo()
│   ├── rankingcomponent/     ← 2 mat-table que se actualizan cada 5 s
│   ├── cierrecomponent/
│   └── menucomponent/
├── core/guards/jugador-guard.ts  ← no deja jugar sin nombre
└── pipes/tipoemoji-pipe.ts       ← 'fuego' → 🔥 fuego
```

**Del curso usamos:** componentes, routing, guard, formulario reactivo con validaciones, pipe, servicios con `HttpClient` y `Observable`, Angular Material (toolbar, form-field, table, snackbar e iconos), consumo de APIs REST y una base de datos PostgreSQL en la nube.

### Lo más importante para explicar: la clase `Pokemon`
- **Clase:** es el molde (`models/Pokemon.ts`).
- **Objeto:** cada Pokémon es uno: `new Pokemon("Chispita", "fuego", 40, 35, 25)`.
- **Atributos:** `nombre`, `tipo`, `vida`, `ataque`, `defensa` y `vidaActual`.
- **Constructor:** valida que no se pasen de 100 puntos. Si se pasan, lanza un error y el alumno lo ve en pantalla.
- **Métodos:** `atacar(rival)` calcula el daño con ataque, defensa, ventaja de tipo y un poco de suerte; `ataqueEspecial(rival)` pega ×1.8 pero falla la mitad de las veces; `defender()` hace que el próximo golpe sea la mitad; `curarse()` recupera 30% (2 veces por batalla); `recibirDanio()` y `estaVivo()`.
- **Batalla por turnos:** en su turno el alumno elige la acción (cada botón llama a un método del objeto). El rival lo controla la computadora.
- **Daño** = ataque × ventaja de tipo × suerte (0.85 a 1.15) × 30 / (30 + defensa del rival). La vida en batalla es vida × 3.
- **Ventajas:** fuego > planta · agua > fuego y roca · planta > agua y roca · eléctrico > agua · roca > fuego y eléctrico (×1.5; al revés ×0.75).
- Los Pokémon de los compañeros vienen de Supabase como DTO y se convierten en objetos con `new Pokemon(...)`. Los salvajes vienen de la PokéAPI y también se convierten en objetos de la misma clase.

---

## 4.9 Programa tu batalla (lo que escriben los alumnos)
```ts
const miPokemon = new Pokemon("Chispita", "pikachu", 40, 35, 25);  // apodo, especie, vida, ataque, defensa
const rival = new Pokemon("Rocky", "onix", 30, 30, 40);
miPokemon.atacar(rival);
rival.defender();
miPokemon.ataqueEspecial(rival);
```
- La **especie** es un Pokémon real (de los 151). El tipo y la imagen salen solos de la Pokédex (`models/Pokedex.ts`).
- `miPokemon` solo puede ser un inicial (pikachu, charmander, squirtle, bulbasaur) o uno atrapado. El rival puede ser cualquiera.
- ▶ Ejecutar corre el programa línea por línea en la arena (`core/utils/interprete.ts`). Los errores dicen la línea y sugieren la corrección.

## 5.0 Cómo se unen los juegos
- **Adivinar = atrapar:** cada Pokémon que adivinas en «¿Quién es?» queda en tu Pokédex (tabla `capturas`).
- **Puntos extra:** tu mejor puntaje da +1 punto cada 10 (tope +30). Por ejemplo, 150 pts = 115 puntos para repartir. La clase `Pokemon` recibe `puntosMaximos` en el constructor.
- **Equipo de 3:** tu líder programado + 2 atrapados. En batalla, cuando uno se debilita entra el siguiente, y puedes **cambiar** de Pokémon (gasta el turno). Un equipo es una lista de objetos: `Pokemon[]`.
- El Gran Torneo sigue siendo 1 vs 1 entre los líderes.

## 5.1 Novedades
- **Arena animada:** los Pokémon flotan, saltan al atacar, lanzan proyectiles según su tipo (💧🔥⚡🍃🪨⭐), tiemblan al recibir golpes, se caen al perder y saltan al ganar. Componente reutilizable `arenacomponent`.
- **Sonidos** generados con la Web Audio API (`sonidoservice.ts`), con botón 🔊/🔇 en el menú.
- **Elegir apariencia:** robots de DiceBear o un Pokémon real de la PokéAPI.
- **Filtro de nombres** (`core/utils/filtro-nombres.ts`): bloquea groserías en nombres de jugadores y Pokémon.
- **QR** para entrar (API de api.qrserver.com) en el botón "Mostrar QR" del inicio.
- **Panel `/admin`** con PIN. El PIN se revisa dentro de Supabase. **Cámbienlo** en la función `pin_correcto` del SQL (viene `2468`).

## 6. Guion de la clase (unos 45 min)

| Min | Qué pasa | Qué dicen ustedes |
|---|---|---|
| 0–3 | Presentación | Quiénes son y qué estudian |
| 3–18 | **¿Quién es ese Pokémon?** con el ranking en el proyector | "¡El primero del ranking gana!" |
| 18–23 | Explicar POO con la clase Pokemon (abrir el desplegable 👀) | "Una clase es un molde, un objeto es lo que creas con él" |
| 23–38 | **Crea tu Pokémon + Batallas** | "¿Qué estrategia van a usar con sus 100 puntos?" |
| 38–42 | **🏆 Gran Torneo** en el proyector (`/torneo`) | "¡Todos sus Pokémon van a pelear!" |
| 42–45 | **Cierre** (`/cierre`) y premiar a los campeones | "Esto es Ingeniería de Sistemas de Información" |

**Tips:**
- Dejen `/ranking` abierto en el proyector todo el tiempo.
- Si alguien no tiene rival todavía, que practique con el **Pokémon salvaje**.
- Si un alumno escribe mal el código, el error le explica qué corregir. Es parte del aprendizaje.
- Todas las victorias suman al ranking, contra compañeros y contra salvajes.

---

## 7. Checklist antes del jueves

- [ ] `npm start` funciona en tu PC
- [ ] Supabase creado, `supabase.sql` ejecutado y claves pegadas en `environment.ts`
- [ ] Publicado en Vercel y el link abre bien
- [ ] Probado desde 2 PCs o celulares a la vez: los dos ven el mismo ranking y pueden pelear entre ellos
- [ ] Sus nombres en `components/cierrecomponent/cierrecomponent.ts`
- [ ] Datos de prueba borrados (sección 3)
- [ ] Preguntar si la red del colegio deja entrar a pokeapi.co, api.dicebear.com, supabase.co y vercel.app (si pueden, prueben el link con los datos del celular de alguien del colegio)

## 8. Si algo falla

| Problema | Solución |
|---|---|
| "No se pudo conectar con Supabase" | Revisa la URL y la key en `environment.ts`, y que corriste todo `supabase.sql` |
| Las siluetas no cargan | La PokéAPI está bloqueada o no hay internet. Prueba el link en el celular con datos |
| Te manda al inicio | Es el guard: primero escribe tu nombre |
| En Vercel sale 404 al recargar | Falta `vercel.json` en la raíz del repositorio |
| Error de versión de Node | Este proyecto usa Angular 21, que funciona con Node 20.19+, 22.12+ o 24+ |
