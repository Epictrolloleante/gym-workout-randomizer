# 09 — Salud y respaldo en Google Drive

## Salud (pestaña 📈)

- Varias **personas**, cada una con nombre, color, estatura (opcional, para el IMC) y peso meta (opcional).
- **Registros** por fecha: peso y, opcionalmente, medidas (cintura, cadera, pecho, brazo, muslo, cuello, % grasa) y una nota.
  Acepta coma o punto decimal. Si hay varios registros el mismo día, la gráfica usa el último.
- **Gráficas** en SVG propio (`componentes/Grafica.tsx`, sin librerías): periodo 1M/3M/6M/1A/Todo, línea punteada de la meta,
  toca un punto para ver su valor.
- **Comparar**: todas las personas en la misma gráfica, como *cambio desde el inicio del periodo* (pesos distintos no se enciman).
- Datos en `localStorage` (`gym.salud.v1`). Borrar es lógico (`borrado: true`) para que el borrado también se sincronice.

## Respaldo en Google Drive

**Principio:** los datos solo viven en el celular y en el Drive **del propio usuario**. GitHub Pages solo sirve los archivos
de la app; no hay servidor nuestro ni base de datos.

| Qué | Cómo |
|---|---|
| Qué se respalda | Ajustes/preferencias, historial de sesiones y salud (no la rutina en curso) |
| Dónde | Un JSON (`gym-random-respaldo.json`) en la **carpeta privada de la app** (`appDataFolder`) del Drive del usuario |
| Permiso | `drive.appdata` (solo ve su propio archivo, no el resto del Drive) + `openid email` (mostrar la cuenta) |
| Inicio de sesión | OAuth 2.0 implícito **por redirección** (funciona en la app instalada); sin secretos ni servidor |
| Token | Dura ~1 h; se guarda en el celular. Al abrir la app se renueva solo con `prompt=none` si hay cambios pendientes o pasaron 6 h |
| Mezcla | Personas y registros por id (gana la edición más reciente); historial = unión sin duplicados; ajustes = gana el cambiado al último |
| Auto-sync | Cada cambio sube a los 3 s; al volver a la app sube lo pendiente. Se puede apagar |

Código: `src/sync/respaldo.ts` (mezcla, probada en `salud.test.ts`) y `src/sync/drive.ts` (OAuth y Drive).

Cada cuenta de Google tiene su propio respaldo. Para que dos celulares vean los mismos datos (por ejemplo, la salud de los
dos), los dos deben conectar la **misma** cuenta.

### Configuración única (la hace el dueño del repo)

1. En <https://console.cloud.google.com/> crear un proyecto (ej. "Gym Random").
2. **APIs y servicios → Biblioteca** → habilitar **Google Drive API**.
3. **Pantalla de consentimiento de OAuth** (Google Auth Platform): tipo *Externo*, nombre de la app y correo de soporte.
   - En **Acceso a datos** agregar los permisos `.../auth/drive.appdata`, `openid` y `.../auth/userinfo.email`.
   - En **Público**: dejarla en *Prueba* y agregar como usuarios de prueba las cuentas que la van a usar, o publicarla
     (estos permisos no piden verificación de Google).
4. **Clientes → Crear cliente → Aplicación web**:
   - Orígenes de JavaScript autorizados: `https://epictrolloleante.github.io` (y `http://localhost:5193` para pruebas).
   - URI de redireccionamiento autorizados: `https://epictrolloleante.github.io/gym-workout-randomizer/`
     (y `http://localhost:5193/` para pruebas).
5. Copiar el **ID de cliente** (`….apps.googleusercontent.com`). No es secreto, pero no se guarda en el código:
   en GitHub → repo → *Settings → Secrets and variables → Actions → Variables* crear `GOOGLE_CLIENT_ID` con ese valor
   (o `gh variable set GOOGLE_CLIENT_ID`). El workflow lo pasa como `VITE_GOOGLE_CLIENT_ID` al compilar.
6. Volver a publicar (push o *Run workflow*). Sin la variable, la app funciona igual pero muestra el respaldo como "no configurado".

Para probar en local: `VITE_GOOGLE_CLIENT_ID=… npx vite --port 5193` (o un `app/.env.local`, que git ignora).
