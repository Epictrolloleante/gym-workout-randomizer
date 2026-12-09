/**
 * Respaldo en el Google Drive del propio usuario.
 *
 * - Se usa la carpeta oculta de la app (`appDataFolder`, permiso `drive.appdata`): la app solo ve
 *   su propio archivo, no el resto del Drive, y el usuario no lo ve entre sus archivos.
 * - Todo pasa entre el celular y Google; GitHub Pages solo sirve la app y no recibe datos.
 * - El inicio de sesión es OAuth "implícito" por redirección (funciona igual en la app instalada),
 *   sin servidor ni secretos: el Client ID es público y viene de `VITE_GOOGLE_CLIENT_ID` al compilar.
 * - El token dura ~1 h. Al abrir la app, si hay cambios pendientes o hace rato que no se sincroniza,
 *   se renueva solo con `prompt=none` (ida y vuelta rápida a Google, sin pedir nada al usuario).
 */
import { CLAVE_CONFIG, CLAVE_HISTORIAL, CLAVE_SALUD, CONFIG_INICIAL, EVENTO_CAMBIO, EVENTO_REMOTO, claveTiempo, leer, leerLista, type SesionHecha } from '../estado';
import { huella, mezclarRespaldo, normalizarRespaldo, type Respaldo } from './respaldo';

export const CLIENT_ID: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID || undefined;
const SCOPES = 'https://www.googleapis.com/auth/drive.appdata openid email';
const ARCHIVO = 'gym-random-respaldo.json';

const CLAVE_ESTADO = 'gym.sync.v1';
const CLAVE_TOKEN = 'gym.sync.token';
const CLAVE_PETICION = 'gym.sync.peticion';
const CLAVE_INTENTO = 'gym.sync.intento-silencioso';
const EVENTO_ESTADO = 'gym:sync-estado';
/** Sin cambios locales, se vuelve a bajar de Drive (renovando el token) cada tantas horas. */
const HORAS_REFRESCO = 6;

export interface EstadoSync {
  conectado: boolean;
  auto: boolean;
  email?: string;
  ultimaSync?: number;
  /** Hay cambios en el celular que no han subido. */
  pendiente: boolean;
  /** Hay que tocar "Conectar" otra vez (Google pidió confirmación). */
  reconectar?: boolean;
  sincronizando?: boolean;
  error?: string;
}

const ESTADO_INICIAL: EstadoSync = { conectado: false, auto: true, pendiente: false };

export function leerEstado(): EstadoSync {
  try {
    return { ...ESTADO_INICIAL, ...JSON.parse(localStorage.getItem(CLAVE_ESTADO) ?? '{}'), sincronizando: enCurso !== null };
  } catch {
    return ESTADO_INICIAL;
  }
}

function guardarEstado(cambios: Partial<EstadoSync>) {
  const { sincronizando: _, ...e } = { ...leerEstado(), ...cambios };
  localStorage.setItem(CLAVE_ESTADO, JSON.stringify(e));
  window.dispatchEvent(new Event(EVENTO_ESTADO));
}

export function escucharEstado(fn: () => void): () => void {
  window.addEventListener(EVENTO_ESTADO, fn);
  return () => window.removeEventListener(EVENTO_ESTADO, fn);
}

/* ─────────────── Token ─────────────── */

function tokenVigente(): string | null {
  try {
    const t = JSON.parse(localStorage.getItem(CLAVE_TOKEN) ?? 'null') as { token: string; expira: number } | null;
    return t && t.expira - 60_000 > Date.now() ? t.token : null;
  } catch {
    return null;
  }
}

/** Dirección exacta de la app (la misma que se registra en Google Cloud como "URI de redirección"). */
export const urlApp = () => location.origin + location.pathname.replace(/index\.html$/, '');

