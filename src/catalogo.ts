// Catálogo de json-render: los componentes SLDS que el modelo puede usar y sus props (zod). No importa React, así lo
// puede usar también el servidor de vite para armar el prompt.
import { defineCatalog } from '@json-render/core'
import { schema } from '@json-render/react/schema'
import { z } from 'zod'

/** Íconos estándar de SLDS que se le ofrecen al modelo (todos existen en standard-sprite). */
export const ICONOS = [
  'account', 'contact', 'case', 'event', 'service_appointment', 'work_order', 'asset_object', 'product', 'call',
  'email', 'lead', 'opportunity', 'task', 'service_resource', 'entitlement', 'messaging_session', 'voice_call',
  'business_hours', 'maintenance_plan', 'custom',
] as const
const icono = z.enum(ICONOS)

export const TIPOS_CAMPO = [
  'texto', 'areaTexto', 'picklist', 'fecha', 'fechaHora', 'lookup', 'moneda', 'numero', 'casilla', 'telefono',
  'email', 'estado',
] as const

const campo = z.object({
  etiqueta: z.string(),
  tipo: z.enum(TIPOS_CAMPO),
  valor: z.string().nullable(),
  opciones: z.array(z.string()).nullable(),
  requerido: z.boolean().nullable(),
  ayuda: z.string().nullable(),
  /** Por qué está: «Por lo que dijo el cliente a las 01:18: «…»». Null = dato de ejemplo o de la solución. */
  origen: z.string().nullable().optional(),
})

const seccion = z.object({ titulo: z.string(), campos: z.array(campo) })
const tono = z.enum(['exito', 'alerta', 'error', 'info', 'neutro'])

