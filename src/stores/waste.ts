import { defineStore } from 'pinia'
import { ref } from 'vue'
import { seedData } from '@/data/mock'
import { canAddStop, mtrValidate, slugify } from '@/data/query'
import type {
  Destination,
  Generator,
  Material,
  Mtr,
  MtrValidation,
  PickupRequest,
  PickupStatus,
  Route,
  RouteStatus,
  Stop,
  Transporter,
  Vehicle,
  Weighing,
} from '@/data/types'

/**
 * A semente nasce com datas relativas a "agora". Guardada por muito tempo no
 * navegador, as rotas de hoje virariam passado — por isso a base é refeita
 * depois de algumas horas.
 */
const SEED_TTL_MS = 6 * 3_600_000

const nextId = (list: { id: number }[]) => (list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1)

/** O que a operação recebe ao tentar encaixar uma parada numa rota. */
export interface AddStopResult {
  ok: boolean
  /** kg que passariam da capacidade útil (0 quando cabe). */
  overflowKg: number
  capacity: number
  wouldBe: number
  /** Ordem da parada a partir da qual a carga estoura. */
  fromOrder: number | null
}

export interface NewStopInput {
  generatorId: number
  estimatedKg: number
  windowFrom: string
  windowTo: string
  note?: string
}

export const useWasteStore = defineStore(
  'ws-data',
  () => {
    const seed = seedData()

    const materials = ref<Material[]>(seed.materials)
    const generators = ref<Generator[]>(seed.generators)
    const vehicles = ref<Vehicle[]>(seed.vehicles)
    const routes = ref<Route[]>(seed.routes)
    const weighings = ref<Weighing[]>(seed.weighings)
    const mtrs = ref<Mtr[]>(seed.mtrs)
    const destinations = ref<Destination[]>(seed.destinations)
    const transporters = ref<Transporter[]>(seed.transporters)
    const requests = ref<PickupRequest[]>(seed.requests)
    const seededAt = ref<number>(seed.seededAt)

    // ---- materiais e clientes --------------------------------------------
    function saveMaterial(patch: Partial<Material> & { id?: number }): Material {
      const list = materials.value
      if (patch.id) {
        const updated = list.map((m) => (m.id === patch.id ? { ...m, ...patch } : m))
        materials.value = updated
        return updated.find((m) => m.id === patch.id)!
      }
      const material: Material = {
        id: nextId(list),
        slug: slugify(patch.name ?? 'material'),
        name: patch.name ?? 'Material',
        stream: patch.stream ?? 'reciclavel',
        wasteClass: patch.wasteClass ?? 'II-B',
        pricePerTon: patch.pricePerTon ?? 0,
        accepted: patch.accepted ?? true,
        refusalReason: patch.refusalReason,
        howToPrepare: patch.howToPrepare ?? '',
        destination: patch.destination ?? '',
        icon: patch.icon ?? 'package',
        color: patch.color ?? '#1f9d55',
        co2FactorPerKg: patch.co2FactorPerKg ?? 0,
        imageSeed: patch.imageSeed ?? `material-${slugify(patch.name ?? 'novo')}`,
      }
      materials.value = [...list, material]
      return material
    }

    function removeMaterial(id: number) {
      materials.value = materials.value.filter((m) => m.id !== id)
    }

    function saveGenerator(patch: Partial<Generator> & { id?: number }): Generator {
      const list = generators.value
      if (patch.id) {
        const updated = list.map((g) => (g.id === patch.id ? { ...g, ...patch } : g))
        generators.value = updated
        return updated.find((g) => g.id === patch.id)!
      }
      const generator: Generator = {
        id: nextId(list),
        slug: slugify(patch.name ?? 'cliente'),
        name: patch.name ?? 'Cliente',
        kind: patch.kind ?? 'comercio',
        cnpj: patch.cnpj ?? '',
        contact: patch.contact ?? '',
        email: patch.email ?? '',
        phone: patch.phone ?? '',
        address: patch.address ?? { street: '', district: '', city: '', uf: 'SP', zip: '' },
        lat: patch.lat ?? -23.55,
        lng: patch.lng ?? -46.63,
        frequency: patch.frequency ?? 'semanal',
        materialIds: patch.materialIds ?? [],
        contractSince: patch.contractSince ?? new Date(seededAt.value).toISOString().slice(0, 10),
        active: patch.active ?? true,
        avatarSeed: patch.avatarSeed ?? `contato-${slugify(patch.contact ?? 'novo')}`,
      }
      generators.value = [...list, generator]
      return generator
    }

    function removeGenerator(id: number) {
      generators.value = generators.value.filter((g) => g.id !== id)
    }

    function toggleGeneratorActive(id: number) {
      generators.value = generators.value.map((g) => (g.id === id ? { ...g, active: !g.active } : g))
    }

    // ---- rotas ------------------------------------------------------------
    function saveRoute(patch: Partial<Route> & { id?: number }): Route {
      const list = routes.value
      if (patch.id) {
        const updated = list.map((r) => (r.id === patch.id ? { ...r, ...patch } : r))
        routes.value = updated
        return updated.find((r) => r.id === patch.id)!
      }
      const id = nextId(list)
      const route: Route = {
        id,
        code: patch.code ?? `RT-${String(id).padStart(4, '0')}`,
        date: patch.date ?? new Date(seededAt.value).toISOString().slice(0, 10),
        vehicleId: patch.vehicleId ?? vehicles.value[0]?.id ?? 1,
        driver: patch.driver ?? vehicles.value[0]?.driver ?? '',
        status: patch.status ?? 'planejada',
        stops: patch.stops ?? [],
      }
      routes.value = [...list, route]
      return route
    }

    function removeRoute(id: number) {
      routes.value = routes.value.filter((r) => r.id !== id)
    }

    /** Recusa a parada que estoura a capacidade, dizendo quanto passou e onde. */
    function addStop(routeId: number, input: NewStopInput): AddStopResult {
      const route = routes.value.find((r) => r.id === routeId)
      if (!route) return { ok: false, overflowKg: 0, capacity: 0, wouldBe: 0, fromOrder: null }

      const check = canAddStop(route, vehicles.value, input.estimatedKg)
      if (!check.ok) {
        // A parada NÃO entra: a rota estouraria a capacidade útil do veículo.
        // Devolvemos de qual parada em diante a carga passa do teto.
        let cumulative = 0
        let fromOrder: number | null = null
        const ordered = [...route.stops].sort((a, b) => a.order - b.order)
        for (const stop of ordered) {
          cumulative += stop.estimatedKg
          if (cumulative > check.capacity) {
            fromOrder = stop.order
            break
          }
        }
        if (fromOrder === null) fromOrder = ordered.length + 1
        return { ...check, fromOrder }
      }

      const allStops = routes.value.flatMap((r) => r.stops)
      const stop: Stop = {
        id: nextId(allStops),
        generatorId: input.generatorId,
        order: route.stops.length + 1,
        windowFrom: input.windowFrom,
        windowTo: input.windowTo,
        estimatedKg: input.estimatedKg,
        status: 'agendada',
        note: input.note,
      }
      routes.value = routes.value.map((r) => (r.id === routeId ? { ...r, stops: [...r.stops, stop] } : r))
      return { ...check, fromOrder: null }
    }

    function removeStop(routeId: number, stopId: number) {
      routes.value = routes.value.map((r) =>
        r.id === routeId
          ? { ...r, stops: r.stops.filter((s) => s.id !== stopId).map((s, i) => ({ ...s, order: i + 1 })) }
          : r
      )
    }

    function reorderStops(routeId: number, orderedStopIds: number[]) {
      routes.value = routes.value.map((r) => {
        if (r.id !== routeId) return r
        const byId = new Map(r.stops.map((s) => [s.id, s]))
        const stops: Stop[] = []
        orderedStopIds.forEach((id, i) => {
          const stop = byId.get(id)
          if (stop) {
            stops.push({ ...stop, order: i + 1 })
            byId.delete(id)
          }
        })
        // Qualquer parada que tenha ficado de fora entra no fim, em ordem.
        for (const rest of byId.values()) stops.push({ ...rest, order: stops.length + 1 })
        return { ...r, stops }
      })
    }

    function setStopStatus(routeId: number, stopId: number, status: PickupStatus) {
      routes.value = routes.value.map((r) =>
        r.id === routeId ? { ...r, stops: r.stops.map((s) => (s.id === stopId ? { ...s, status } : s)) } : r
      )
    }

    function setRouteStatus(routeId: number, status: RouteStatus) {
      routes.value = routes.value.map((r) => (r.id === routeId ? { ...r, status } : r))
    }

    // ---- balança ----------------------------------------------------------
    function saveWeighing(patch: Partial<Weighing> & { id?: number }): Weighing {
      const list = weighings.value
      if (patch.id) {
        const updated = list.map((w) => (w.id === patch.id ? { ...w, ...patch } : w))
        weighings.value = updated
        return updated.find((w) => w.id === patch.id)!
      }
      const id = nextId(list)
      const vehicleId = patch.vehicleId ?? vehicles.value[0]?.id ?? 1
      const vehicle = vehicles.value.find((v) => v.id === vehicleId)
      const weighing: Weighing = {
        id,
        ticket: patch.ticket ?? `BL-${String(2400 + id).padStart(4, '0')}`,
        routeId: patch.routeId ?? 0,
        vehicleId,
        inAt: patch.inAt ?? new Date(seededAt.value).toISOString(),
        outAt: patch.outAt ?? new Date(seededAt.value).toISOString(),
        grossKg: patch.grossKg ?? 0,
        // A tara padrão vem do cadastro do veículo; a balança pode sobrescrever.
        tareKg: patch.tareKg ?? vehicle?.tareKg ?? 0,
        lines: patch.lines ?? [],
        operator: patch.operator ?? 'Operação',
      }
      weighings.value = [...list, weighing]
      return weighing
    }

    function setWeighingLine(weighingId: number, materialId: number, kg: number) {
      weighings.value = weighings.value.map((w) => {
        if (w.id !== weighingId) return w
        const exists = w.lines.some((l) => l.materialId === materialId)
        const lines = exists
          ? w.lines.map((l) => (l.materialId === materialId ? { ...l, kg } : l))
          : [...w.lines, { materialId, kg }]
        return { ...w, lines }
      })
    }

    function removeWeighingLine(weighingId: number, materialId: number) {
      weighings.value = weighings.value.map((w) =>
        w.id === weighingId ? { ...w, lines: w.lines.filter((l) => l.materialId !== materialId) } : w
      )
    }

    /** Joga a diferença do rateio na linha escolhida — a correção da conferência. */
    function balanceWeighing(weighingId: number, materialId: number) {
      weighings.value = weighings.value.map((w) => {
        if (w.id !== weighingId) return w
        const net = w.grossKg - w.tareKg
        const declared = w.lines.reduce((acc, l) => acc + l.kg, 0)
        const diff = net - declared
        const exists = w.lines.some((l) => l.materialId === materialId)
        const lines = exists
          ? w.lines.map((l) => (l.materialId === materialId ? { ...l, kg: Math.max(0, l.kg + diff) } : l))
          : [...w.lines, { materialId, kg: Math.max(0, diff) }]
        return { ...w, lines }
      })
    }

    // ---- MTR ---------------------------------------------------------------
    function saveMtr(patch: Partial<Mtr> & { id?: number }): Mtr {
      const list = mtrs.value
      if (patch.id) {
        const updated = list.map((m) => (m.id === patch.id ? { ...m, ...patch } : m))
        mtrs.value = updated
        return updated.find((m) => m.id === patch.id)!
      }
      const id = nextId(list)
      const mtr: Mtr = {
        id,
        number: patch.number ?? `MTR-2026${String(100 + id).padStart(4, '0')}`,
        status: patch.status ?? 'rascunho',
        issuedAt: patch.issuedAt ?? new Date(seededAt.value).toISOString(),
        generatorId: patch.generatorId ?? null,
        transporterId: patch.transporterId ?? null,
        destinationId: patch.destinationId ?? null,
        lines: patch.lines ?? [],
      }
      mtrs.value = [...list, mtr]
      return mtr
    }

    function removeMtr(id: number) {
      mtrs.value = mtrs.value.filter((m) => m.id !== id)
    }

    /** Só emite se `mtrValidate` passar; senão devolve o que falta. */
    function issueMtr(id: number): MtrValidation {
      const mtr = mtrs.value.find((m) => m.id === id)
      if (!mtr) return { ok: false, missing: [{ key: 'mtr.issues.notFound' }] }

      const validation = mtrValidate(mtr, {
        generators: generators.value,
        transporters: transporters.value,
        destinations: destinations.value,
        materials: materials.value,
      })
      // Recusa explícita: o manifesto continua rascunho e a tela lista o motivo.
      if (!validation.ok) return validation

      mtrs.value = mtrs.value.map((m) => (m.id === id ? { ...m, status: 'emitido' } : m))
      return validation
    }

    function setMtrStatus(id: number, status: Mtr['status']) {
      mtrs.value = mtrs.value.map((m) => (m.id === id ? { ...m, status } : m))
    }

    // ---- solicitações -------------------------------------------------------
    function createRequest(
      input: Omit<PickupRequest, 'id' | 'code' | 'status' | 'createdAt'> & { createdAt: string }
    ): PickupRequest {
      const list = requests.value
      const id = nextId(list)
      const request: PickupRequest = {
        ...input,
        id,
        code: `SC-${String(3100 + id).padStart(4, '0')}`,
        status: 'solicitada',
      }
      requests.value = [request, ...list]
      return request
    }

    function setRequestStatus(id: number, status: PickupStatus) {
      requests.value = requests.value.map((r) => (r.id === id ? { ...r, status } : r))
    }

    function reset() {
      const fresh = seedData()
      materials.value = fresh.materials
      generators.value = fresh.generators
      vehicles.value = fresh.vehicles
      routes.value = fresh.routes
      weighings.value = fresh.weighings
      mtrs.value = fresh.mtrs
      destinations.value = fresh.destinations
      transporters.value = fresh.transporters
      requests.value = fresh.requests
      seededAt.value = fresh.seededAt
    }

    return {
      materials,
      generators,
      vehicles,
      routes,
      weighings,
      mtrs,
      destinations,
      transporters,
      requests,
      seededAt,
      saveMaterial,
      removeMaterial,
      saveGenerator,
      removeGenerator,
      toggleGeneratorActive,
      saveRoute,
      removeRoute,
      addStop,
      removeStop,
      reorderStops,
      setStopStatus,
      setRouteStatus,
      saveWeighing,
      setWeighingLine,
      removeWeighingLine,
      balanceWeighing,
      saveMtr,
      removeMtr,
      issueMtr,
      setMtrStatus,
      createRequest,
      setRequestStatus,
      reset,
    }
  },
  {
    persist: {
      key: 'ws-data',
      pick: [
        'materials',
        'generators',
        'vehicles',
        'routes',
        'weighings',
        'mtrs',
        'destinations',
        'transporters',
        'requests',
        'seededAt',
      ],
      // Semente velha = rotas de "hoje" no passado: melhor recomeçar.
      // O `$persist` é obrigatório aqui: o plugin só assina as mutações depois
      // do `afterHydrate`, então sem ele a base velha continuaria no storage.
      afterHydrate(ctx) {
        const store = ctx.store as unknown as { seededAt: number; reset: () => void; $persist?: () => void }
        if (Date.now() - store.seededAt > SEED_TTL_MS) {
          store.reset()
          store.$persist?.()
        }
      },
    },
  }
)
