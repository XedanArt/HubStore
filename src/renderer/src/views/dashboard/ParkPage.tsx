import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  BatteryCharging,
  Box,
  Boxes,
  Cable,
  Laptop,
  Monitor,
  Network,
  Printer,
  Server,
  Share2,
  Smartphone,
  Tablet,
  Wifi,
  type LucideIcon,
} from "lucide-react"
import { useFranchiseStore } from "../../store/franchise.store"
import type { Franchise } from "../../store/franchise.store"
import { useParkStore } from "../../store/park.store"
import type { ParkDeviceRow } from "../../../../shared/ipc"

// =========================
// CATALOGUE DES TYPES D'APPAREILS (barre d'outils)
// =========================
const DEVICE_TYPES: { type: string; label: string; icon: LucideIcon }[] = [
  { type: "switch", label: "Switch", icon: Network },
  { type: "baie-brassage", label: "Baie de brassage", icon: Boxes },
  { type: "serveur", label: "Serveur", icon: Server },
  { type: "pc-client", label: "PC Client", icon: Laptop },
  { type: "dispatch", label: "Dispatch", icon: Share2 },
  { type: "borne", label: "Borne", icon: Smartphone },
  { type: "box", label: "Box", icon: Wifi },
  { type: "cisco-meraki", label: "Boîtier Cisco/Meraki", icon: Cable },
  { type: "ecran", label: "Écran", icon: Monitor },
  { type: "ecran-tactile", label: "Écran tactile", icon: Tablet },
  { type: "imprimante", label: "Imprimante", icon: Printer },
  { type: "onduleur", label: "Onduleur", icon: BatteryCharging },
  { type: "autre", label: "Autre", icon: Box },
]

function typeLabel(type: string): string {
  return DEVICE_TYPES.find(t => t.type === type)?.label ?? type
}

const DEVICE_WIDTH = 120
const DEVICE_HEIGHT = 64