export const catalogo = defineCatalog(schema, {
  components: {
    Aplicacion: {
      props: z.object({ nombre: z.string(), cliente: z.string().nullable() }),
      slots: ['default'],
      description:
        'Raíz única del spec. La app Lightning del cliente (barra de navegación). Sus hijos son SOLO elementos Pantalla, uno por pantalla que se va a construir.',
    },
    Pantalla: {
      props: z.object({
        titulo: z.string(),
        tipo: z.enum(['registro', 'lista', 'alta', 'inicio']),
        objeto: z.string(),
        icono,
        origen: z.string().nullable(),
        /** Columnas de la página (plantilla de Lightning): 1, 2 (detalle + lateral) o 3 (izquierda + detalle + lateral). */
        columnas: z.number().nullable().optional(),
      }),
      slots: ['default', 'lateral', 'cabecera', 'izquierda'],
      description:
        'Una pantalla de Salesforce. titulo tipo «Turno de taller · página de registro». tipo registro = record page (cabecera: EncabezadoRegistro y Path a todo el ancho; hijos: Pestanas con el detalle; lateral: Tarjeta y Pestanas con las relacionadas; izquierda, solo a 3 columnas: ListaRelacionada). tipo lista = list view (hijo: VistaLista). tipo alta = formulario de alta (hijo: FormularioAlta). origen = frase corta del cliente que justifica la pantalla.',
    },
    EncabezadoRegistro: {
      props: z.object({
        objeto: z.string(),
        titulo: z.string(),
        icono,
        destacados: z.array(z.object({ etiqueta: z.string(), valor: z.string() })),
        acciones: z.array(z.string()),
      }),
      slots: [],
      description: 'Page header de un registro: nombre del objeto, nombre del registro, hasta 5 campos destacados y botones de acción.',
    },
    Path: {
      props: z.object({ etapas: z.array(z.string()), actual: z.string(), pendiente: z.string().nullable() }),
      slots: [],
      description:
        'Path de etapas (estados) del registro. actual = etapa en curso. pendiente = nota si las etapas no están confirmadas por el cliente.',
    },
    DetalleRegistro: {
      props: z.object({ secciones: z.array(seccion), columnas: z.number().nullable() }),
      slots: [],
      description:
        'Detalle del registro en secciones de campos con su tipo (texto, picklist con opciones, fecha, fechaHora, lookup, moneda, número, casilla, teléfono, email, estado). valor = dato de ejemplo inventado.',
    },
    ListaRelacionada: {
      props: z.object({
        titulo: z.string(),
        icono,
        columnas: z.array(z.string()),
        filas: z.array(z.array(z.string())),
        origen: z.string().nullable().optional(),
        /** En una columna angosta (lateral o izquierda) cada registro va como tile, como en Lightning; si no, tabla. */
        compacta: z.boolean().nullable().optional(),
      }),
      slots: [],
      description: 'Related list en una card: registros relacionados (columnas y 2 a 3 filas de ejemplo). compacta = tiles para la columna lateral.',
    },
    VistaLista: {
      props: z.object({
        objeto: z.string(),
        icono,
        nombreVista: z.string(),
        vistas: z.array(z.string()).nullable(),
        columnas: z.array(z.object({ etiqueta: z.string(), tipo: z.enum(TIPOS_CAMPO) })),
        filas: z.array(z.array(z.string())),
      }),
      slots: [],
      description:
        'List view con el encabezado de objeto, selector de vista y una tabla (slds-table). 4 a 6 filas de ejemplo; en columnas tipo estado el valor se ve como badge.',
    },
    FormularioAlta: {
      props: z.object({ objeto: z.string(), titulo: z.string(), secciones: z.array(seccion), boton: z.string() }),
      slots: [],
      description: 'Formulario de alta (modal «Nuevo X»): secciones de campos editables; requerido marca el asterisco rojo.',
    },
    Tarjeta: {
      props: z.object({
        titulo: z.string(), icono, texto: z.string().nullable(), tono: tono.nullable(), origen: z.string().nullable().optional(),
        /** Una lista en vez de un párrafo: cada ítem con su detalle y quién lo sabe (los pendientes de confirmar). */
        items: z.array(z.object({ texto: z.string(), detalle: z.string().nullable(), quien: z.string().nullable() })).nullable().optional(),
      }),
      slots: ['default'],
      description:
        'Card de SLDS. Con tono alerta sirve para «Pendiente de confirmar»: lo que el cliente dijo que tiene que consultar.',
    },
    Pestanas: {
      props: z.object({ pestanas: z.array(z.string()) }),
      slots: ['default'],
      description: 'Tabs de SLDS. El hijo n se muestra en la pestaña n (por ejemplo Detalles = DetalleRegistro, Relacionado = ListaRelacionada).',
    },
    Columna: {
      props: z.object({}),
      slots: ['default'],
      description: 'Apila sus hijos (por ejemplo, las listas relacionadas de la pestaña Relacionado).',
    },
    Insignia: {
      props: z.object({ etiqueta: z.string(), tono }),
      slots: [],
      description: 'Badge de estado (por ejemplo SLA, canal, «Asistió»).',
    },

    // Patrones que el equipo repite en sus proyectos (LWC y Lightning pages de la carpeta salesforce), recreados con
    // blueprints de SLDS. Hoy solo los muestra la biblioteca: ningún motor los arma todavía.
    Indicadores: {
      props: z.object({
        titulo: z.string().nullable(),
        indicadores: z.array(z.object({ etiqueta: z.string(), valor: z.string(), detalle: z.string().nullable(), tono: tono.nullable() })),
      }),
      slots: [],
      description: 'Franja de indicadores (KPI): etiqueta, número grande y una línea de contexto. Arriba de una página de registro, de inicio o de una lista.',
    },
    Cronologia: {
      props: z.object({
        titulo: z.string(),
        eventos: z.array(z.object({ tipo: z.enum(['tarea', 'llamada', 'correo', 'evento', 'nota']), titulo: z.string(), fecha: z.string(), detalle: z.string().nullable() })),
      }),
      slots: [],
      description: 'Cronología de actividad (activity timeline): tareas, llamadas, correos, eventos y notas del registro, del más nuevo al más viejo.',
    },
    Asistente: {
      props: z.object({ titulo: z.string(), pasos: z.array(z.string()), actual: z.string(), secciones: z.array(seccion), boton: z.string() }),
      slots: [],
      description: 'Asistente de varios pasos (Screen Flow): indicador de progreso arriba, los campos del paso actual y los botones Anterior / Siguiente.',
    },
    GuiaEtapa: {
      props: z.object({ etapa: z.string(), campos: z.array(campo), guia: z.string() }),
      slots: [],
      description: 'Guía de la etapa del path (Path coaching): los campos clave de la etapa actual y los consejos para avanzar.',
    },
    Kanban: {
      props: z.object({
        objeto: z.string(),
        icono,
        agrupadoPor: z.string(),
        columnas: z.array(z.object({ titulo: z.string(), total: z.string().nullable(), tarjetas: z.array(z.object({ titulo: z.string(), lineas: z.array(z.string()) })) })),
      }),
      slots: [],
      description: 'Vista Kanban de una lista: una columna por valor (etapa, estado) con tarjetas de registro.',
    },
    Resumen360: {
      props: z.object({ titulo: z.string(), resumen: z.string(), puntos: z.array(z.string()), fuente: z.string() }),
      slots: [],
      description: 'Resumen del registro escrito por IA (Agentforce / Prompt Builder): un párrafo, los puntos clave y de dónde sale.',
    },
    PanelAgente: {
      props: z.object({
        titulo: z.string(),
        mensajes: z.array(z.object({ de: z.enum(['usuario', 'agente']), texto: z.string() })),
        sugerencias: z.array(z.string()).nullable().optional(),
      }),
      slots: [],
      description: 'Panel de Agentforce en la página de registro: una charla de ejemplo con el agente sobre el registro, preguntas sugeridas y la caja para escribir.',
    },
    Faltantes: {
      props: z.object({ titulo: z.string(), completos: z.number(), total: z.number(), faltan: z.array(z.string()) }),
      slots: [],
      description: '«Te falta completar»: barra de avance y la lista de campos que faltan para pasar de etapa o enviar a aprobación.',
    },
  },
  actions: {},
})

// El catálogo describe los componentes y sus props; el spec lo puede armar tu código (un ensamblador) o un modelo.
