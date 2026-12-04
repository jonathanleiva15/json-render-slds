// Ejemplos de cada componente del catálogo: specs de json-render armados a mano, con datos inventados. La demo los
// muestra en el lienzo SLDS. `decir` es una frase de ejemplo para pedirlo por voz a un modelo (si lo arma un agente);
// `motores` dice qué generador lo arma en el prototipo original («libre» = un LLM, «guia» = reglas fijas).
import type { Spec } from '@json-render/core'

/** Íconos estándar de SLDS que tiene sentido usar para un objeto de Salesforce. */
export const ICONOS = ['account', 'contact', 'opportunity', 'case', 'lead', 'task', 'event', 'campaign', 'contract', 'product', 'pricebook',
  'quotes', 'orders', 'asset_object', 'work_order', 'service_appointment', 'user', 'team_member', 'file', 'note', 'email', 'call', 'custom',
  'knowledge', 'entitlement', 'report', 'dashboard', 'address', 'location', 'partners', 'household', 'person_account', 'service_contract',
  'opportunity_contact_role', 'case_comment', 'feed', 'approval', 'document', 'folder', 'goals', 'home', 'individual', 'product_item',
  'shipment', 'survey', 'social', 'messaging_session', 'live_chat', 'voice_call', 'maintenance_plan', 'entity_milestone'] as const

export type Motor = 'libre' | 'guia'

export interface Variante { nombre: string; spec: Spec }
export interface EntradaBiblioteca {
  id: string
  nombre: string
  grupo: 'Pantallas' | 'Piezas' | 'Variantes' | 'Patrones del equipo'
  /** El blueprint de SLDS en el que se basa. */
  slds: string
  /** Cómo se construye en Salesforce (las notas del Kit de wireframes): std = estándar, cfg = se configura, cus = a medida (LWC). */
  nivel?: { tipo: 'std' | 'cfg' | 'cus'; como: string }
  que: string
  /** Una frase de ejemplo para pedirlo por voz. Null si no se pide: sale solo. */
  decir: string | null
  motores: Motor[]
  variantes: Variante[]
  nota?: string
}

type El = { type: string; props: Record<string, unknown>; children: string[]; slots?: Record<string, string[]> }
const el = (type: string, props: Record<string, unknown>, children: string[] = [], slots?: Record<string, string[]>): El =>
  ({ type, props, children, ...(slots ? { slots } : {}) })
const spec = (root: string, elements: Record<string, El>): Spec => ({ root, elements } as unknown as Spec)
const uno = (e: El): Spec => spec('x', { x: e })

const DICHO = 'Lo dijiste a las 0:04: «Hay que crear el layout de cuentas en dos columnas, con nombre, apellido y teléfono.»'
const campo = (etiqueta: string, tipo: string, valor: string | null, extra: Record<string, unknown> = {}) =>
  ({ etiqueta, tipo, valor, opciones: null, requerido: null, ayuda: null, origen: null, ...extra })

const camposCuenta = [
  campo('Nombre', 'texto', 'Lucía', { origen: DICHO }),
  campo('Apellido', 'texto', 'Ferreyra', { origen: DICHO }),
  campo('Teléfono', 'telefono', '+56 2 2345 6789', { origen: DICHO }),
  campo('Correo', 'email', 'lucia.ferreyra@losandes.example'),
  campo('Tipo de cuenta', 'picklist', 'Distribuidor', { opciones: ['Cliente', 'Prospecto', 'Distribuidor'], ayuda: 'Valores: Cliente · Prospecto · Distribuidor (los dijiste)', origen: 'Lo dijiste a las 0:19: «El tipo de cuenta puede ser cliente, prospecto o distribuidor.»' }),
  campo('Sector', 'picklist', 'Retail', { opciones: ['Retail', 'Servicios', 'Manufactura'] }),
]
const detalle = (columnas: number) => el('DetalleRegistro', { columnas, secciones: [{ titulo: 'Información de la cuenta', campos: camposCuenta }] })