/** Manda a Google a pedir permiso. `silencioso` = sin pantallas (falla si Google necesita preguntar). */
export function conectar(silencioso = false) {
  if (!CLIENT_ID) return;
  const estado = leerEstado();
  const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem(CLAVE_PETICION, JSON.stringify({ nonce, silencioso, hash: location.hash }));
  const p = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: urlApp(),
    response_type: 'token',
    scope: SCOPES,
    include_granted_scopes: 'true',
    state: nonce,
  });
  if (silencioso) p.set('prompt', 'none');
  if (estado.email) p.set('login_hint', estado.email);
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
}

/**
 * Se llama al arrancar, antes de pintar la app: si venimos de regreso de Google, guarda el token
 * y limpia la dirección. Devuelve true si procesó una respuesta.
 */
export function procesarRetorno(): boolean {
  if (!/[#&](access_token|error)=/.test(location.hash)) return false;
  const r = new URLSearchParams(location.hash.slice(1));
  let peticion: { nonce: string; silencioso: boolean; hash: string } | null = null;
  try {
    peticion = JSON.parse(localStorage.getItem(CLAVE_PETICION) ?? 'null');
  } catch { /* nada */ }
  localStorage.removeItem(CLAVE_PETICION);
  history.replaceState(null, '', urlApp() + location.search + (peticion?.hash ?? ''));
  if (!peticion || r.get('state') !== peticion.nonce) return true; // respuesta que no pedimos: se ignora

  const token = r.get('access_token');
  if (token) {
    const expira = Date.now() + Number(r.get('expires_in') ?? 3600) * 1000;
    localStorage.setItem(CLAVE_TOKEN, JSON.stringify({ token, expira }));
    guardarEstado({ conectado: true, reconectar: false, error: undefined });
    void fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } })
      .then((x) => (x.ok ? x.json() : null))
      .then((u: { email?: string } | null) => u?.email && guardarEstado({ email: u.email }))
      .catch(() => {});
  } else if (leerEstado().conectado) {
    // El intento silencioso falló (sesión de Google cerrada o permiso retirado): hay que reconectar.
    guardarEstado({ reconectar: true, error: peticion.silencioso ? undefined : r.get('error') ?? undefined });
  } else {
    guardarEstado({ error: r.get('error') === 'access_denied' ? 'Cancelaste el permiso' : r.get('error') ?? 'Error' });
  }
  return true;
}

export async function desconectar() {
  const token = tokenVigente();
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.setItem(CLAVE_ESTADO, JSON.stringify({ ...ESTADO_INICIAL }));
  window.dispatchEvent(new Event(EVENTO_ESTADO));
  if (token) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => {});
}

export const ponerAuto = (auto: boolean) => guardarEstado({ auto });

/* ─────────────── Datos locales ─────────────── */

const tiempo = (clave: string) => Number(localStorage.getItem(claveTiempo(clave))) || 0;

function respaldoLocal(): Respaldo {
  const hayConfig = localStorage.getItem(CLAVE_CONFIG) !== null;
  return normalizarRespaldo({
    version: 1,
    config: hayConfig ? { valor: leer(CLAVE_CONFIG, CONFIG_INICIAL), t: tiempo(CLAVE_CONFIG) } : null,
    historial: leerLista<SesionHecha>(CLAVE_HISTORIAL),
    salud: JSON.parse(localStorage.getItem(CLAVE_SALUD) ?? '{}'),
  });
}

function aplicarLocal(r: Respaldo) {
  if (r.config) {
    localStorage.setItem(CLAVE_CONFIG, JSON.stringify(r.config.valor));
    localStorage.setItem(claveTiempo(CLAVE_CONFIG), String(r.config.t));
  }
  localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(r.historial));
  localStorage.setItem(CLAVE_SALUD, JSON.stringify(r.salud));
  window.dispatchEvent(new Event(EVENTO_REMOTO));
}

/* ─────────────── Drive ─────────────── */

class SinToken extends Error {}

async function api(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  if (res.status === 401) {
    localStorage.removeItem(CLAVE_TOKEN);
    throw new SinToken();
  }
  if (!res.ok) throw new Error(`Drive respondió ${res.status}`);
  return res;
}