export default function ParkPage() {
  const { franchises, loadFranchises } = useFranchiseStore()
  const {
    devices,
    loading,
    error,
    loadDevices,
    addDevice,
    updateDevice,
    deleteDevice,
    reset,
  } = useParkStore()

  const [selected, setSelected] = useState<Franchise | null>(null)
  const [editing, setEditing] = useState<ParkDeviceRow | null>(null)
  const [dragOffset, setDragOffset] = useState<{ id: number; x: number; y: number } | null>(null)

  const canvasRef = useRef<HTMLDivElement>(null)
  /** Type d'appareil en cours d'ajout — ouvre sa fiche dès que la ligne est connue. */
  const pendingNewType = useRef<string | null>(null)

  useEffect(() => {
    void loadFranchises()
  }, [loadFranchises])

  // Nettoie le store quand on quitte la vue.
  useEffect(() => {
    return () => {
      reset()
    }
  }, [reset])

  // Ouvre automatiquement la fiche du dernier appareil du type demandé.
  useEffect(() => {
    const type = pendingNewType.current
    if (!type) return
    pendingNewType.current = null

    const candidates = devices.filter(d => d.type === type)
    if (candidates.length > 0) {
      setEditing(candidates[candidates.length - 1])
    }
  }, [devices])

  const openFranchise = (franchise: Franchise) => {
    setSelected(franchise)
    void loadDevices(franchise.id)
  }

  const backToList = () => {
    setSelected(null)
    reset()
  }

  // =========================
  // ÉTAPE 1 — LISTE DES FRANCHISES
  // =========================
  if (!selected) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">
            Parcs informatiques
          </h1>
          <p className="text-text-secondary">
            Par franchise : voici vos besoins techniques et comment les parcs
            informatiques sont construits.
          </p>
        </div>

        {franchises.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucune franchise pour le moment. Créez d'abord une franchise
              (vue « Gestion des entrées »).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {franchises.map(franchise => (
              <button
                key={franchise.id}
                onClick={() => openFranchise(franchise)}
                className="
                  text-left p-5 rounded-xl

                  bg-surface-base
                  border border-border-base

                  shadow-sm hover:shadow-lg
                  hover:-translate-y-1 transform
                  hover:bg-surface-hover

                  transition
                "
              >
                <h2 className="text-lg font-semibold mb-1">
                  {franchise.name}
                </h2>
                <p className="text-sm text-text-secondary">
                  Code : {franchise.code} · {franchise.sites.length} site(s)
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // =========================
  // ÉTAPE 2 — CONFIGURATION DU PARC
  // =========================
  const handleAddDevice = async (type: string, label: string) => {
    // Position en cascade pour ne pas superposer les appareils.
    const x = 24 + (devices.length % 6) * 32
    const y = 24 + Math.floor(devices.length / 6) * 32

    pendingNewType.current = type
    await addDevice({ franchiseId: selected.id, type, label, x, y })
  }

  const startDrag = (event: React.MouseEvent, device: ParkDeviceRow) => {
    event.preventDefault()
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const startX = event.clientX
    const startY = event.clientY
    let moved = false

    const onMove = (ev: MouseEvent) => {
      moved = true
      const nx = Math.min(
        Math.max(device.x + ev.clientX - startX, 0),
        Math.max(rect.width - DEVICE_WIDTH, 0),
      )
      const ny = Math.min(
        Math.max(device.y + ev.clientY - startY, 0),
        Math.max(rect.height - DEVICE_HEIGHT, 0),
      )
      setDragOffset({ id: device.id, x: nx - device.x, y: ny - device.y })
    }

    const onUp = (ev: MouseEvent) => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
      setDragOffset(null)

      if (moved) {
        // Persistance de la position finale.
        const nx = Math.min(
          Math.max(device.x + ev.clientX - startX, 0),
          Math.max(rect.width - DEVICE_WIDTH, 0),
        )
        const ny = Math.min(
          Math.max(device.y + ev.clientY - startY, 0),
          Math.max(rect.height - DEVICE_HEIGHT, 0),
        )
        void updateDevice(device.id, { x: nx, y: ny })
      } else {
        // Simple clic → boîte de dialogue de description.
        setEditing(device)
      }
    }

    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex items-center gap-4">
        <button
          onClick={backToList}
          className="
            px-4 py-2 rounded-lg

            bg-surface-base
            border border-border-base

            shadow-sm hover:shadow-lg
            hover:-translate-y-1 transform
            hover:bg-surface-hover

            transition
          "
        >
          <ArrowLeft size={16} className="inline mr-2" />
          Retour
        </button>

        <div>
          <h1 className="text-2xl font-semibold">
            Configuration du parc — {selected.name}
          </h1>
          <p className="text-text-secondary">
            Glissez les appareils sur le plan ; cliquez dessus pour les
            décrire.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
          {error}
        </div>
      )}

      <div className="flex gap-4 items-start">
        {/* ========================= */}
        {/* PLAN DE TRAVAIL CENTRAL */}
        {/* ========================= */}
        <div
          ref={canvasRef}
          className="
            relative flex-1 min-h-[65vh] rounded-xl overflow-hidden

            bg-surface-base
            border border-border-base
          "
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(128,128,128,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,128,128,0.08) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          {loading && devices.length === 0 && (
            <p className="absolute top-4 left-4 text-text-secondary">
              Chargement…
            </p>
          )}

          {!loading && devices.length === 0 && (
            <p className="absolute inset-0 flex items-center justify-center text-text-secondary pointer-events-none">
              Le plan est vide — utilisez la barre d'outils à droite pour
              ajouter des appareils.
            </p>
          )}

          {devices.map(device => {
            const isDragging = dragOffset?.id === device.id
            const x = device.x + (isDragging ? dragOffset.x : 0)
            const y = device.y + (isDragging ? dragOffset.y : 0)

            return (
              <div
                key={device.id}
                onMouseDown={event => startDrag(event, device)}
                className="
                  absolute flex flex-col items-center justify-center gap-1
                  p-2 rounded-lg text-center select-none

                  bg-surface-hover
                  border border-border-base

                  shadow-sm hover:shadow-lg
                  hover:-translate-y-0.5

                  transition
                  cursor-move
                "
                style={{
                  left: x,
                  top: y,
                  width: DEVICE_WIDTH,
                  height: DEVICE_HEIGHT,
                  zIndex: isDragging ? 10 : 1,
                }}
                title="Cliquer pour décrire · glisser pour déplacer"
              >
                <span className="text-xs font-semibold leading-tight">
                  {device.label}
                </span>
                <span className="text-[10px] text-text-secondary leading-tight">
                  {typeLabel(device.type)}
                </span>
              </div>
            )
          })}
        </div>

        {/* ========================= */}
        {/* BARRE D'OUTILS (droite) */}
        {/* ========================= */}
        <div
          className="
            w-60 shrink-0 p-4 rounded-xl space-y-2

            bg-surface-base
            border border-border-base
          "
        >
          <p className="text-sm font-semibold mb-2">Appareils</p>

          {DEVICE_TYPES.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.type}
                onClick={() => void handleAddDevice(item.type, item.label)}
                className="
                  w-full flex items-center gap-3
                  px-3 py-2 rounded-lg text-sm

                  bg-surface-base
                  border border-border-base

                  hover:bg-surface-hover
                  transition
                "
              >
                <Icon size={16} />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ========================= */}
      {/* BOÎTE DE DIALOGUE — DESCRIPTION DU MATÉRIEL */}
      {/* ========================= */}
      {editing && (
        <DeviceDialog
          device={editing}
          onSave={async data => {
            await updateDevice(editing.id, data)
            setEditing(null)
          }}
          onDelete={async () => {
            if (window.confirm("Supprimer cet appareil du plan ?")) {
              await deleteDevice(editing.id)
              setEditing(null)
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

// =========================
// BOÎTE DE DIALOGUE : description du matériel
// =========================
function DeviceDialog({
  device,
  onSave,
  onDelete,
  onClose,
}: {
  device: ParkDeviceRow
  onSave: (data: Partial<ParkDeviceRow>) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const [label, setLabel] = useState(device.label)
  const [brand, setBrand] = useState(device.brand ?? "")
  const [model, setModel] = useState(device.model ?? "")
  const [serialNumber, setSerialNumber] = useState(device.serialNumber ?? "")
  const [notes, setNotes] = useState(device.notes ?? "")

  const inputClass =
    "w-full mt-1 p-2 rounded bg-surface-hover border border-border-base"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="
          w-full max-w-md p-6 space-y-4 rounded-xl

          bg-surface-base
          border border-border-base
        "
        onClick={event => event.stopPropagation()}
      >
        <div>
          <h2 className="text-xl font-semibold">
            Décrire le matériel — {typeLabel(device.type)}
          </h2>
          <p className="text-sm text-text-secondary">
            Marque, modèle, numéro de série…
          </p>
        </div>

        <div>
          <label className="text-sm font-medium">Nom affiché *</label>
          <input
            className={inputClass}
            value={label}
            onChange={event => setLabel(event.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Marque</label>
            <input
              className={inputClass}
              value={brand}
              onChange={event => setBrand(event.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Modèle</label>
            <input
              className={inputClass}
              value={model}
              onChange={event => setModel(event.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">N° de série</label>
          <input
            className={inputClass}
            value={serialNumber}
            onChange={event => setSerialNumber(event.target.value)}
          />
        </div>

        <div>
          <label className="text-sm font-medium">Notes</label>
          <textarea
            className={inputClass}
            rows={3}
            value={notes}
            onChange={event => setNotes(event.target.value)}
          />
        </div>

        <div className="flex justify-between gap-3 pt-2">
          <button
            onClick={() => void onDelete()}
            className="
              px-4 py-2 rounded-lg
              bg-red-500/15 text-red-400
              border border-red-500/20
              hover:bg-red-500/25
              transition
            "
          >
            Supprimer
          </button>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="
                px-4 py-2 rounded-lg
                bg-surface-base
                border border-border-base
                hover:bg-surface-hover
                transition
              "
            >
              Annuler
            </button>
            <button
              onClick={() =>
                void onSave({
                  label: label.trim() || device.label,
                  brand: brand.trim() || null,
                  model: model.trim() || null,
                  serialNumber: serialNumber.trim() || null,
                  notes: notes.trim() || null,
                })
              }
              className="
                px-4 py-2 rounded-lg
                bg-blue-500/15 text-blue-400
                border border-blue-500/20
                hover:bg-blue-500/25
                transition
              "
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}