const encabezado = el('EncabezadoRegistro', {
  objeto: 'Cuenta', titulo: 'Distribuidora Los Andes S.A.', icono: 'account', acciones: ['Editar', 'Nuevo contacto', 'Nueva oportunidad'],
  destacados: [{ etiqueta: 'Tipo de cuenta', valor: 'Distribuidor' }, { etiqueta: 'Teléfono', valor: '+56 2 2345 6789' }, { etiqueta: 'Propietario', valor: 'Martina Rojas' }],
})
const path = el('Path', { etapas: ['Prospección', 'Calificación', 'Propuesta', 'Negociación', 'Cerrada ganada', 'Cerrada perdida'], actual: 'Propuesta', pendiente: null })
const contactos = el('ListaRelacionada', {
  titulo: 'Contactos', icono: 'contact', columnas: ['Nombre', 'Cargo', 'Teléfono'],
  filas: [['Ana Ruiz', 'Compras', '+56 9 5555 0101'], ['Jorge Paredes', 'Gerente general', '+56 9 5555 0102']], origen: null,
})
const oportunidades = el('ListaRelacionada', {
  titulo: 'Oportunidades', icono: 'opportunity', columnas: ['Nombre', 'Etapa', 'Monto'],
  filas: [['Renovación 2027', 'Propuesta', '$ 12.400.000'], ['Ampliación norte', 'Calificación', '$ 3.900.000']], origen: null,
})
const pendiente = el('Tarjeta', {
  titulo: 'Pendiente de confirmar (2)', icono: 'task', tono: 'alerta', origen: null,
  texto: null,
  items: [
    { texto: 'Quién puede cambiar el tipo de cuenta.', detalle: 'Repreguntar: «¿Lo cambia solo el gerente o también el vendedor?»', quien: 'El gerente comercial' },
    { texto: 'Si el teléfono es obligatorio para dar de alta una cuenta.', detalle: null, quien: null },
  ],
})
/** Las relacionadas en la columna lateral o la izquierda: tiles, como en Lightning. */
const compacta = (e: El): El => ({ ...e, props: { ...e.props, compacta: true } })
const setup = el('Tarjeta', {
  titulo: 'Horario comercial', icono: 'business_hours', tono: 'info', origen: 'Lo dijiste a las 2:10: «Atendemos de lunes a viernes de 9 a 18.»',
  texto: 'Lunes a viernes de 9:00 a 18:00 (hora de Santiago).\nEn Salesforce: Business Hours',
})

/** La página de registro como la arma el motor: encabezado y path arriba, y abajo las columnas de la página. */
function paginaRegistro(columnas = 2): Spec {
  const pantalla = { titulo: 'Cuenta · página de registro', tipo: 'registro', objeto: 'Cuenta', icono: 'account', origen: null, columnas }
  const angosta = columnas >= 2
  const base = { enc: encabezado, path, det: detalle(2), rel: el('Columna', {}, ['c', 'o']), c: angosta ? compacta(contactos) : contactos, o: angosta ? compacta(oportunidades) : oportunidades, pend: pendiente }
  if (columnas === 1) return spec('p', { ...base,
    p: el('Pantalla', pantalla, ['tabs'], { cabecera: ['enc', 'path'], lateral: ['pend'] }), tabs: el('Pestanas', { pestanas: ['Detalles', 'Relacionado'] }, ['det', 'rel']) })
  if (columnas === 3) return spec('p', { ...base,
    p: el('Pantalla', pantalla, ['tabs'], { cabecera: ['enc', 'path'], izquierda: ['rel'], lateral: ['pend'] }), tabs: el('Pestanas', { pestanas: ['Detalles'] }, ['det']) })
  return spec('p', { ...base,
    p: el('Pantalla', pantalla, ['tabs'], { cabecera: ['enc', 'path'], lateral: ['pend', 'tl'] }), tabs: el('Pestanas', { pestanas: ['Detalles'] }, ['det']),
    tl: el('Pestanas', { pestanas: ['Relacionado'] }, ['rel']) })
}

const vistaLista = el('VistaLista', {
  objeto: 'Oportunidades', icono: 'opportunity', nombreVista: 'Mis oportunidades abiertas', vistas: ['Mis oportunidades abiertas', 'Todas', 'Cierran este mes'],
  columnas: [{ etiqueta: 'Nombre', tipo: 'texto' }, { etiqueta: 'Cuenta', tipo: 'lookup' }, { etiqueta: 'Etapa', tipo: 'estado' }, { etiqueta: 'Monto', tipo: 'moneda' }, { etiqueta: 'Fecha de cierre', tipo: 'fecha' }],
  filas: [
    ['Renovación 2027', 'Distribuidora Los Andes S.A.', 'Propuesta', '$ 12.400.000', '15/01/2027'],
    ['Ampliación norte', 'Distribuidora Los Andes S.A.', 'Calificación', '$ 3.900.000', '28/02/2027'],
    ['Piloto Bogotá', 'Ferretería El Tornillo', 'Negociación', '$ 7.250.000', '20/12/2026'],
    ['Licencias 50 usuarios', 'Logística Pampa SRL', 'Prospección', '$ 18.000.000', '31/03/2027'],
  ],
})