async function buscarArchivo(token: string): Promise<string | null> {
  const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name='${ARCHIVO}' and trashed=false`, fields: 'files(id)', pageSize: '1' });
  const j = (await (await api(token, `https://www.googleapis.com/drive/v3/files?${q}`)).json()) as { files?: { id: string }[] };
  return j.files?.[0]?.id ?? null;
}

async function subir(token: string, id: string | null, r: Respaldo) {
  const cuerpo = JSON.stringify(r);
  if (id) {
    await api(token, `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: cuerpo,
    });
    return;
  }
  const limite = 'gymrandom' + Date.now();
  const meta = JSON.stringify({ name: ARCHIVO, parents: ['appDataFolder'], mimeType: 'application/json' });
  const body = `--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${limite}\r\nContent-Type: application/json\r\n\r\n${cuerpo}\r\n--${limite}--`;
  await api(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${limite}` }, body,
  });
}

let enCurso: Promise<void> | null = null;

/** Baja lo de Drive, lo junta con lo del celular y sube el resultado. */
export function sincronizar(): Promise<void> {
  if (enCurso) return enCurso;
  const token = tokenVigente();
  if (!token) return Promise.resolve();
  enCurso = (async () => {
    window.dispatchEvent(new Event(EVENTO_ESTADO));
    try {
      const id = await buscarArchivo(token);
      const remoto = id ? normalizarRespaldo(await (await api(token, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json()) : null;
      const local = respaldoLocal();
      const mezcla = remoto ? mezclarRespaldo(local, remoto) : local;
      if (huella(mezcla) !== huella(local)) aplicarLocal(mezcla);
      if (!remoto || huella(mezcla) !== huella(remoto)) await subir(token, id, mezcla);
      guardarEstado({ ultimaSync: Date.now(), pendiente: false, error: undefined });
    } catch (e) {
      if (e instanceof SinToken) guardarEstado({ error: undefined });
      else guardarEstado({ error: navigator.onLine ? (e as Error).message : 'Sin internet' });
    } finally {
      enCurso = null;
      window.dispatchEvent(new Event(EVENTO_ESTADO));
    }
  })();
  return enCurso;
}

/** Botón "Sincronizar ahora": si el token ya venció, lo renueva primero. */
export function sincronizarAhora() {
  if (tokenVigente()) void sincronizar();
  else conectar(true);
}

export const hayToken = () => tokenVigente() !== null;

/* ─────────────── Auto-sync ─────────────── */

let espera: ReturnType<typeof setTimeout> | undefined;

/** Se llama una vez al arrancar la app. */
export function iniciarAutoSync() {
  const claves = [CLAVE_CONFIG, CLAVE_HISTORIAL, CLAVE_SALUD];
  window.addEventListener(EVENTO_CAMBIO, (e) => {
    if (!claves.includes((e as CustomEvent<string>).detail)) return;
    const est = leerEstado();
    if (!est.conectado) return;
    if (!est.pendiente) guardarEstado({ pendiente: true });
    if (!est.auto) return;
    clearTimeout(espera);
    espera = setTimeout(() => void sincronizar(), 3000);
  });
  const alVolver = () => {
    const est = leerEstado();
    if (est.conectado && est.auto && est.pendiente && hayToken() && navigator.onLine) void sincronizar();
  };
  window.addEventListener('online', alVolver);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && alVolver());

  const est = leerEstado();
  if (!CLIENT_ID || !est.conectado || !est.auto || !navigator.onLine) return;
  if (hayToken()) {
    void sincronizar();
    return;
  }
  // Token vencido: renovarlo sin preguntar solo si hace falta, y una sola vez por apertura.
  const viejo = !est.ultimaSync || Date.now() - est.ultimaSync > HORAS_REFRESCO * 3600_000;
  if ((est.pendiente || viejo) && !est.reconectar && !sessionStorage.getItem(CLAVE_INTENTO)) {
    sessionStorage.setItem(CLAVE_INTENTO, '1');
    conectar(true);
  }
}