const diccionario = el('VistaLista', {
  objeto: 'Diccionario de datos', icono: 'custom', nombreVista: 'Campos de la solución', vistas: null,
  columnas: ['Objeto', 'Campo', 'API', 'Tipo', 'Valores', 'Estándar o custom', 'Origen', 'Nota'].map((etiqueta) => ({ etiqueta, tipo: 'texto' })),
  filas: [
    ['Cuenta', 'Nombre', 'Account.FirstName', 'Text(40)', '—', 'Estándar', 'Dicho a las 0:04', '—'],
    ['Cuenta', 'Tipo de cuenta', 'Account.Type', 'Picklist', 'Cliente · Prospecto · Distribuidor', 'Estándar', 'Dicho a las 0:19', '—'],
    ['Cuenta', 'Sector', 'Account.Industry', 'Picklist', 'Retail · Servicios · Manufactura', 'Estándar', 'Propuesto', 'Confirmar los valores con el cliente'],
  ],
})

const TODOS_LOS_TIPOS = [
  campo('Texto', 'texto', 'Distribuidora Los Andes'),
  campo('Área de texto', 'areaTexto', 'Cliente desde 2019. Compra por temporada.'),
  campo('Lista de valores', 'picklist', 'Distribuidor', { opciones: ['Cliente', 'Prospecto', 'Distribuidor'] }),
  campo('Fecha', 'fecha', '15/01/2027'),
  campo('Fecha y hora', 'fechaHora', '15/01/2027 10:30'),
  campo('Búsqueda (lookup)', 'lookup', 'Martina Rojas'),
  campo('Moneda', 'moneda', '$ 12.400.000'),
  campo('Número', 'numero', '48'),
  campo('Casilla', 'casilla', 'true'),
  campo('Teléfono', 'telefono', '+56 2 2345 6789'),
  campo('Correo', 'email', 'contacto@losandes.example'),
  campo('Estado', 'estado', 'Activa', { opciones: ['Nueva', 'Activa', 'Inactiva'] }),
]

// Patrones que el equipo repite en sus proyectos (relevados el 03/12/2026 en los LWC y las Lightning pages de la carpeta
// salesforce: tableros de KPI, resúmenes 360, cronologías de hitos, guías de etapa, campos faltantes, asistentes de alta
// y de carga, kanban). Acá van recreados con blueprints de SLDS y datos inventados; ningún dato de un cliente.
const indicadores = el('Indicadores', {
  titulo: null,
  indicadores: [
    { etiqueta: 'Ventas del año', valor: '$ 48,2 M', detalle: '+12% contra 2025', tono: 'exito' },
    { etiqueta: 'Oportunidades abiertas', valor: '7', detalle: '$ 21,6 M en juego', tono: null },
    { etiqueta: 'Casos abiertos', valor: '3', detalle: '1 vence hoy', tono: 'alerta' },
    { etiqueta: 'Última visita', valor: '18 días', detalle: 'Lucía Ferreyra, 15/11', tono: null },
  ],
})
const tableroEquipo = el('Indicadores', {
  titulo: 'Mi equipo este mes',
  indicadores: [
    { etiqueta: 'Leads nuevos', valor: '126', detalle: '41 sin contactar', tono: null },
    { etiqueta: 'Tasa de conversión', valor: '18%', detalle: 'meta 20%', tono: 'alerta' },
    { etiqueta: 'Ganadas', valor: '$ 9,8 M', detalle: '14 oportunidades', tono: 'exito' },
    { etiqueta: 'Vencidas', valor: '5', detalle: 'tareas de seguimiento', tono: 'error' },
  ],
})
const cronologia = el('Cronologia', {
  titulo: 'Actividad',
  eventos: [
    { tipo: 'tarea', titulo: 'Enviar propuesta revisada', fecha: 'Hoy', detalle: 'Asignada a Martina Rojas · vence hoy' },
    { tipo: 'llamada', titulo: 'Llamada con Ana Ruiz (Compras)', fecha: 'Ayer', detalle: 'Pide 30 días de plazo de pago.' },
    { tipo: 'correo', titulo: 'Cotización Renovación 2027', fecha: '28/11', detalle: 'Enviado a ana.ruiz@losandes.example' },
    { tipo: 'evento', titulo: 'Visita a la planta de Quilicura', fecha: '15/11', detalle: 'Lucía Ferreyra y Jorge Paredes' },
    { tipo: 'nota', titulo: 'Cambió de proveedor de transporte', fecha: '02/11', detalle: null },
  ],
})
const alta = (actual: string, secciones: unknown[]) => el('Asistente', {
  titulo: 'Alta de cliente', pasos: ['Datos de la empresa', 'Contacto', 'Datos de facturación', 'Documentos', 'Revisión'], actual, boton: 'Enviar a aprobación', secciones,
})
const guia = el('GuiaEtapa', {
  etapa: 'Propuesta',
  campos: [
    campo('Monto', 'moneda', '$ 12.400.000', { requerido: true }),
    campo('Fecha de cierre', 'fecha', '15/01/2027', { requerido: true }),
    campo('Competidor principal', 'picklist', 'Logística Pampa', { opciones: ['Logística Pampa', 'Otro', 'Ninguno'] }),
    campo('Decisor', 'lookup', 'Jorge Paredes'),
  ],
  guia: '• Confirma el monto con Compras antes de enviar la propuesta.\n• Adjunta la cotización firmada por el gerente.\n• Si el cliente pide más de 30 días de plazo, pasa por Finanzas.',
})
const faltantes = el('Faltantes', {
  titulo: 'Para enviar a aprobación', completos: 9, total: 12,
  faltan: ['Certificado de cuenta bancaria', 'Condición de pago', 'Contacto de tesorería'],
})
const kanban = el('Kanban', {
  objeto: 'Oportunidades', icono: 'opportunity', agrupadoPor: 'Etapa',
  columnas: [
    { titulo: 'Calificación', total: '$ 3,9 M', tarjetas: [{ titulo: 'Ampliación norte', lineas: ['Distribuidora Los Andes S.A.', '$ 3.900.000 · 28/02/2027'] }] },
    { titulo: 'Propuesta', total: '$ 12,4 M', tarjetas: [{ titulo: 'Renovación 2027', lineas: ['Distribuidora Los Andes S.A.', '$ 12.400.000 · 15/01/2027'] }] },
    { titulo: 'Negociación', total: '$ 25,3 M', tarjetas: [
      { titulo: 'Piloto Bogotá', lineas: ['Ferretería El Tornillo', '$ 7.250.000 · 20/12/2026'] },
      { titulo: 'Licencias 50 usuarios', lineas: ['Logística Pampa SRL', '$ 18.000.000 · 31/03/2027'] },
    ] },
    { titulo: 'Cerrada ganada', total: '$ 5,1 M', tarjetas: [{ titulo: 'Soporte anual', lineas: ['Ferretería El Tornillo', '$ 5.100.000 · 30/11/2026'] }] },
  ],
})
const resumen = el('Resumen360', {
  titulo: 'Resumen de la cuenta',
  resumen: 'Distribuidora Los Andes es cliente desde 2019 y compra por temporada. Este año creció 12% y tiene dos oportunidades abiertas por $ 16,3 M. Compras pidió más plazo de pago en la última llamada.',
  puntos: ['La Renovación 2027 está en Propuesta y cierra el 15/01.', 'Hay un caso de entrega atrasada que vence hoy.', 'Nadie la visita hace 18 días.'],
  fuente: 'las oportunidades, los casos y la actividad de los últimos 90 días',
})
const agente = el('PanelAgente', {
  titulo: 'Agentforce',
  mensajes: [
    { de: 'usuario', texto: '¿Qué le prometimos en la última llamada?' },
    { de: 'agente', texto: 'El 28/11 Laura Gómez le prometió mandar la propuesta con 60 días de plazo antes del viernes.' },
    { de: 'usuario', texto: '¿Tiene casos abiertos?' },
    { de: 'agente', texto: 'Uno: «Entrega atrasada en Mendoza», prioridad alta, vence hoy.' },
  ],
  sugerencias: ['Resumime la cuenta', '¿Qué oportunidades cierran este mes?'],
})
const paginaCon = (arriba: string[], lateral: string[], extra: Record<string, El>): Spec => spec('p', {
  p: el('Pantalla', { titulo: 'Cuenta · página de registro', tipo: 'registro', objeto: 'Cuenta', icono: 'account', origen: null, columnas: 2 }, ['tabs'], { cabecera: ['enc', ...arriba], lateral: [...lateral, 'tl'] }),
  enc: encabezado, tabs: el('Pestanas', { pestanas: ['Detalles'] }, ['det']), tl: el('Pestanas', { pestanas: ['Relacionado'] }, ['rel']),
  det: detalle(2), rel: el('Columna', {}, ['c', 'o']), c: contactos, o: oportunidades, ...extra,
})

const PATRONES: EntradaBiblioteca[] = [
  {
    id: 'cuenta-360', nombre: 'Cuenta 360', grupo: 'Patrones del equipo', slds: 'Record Home + Card + Activity Timeline',
    nivel: { tipo: 'cus', como: 'Lightning page de 3 zonas; los indicadores y el resumen son LWC (o Prompt Builder para el resumen)' },
    que: 'La página de registro que más repetimos: indicadores arriba, el detalle en pestañas y, a la derecha, el resumen escrito por IA y la cronología de actividad.',
    decir: 'La ficha de la cuenta con los números del cliente arriba, un resumen hecho por IA al costado y toda la actividad.', motores: ['libre'],
    variantes: [{ nombre: 'Cuenta', spec: paginaCon(['kpi'], ['res', 'cro'], { kpi: indicadores, res: resumen, cro: cronologia }) }],
  },
  {
    id: 'indicadores', nombre: 'Indicadores (KPI)', grupo: 'Patrones del equipo', slds: 'Card + Grid (sin blueprint propio)',
    nivel: { tipo: 'cus', como: 'LWC con Apex o, si alcanza con reportes, componentes de reporte en una página de inicio' },
    que: 'Números grandes con una línea de contexto. Arriba de una cuenta (ventas, casos, última visita) o como tablero de un equipo en la página de inicio. El motor los pone arriba de la página de registro, debajo del encabezado.',
    decir: 'Arriba de la cuenta quiero ver los casos abiertos, los SLA vencidos y el monto ganado.', motores: ['libre'],
    variantes: [{ nombre: 'De la cuenta', spec: uno(indicadores) }, { nombre: 'Tablero del equipo', spec: uno(tableroEquipo) }],
  },
  {
    id: 'cronologia', nombre: 'Cronología de actividad', grupo: 'Patrones del equipo', slds: 'Activity Timeline',
    nivel: { tipo: 'std', como: 'Componente estándar «Actividad»; una cronología de hitos propios ya es LWC' },
    que: 'Tareas, llamadas, correos, eventos y notas del registro, del más nuevo al más viejo.',
    decir: 'En la cuenta quiero ver la actividad: las llamadas, los correos y las tareas.', motores: ['libre'], variantes: [{ nombre: 'Cuenta', spec: uno(cronologia) }],
  },
  {
    id: 'guia-etapa', nombre: 'Guía de la etapa', grupo: 'Patrones del equipo', slds: 'Path (coaching)',
    nivel: { tipo: 'cfg', como: 'Path Settings: campos clave y consejos por etapa' },
    que: 'Debajo del path: los campos clave de la etapa actual y los consejos para avanzar a la siguiente. Sale sola en la página de registro cuando hay etapas.',
    decir: 'La oportunidad pasa por prospección, calificación, propuesta, negociación y cerrada.', motores: ['libre', 'guia'],
    variantes: [{ nombre: 'Propuesta', spec: spec('g', { g: el('Columna', {}, ['path', 'gu']), path, gu: guia }) }],
  },
  {
    id: 'faltantes', nombre: 'Te falta completar', grupo: 'Patrones del equipo', slds: 'Progress Bar + Scoped Notification',
    nivel: { tipo: 'cus', como: 'LWC que lee los campos obligatorios de la etapa (una regla de validación solo avisa al guardar)' },
    que: 'Cuánto falta para pasar de etapa o enviar a aprobación, con la lista de lo que falta. Evita el error al guardar. El motor lo pone debajo del path.',
    decir: 'Que el vendedor vea qué le falta completar para pasar a negociación: el monto y la fecha de cierre.', motores: ['libre'], variantes: [{ nombre: 'Antes de aprobar', spec: uno(faltantes) }],
  },
  {
    id: 'asistente', nombre: 'Asistente por pasos', grupo: 'Patrones del equipo', slds: 'Progress Indicator + Form',
    nivel: { tipo: 'cfg', como: 'Screen Flow con indicador de progreso; con carga de archivos o lógica compleja, LWC' },
    que: 'Un alta o una carga larga partida en pasos, con el avance arriba y Anterior / Siguiente abajo. El motor la arma como una pantalla aparte.',
    decir: 'Un asistente para dar de alta un cliente: primero la empresa, después el contacto y al final la facturación.', motores: ['libre'],
    variantes: [
      { nombre: 'Paso 1', spec: uno(alta('Datos de la empresa', [{ titulo: 'Datos de la empresa', campos: [
        campo('Razón social', 'texto', 'Distribuidora Los Andes S.A.', { requerido: true }), campo('RUT', 'texto', '76.123.456-7', { requerido: true }),
        campo('Tipo de persona', 'picklist', null, { opciones: ['Jurídica', 'Natural'], requerido: true }), campo('Sector', 'picklist', null, { opciones: ['Retail', 'Servicios', 'Manufactura'] }),
      ] }])) },
      { nombre: 'Paso 3', spec: uno(alta('Datos de facturación', [{ titulo: 'Datos de facturación', campos: [
        campo('Condición de pago', 'picklist', null, { opciones: ['Contado', '30 días', '60 días'], requerido: true }), campo('Correo de facturación', 'email', 'facturas@losandes.example', { requerido: true }),
        campo('Contacto de tesorería', 'lookup', null), campo('Observaciones', 'areaTexto', null),
      ] }])) },
    ],
  },
  {
    id: 'kanban', nombre: 'Kanban', grupo: 'Patrones del equipo', slds: 'Object Home + Tile',
    nivel: { tipo: 'std', como: 'Vista Kanban de una list view, agrupada por un picklist' },
    que: 'Una columna por etapa o estado, con el total de cada una y las tarjetas de los registros.',
    decir: 'Las oportunidades en un tablero Kanban por etapa.', motores: ['libre'], variantes: [{ nombre: 'Oportunidades', spec: uno(kanban) }],
  },
  {
    id: 'resumen-ia', nombre: 'Resumen con IA', grupo: 'Patrones del equipo', slds: 'Card',
    nivel: { tipo: 'cfg', como: 'Prompt Builder (plantilla de campo o de registro) en la página; con datos de varias fuentes, LWC' },
    que: 'Un párrafo que resume el registro y los puntos clave, siempre con de dónde sale y el aviso de revisarlo.',
    decir: 'Que arriba del caso haya un resumen hecho con Agentforce de en qué quedó.', motores: ['libre'], variantes: [{ nombre: 'Cuenta', spec: uno(resumen) }],
  },
  {
    id: 'panel-agente', nombre: 'Panel del agente', grupo: 'Patrones del equipo', slds: 'Chat + Card',
    nivel: { tipo: 'cfg', como: 'Agentforce (copiloto del empleado) en la página de registro, con temas y acciones que leen el registro' },
    que: 'Un panel al costado para charlar con un agente de Agentforce sobre el registro: preguntas sugeridas y respuestas con los datos.',
    decir: 'Al costado de la cuenta, un asistente para preguntarle qué le prometimos y si tiene casos abiertos.', motores: ['libre'], variantes: [{ nombre: 'Cuenta', spec: uno(agente) }],
  },
]

export const BIBLIOTECA: EntradaBiblioteca[] = [
  {
    id: 'pagina-registro', nombre: 'Página de registro', grupo: 'Pantallas', slds: 'Record Home (page header, path, tabs, cards)',
    que: 'La Lightning page completa de un objeto, a dos columnas si no dices otra cosa: arriba el encabezado y, si tiene etapas, el path con la guía de la etapa; abajo, el detalle a la izquierda y a la derecha lo que quedó por confirmar y Relacionado.',
    decir: 'Hay que crear el layout de cuentas en dos columnas, con nombre, apellido y teléfono, y toda la información relacionada.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Cuenta', spec: paginaRegistro() }],
  },
  {
    id: 'vista-lista', nombre: 'Vista de lista', grupo: 'Pantallas', slds: 'Object Home + Data Table',
    que: 'La list view de un objeto con su selector de vistas y una tabla. Las columnas de tipo estado se ven como insignias.',
    decir: 'Necesito ver la lista de oportunidades abiertas con la cuenta, la etapa, el monto y la fecha de cierre.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Oportunidades', spec: spec('p', { p: el('Pantalla', { titulo: 'Oportunidades · lista', tipo: 'lista', objeto: 'Oportunidad', icono: 'opportunity', origen: null }, ['v']), v: vistaLista }) }],
  },
  {
    id: 'aplicacion', nombre: 'App con pestañas', grupo: 'Pantallas', slds: 'Context Bar',
    que: 'La barra de la app Lightning con una pestaña por pantalla. El nombre de la app se toma de lo primero que digas y después no cambia.',
    decir: 'Es una app de ventas: cuentas, contactos y oportunidades.',
    motores: ['libre', 'guia'],
    variantes: [{ nombre: 'Ventas', spec: spec('a', {
      a: el('Aplicacion', { nombre: 'Ventas', cliente: null }, ['p1', 'p2']),
      p1: el('Pantalla', { titulo: 'Cuenta', tipo: 'registro', objeto: 'Cuenta', icono: 'account', origen: null }, ['e1']), e1: encabezado,
      p2: el('Pantalla', { titulo: 'Oportunidades', tipo: 'lista', objeto: 'Oportunidad', icono: 'opportunity', origen: null }, ['v']), v: vistaLista,
    }) }],
  },
  {
    id: 'diccionario', nombre: 'Diccionario de datos', grupo: 'Pantallas', slds: 'Data Table',
    que: 'Para el equipo técnico: objeto, API name, tipo de Salesforce, valores y si cada campo se dijo o es propuesto. No se ve en la vista para el cliente.',
    decir: null, nota: 'Sale solo, al final, en cuanto hay una página de registro con campos.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Campos', spec: uno(diccionario) }],
  },
  {
    id: 'encabezado', nombre: 'Encabezado del registro', grupo: 'Piezas', slds: 'Page Header (record home)',
    que: 'Ícono y nombre del objeto, el registro de ejemplo, hasta 5 campos destacados y los botones de acción.',
    decir: 'En la cabecera quiero ver el tipo de cuenta y el teléfono, con los botones Editar y Nuevo contacto.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Cuenta', spec: uno(encabezado) }],
  },
  {
    id: 'path', nombre: 'Path de etapas', grupo: 'Piezas', slds: 'Path',
    que: 'Las etapas por las que pasa el registro, con la actual marcada. Las de cierre van al final.',
    decir: 'La oportunidad pasa por prospección, calificación, propuesta y negociación, y se cierra ganada o perdida.',
    motores: ['libre', 'guia'],
    variantes: [
      { nombre: 'Confirmado', spec: uno(path) },
      { nombre: 'Con pendiente', spec: uno(el('Path', { ...path.props, pendiente: 'Falta confirmar si hay una etapa de aprobación antes de la propuesta.' })) },
    ],
  },
  {
    id: 'detalle', nombre: 'Detalle con campos', grupo: 'Piezas', slds: 'Record Detail (form, read-only)',
    que: 'Los campos en secciones. El globito marca lo que dijiste (pasa el mouse para ver la frase) y «propuesto» lo que sugerimos nosotros.',
    decir: 'Tiene que tener nombre, apellido, teléfono y correo.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Cuenta', spec: uno(detalle(2)) }],
  },
  {
    id: 'relacionada', nombre: 'Lista relacionada', grupo: 'Piezas', slds: 'Card + Data Table (related list)',
    que: 'Los registros relacionados en una tarjeta, con columnas y filas de ejemplo. Van en la pestaña Relacionado. En la columna lateral (páginas a 2 o 3 columnas) cada registro va como tile, como en Lightning, porque una tabla ahí se corta.',
    decir: 'En la cuenta quiero ver sus contactos con el cargo y el teléfono.',
    motores: ['libre', 'guia'],
    variantes: [{ nombre: 'Contactos', spec: uno(contactos) }, { nombre: 'Oportunidades', spec: uno(oportunidades) }, { nombre: 'En la columna lateral (tiles)', spec: uno(compacta(contactos)) }],
  },
  {
    id: 'pestanas', nombre: 'Pestañas', grupo: 'Piezas', slds: 'Tabs (default)',
    que: 'Detalles y Relacionado. La pestaña Relacionado aparece cuando hay al menos una lista relacionada.',
    decir: null, nota: 'Salen solas en la página de registro.',
    motores: ['libre', 'guia'], variantes: [{ nombre: 'Detalles y Relacionado', spec: spec('t', { t: el('Pestanas', { pestanas: ['Detalles', 'Relacionado'] }, ['d', 'r']), d: detalle(2), r: el('Columna', {}, ['c']), c: contactos }) }],
  },
  {
    id: 'tarjeta', nombre: 'Tarjeta', grupo: 'Piezas', slds: 'Card + Scoped Notification',
    que: 'Con tono alerta junta lo que quedó por confirmar, uno por renglón: qué falta, qué repreguntar y quién lo sabe. Sin tono es una tarjeta de la columna lateral con información puntual (semáforo de SLA, memoria del prospecto). Con tono info, en la guía de turnos, es lo que se configura en Setup.',
    decir: 'Eso lo tengo que consultar con el gerente comercial. Y al costado del caso, una tarjeta con el semáforo de SLA.',
    motores: ['libre', 'guia'],
    variantes: [{ nombre: 'Pendiente de confirmar', spec: uno(pendiente) }, { nombre: 'Setup (solo guía)', spec: uno(setup) }],
  },
  {
    id: 'columnas', nombre: 'Columnas: 1, 2 o 3', grupo: 'Variantes', slds: 'Grid (plantillas de Lightning page)',
    que: 'Las columnas de la página, como las plantillas de Lightning. Con 2 (si no dices nada) el detalle va a la izquierda y a la derecha la columna con lo pendiente y Relacionado. Con 3, las relacionadas pasan a la izquierda. Los campos del detalle siguen a 2 salvo que digas «los campos en una columna».',
    decir: 'El layout de cuentas a dos columnas.',
    motores: ['libre'],
    variantes: [1, 2, 3].map((n) => ({ nombre: `${n} ${n === 1 ? 'columna' : 'columnas'}`, spec: paginaRegistro(n) })),
  },
  {
    id: 'tipos-campo', nombre: 'Tipos de campo', grupo: 'Variantes', slds: 'Form Element',
    que: 'Los 12 tipos que se pueden pedir. En el detalle se ven como lectura; en el formulario de alta, como se cargan.',
    decir: 'Agrega la fecha de alta, el monto anual en pesos y una casilla de cliente activo.',
    motores: ['libre', 'guia'],
    variantes: [
      { nombre: 'Lectura', spec: uno(el('DetalleRegistro', { columnas: 3, secciones: [{ titulo: 'Los 12 tipos', campos: TODOS_LOS_TIPOS }] })) },
      { nombre: 'Carga', spec: uno(el('FormularioAlta', { objeto: 'Cuenta', titulo: 'Nueva cuenta', boton: 'Guardar', secciones: [{ titulo: 'Los 12 tipos', campos: TODOS_LOS_TIPOS.map((c) => ({ ...c, requerido: c.tipo === 'texto' })) }] })) },
    ],
  },
  {
    id: 'formulario-alta', nombre: 'Formulario de alta', grupo: 'Piezas', slds: 'Modal + Form',
    que: 'El modal «Nueva cuenta» con los campos para cargar. El asterisco rojo marca los obligatorios.',
    decir: 'El alta de un candidato nuevo con nombre, apellido y correo obligatorios.',
    motores: ['libre'],
    variantes: [{ nombre: 'Nueva cuenta', spec: uno(el('FormularioAlta', { objeto: 'Cuenta', titulo: 'Nueva cuenta', boton: 'Guardar', secciones: [{ titulo: 'Información de la cuenta', campos: camposCuenta.slice(0, 5).map((c, i) => ({ ...c, origen: null, requerido: i < 2 })) }] })) }],
  },
  {
    id: 'insignia', nombre: 'Insignia', grupo: 'Piezas', slds: 'Badge',
    que: 'Un estado corto con color. Dentro de una vista de lista, las columnas de tipo estado ya salen así.',
    decir: null, nota: 'Como pieza suelta todavía no la arma ningún motor; en las listas sí aparece.',
    motores: [],
    variantes: [{ nombre: 'Tonos', spec: spec('t', {
      t: el('Tarjeta', { titulo: 'Estados', icono: 'custom', texto: null, tono: null, origen: null }, ['i1', 'i2', 'i3', 'i4', 'i5']),
      i1: el('Insignia', { etiqueta: 'Activa', tono: 'exito' }), i2: el('Insignia', { etiqueta: 'Por vencer', tono: 'alerta' }),
      i3: el('Insignia', { etiqueta: 'Vencida', tono: 'error' }), i4: el('Insignia', { etiqueta: 'WhatsApp', tono: 'info' }), i5: el('Insignia', { etiqueta: 'Borrador', tono: 'neutro' }),
    }) }],
  },
  ...PATRONES,
  {
    id: 'iconos', nombre: `Íconos (${ICONOS.length})`, grupo: 'Variantes', slds: 'Icons (standard)',
    que: 'Los íconos estándar que puede usar cada objeto. El generador elige el que corresponde; si el objeto no tiene uno, usa «custom».',
    decir: null, nota: 'No hace falta nombrarlos: se eligen solos según el objeto.',
    motores: ['libre'], variantes: [],
  },
]

export const ICONOS_BIBLIOTECA = ICONOS

/** Las pestañas de la app (context bar) de un ejemplo: los hijos Pantalla de la raíz Aplicacion. */
export function titulosDe(s: Spec): { key: string; titulo: string; icono: string }[] {
  const els = (s as unknown as { root: string; elements: Record<string, El> }).elements
  const raiz = els[(s as unknown as { root: string }).root]
  if (raiz?.type !== 'Aplicacion') return []
  return raiz.children.map((k) => ({ key: k, titulo: String(els[k]?.props.titulo ?? k), icono: String(els[k]?.props.icono ?? 'custom') }))
}
