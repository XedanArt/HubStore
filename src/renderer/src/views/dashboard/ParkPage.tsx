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
import BackToDashboard from "../../components/BackToDashboard"
import { useParkStore } from "../../store/park.store"
import type { ParkConfigRow, ParkDeviceRow } from "../../../../shared/ipc"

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

/** Côté d'une cellule de la grille (px) — unité d'accrochage des appareils. */
const GRID = 32
const DEVICE_WIDTH = 4 * GRID // 128 px : occupe exactement 4 cellules de grille
const DEVICE_HEIGHT = 2 * GRID // 64 px : occupe exactement 2 cellules de grille

/** Accroche une coordonnée au point d'ancrage de grille le plus proche. */
const snapToGrid = (value: number): number => Math.round(value / GRID) * GRID

/** Maintient une coordonnée accrochée dans le canevas, sans quitter la grille. */
const clampToCanvas = (value: number, canvasSize: number, deviceSize: number): number =>
  Math.max(0, Math.min(value, Math.floor(Math.max(canvasSize - deviceSize, 0) / GRID) * GRID))

export default function ParkPage() {
  const { franchises, loadFranchises } = useFranchiseStore()
  const {
    devices,
    configs,
    loading,
    error,
    loadConfigs,
    createConfig,
    updateConfig,
    deleteConfig,
    loadDevices,
    addDevice,
    updateDevice,
    deleteDevice,
    reset,
  } = useParkStore()

  const [selected, setSelected] = useState<Franchise | null>(null)
  /** Configuration de parc ouverte dans le canevas (étape 3). */
  const [activeConfig, setActiveConfig] = useState<ParkConfigRow | null>(null)
  const [editing, setEditing] = useState<ParkDeviceRow | null>(null)
  const [dragOffset, setDragOffset] = useState<{ id: number; x: number; y: number } | null>(null)
  /** Invite de saisie d'un nom de configuration (création/renommage).
   *  Remplace window.prompt, non fiable dans Electron. */
  const [namePrompt, setNamePrompt] = useState<
    null | { mode: "create"; config: null } | { mode: "rename"; config: ParkConfigRow }
  >(null)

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
    void loadConfigs(franchise.id)
  }

  const backToList = () => {
    setSelected(null)
    setActiveConfig(null)
    reset()
  }

  /** Retour de l'étape 3 (canevas) vers l'étape 2 (liste des configs). */
  const backToConfigs = () => {
    setActiveConfig(null)
  }

  // =========================
  // ÉTAPE 1 — LISTE DES FRANCHISES
  // =========================
  if (!selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <BackToDashboard />
          <div>
            <h1 className="text-2xl font-semibold">
              Parcs informatiques
            </h1>
            <p className="text-text-secondary">
              Par franchise : voici vos besoins techniques et comment les parcs
              informatiques sont construits.
            </p>
          </div>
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
  // ÉTAPE 2 — LISTE DES CONFIGURATIONS DE PARC
  // =========================
  /** Ouvre l'invite de nommage pour une nouvelle configuration. */
  const openCreateConfigPrompt = () => {
    setNamePrompt({ mode: "create", config: null })
  }

  /** Ouvre l'invite de nommage pour renommer une configuration. */
  const openRenameConfigPrompt = (config: ParkConfigRow) => {
    setNamePrompt({ mode: "rename", config })
  }

  /** Valide l'invite de nommage : crée (et ouvre le canevas) ou renomme
   *  selon le mode. */
  const confirmNamePrompt = async (name: string) => {
    const trimmed = name.trim()
    const prompt = namePrompt
    setNamePrompt(null)
    if (!prompt || !trimmed) return

    if (prompt.mode === "create") {
      const created = await createConfig(trimmed)
      if (!created) return

      // Ouvre directement le canevas de la configuration fraîchement créée.
      setActiveConfig(created)
      void loadDevices(created.id)
    } else {
      await updateConfig(prompt.config.id, trimmed)
    }
  }

  const handleDeleteConfig = async (config: ParkConfigRow) => {
    const confirmed = window.confirm(
      `Supprimer la configuration « ${config.name} » et ses ${config.deviceCount} appareil(s) ?`,
    )
    if (!confirmed) return
    await deleteConfig(config.id)
  }

  if (!activeConfig) {
    return (
      <div className="space-y-6">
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
              Parcs informatiques — {selected.name}
            </h1>
            <p className="text-text-secondary">
              Configurations de parc de la franchise : ouvrez un plan
              existant, renommez-le, supprimez-le ou créez-en une nouvelle.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-border-base bg-surface-base text-text-secondary">
            {error}
          </div>
        )}

        {loading && configs.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">Chargement…</p>
          </div>
        ) : configs.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-base border border-border-base">
            <p className="text-text-secondary">
              Aucune configuration pour cette franchise. Créez la première
              avec le bouton ci-dessous.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {configs.map(config => (
              <div
                key={config.id}
                className="
                  flex flex-col p-5 rounded-xl

                  bg-surface-base
                  border border-border-base

                  shadow-sm hover:shadow-lg
                  transition
                "
              >
                <h2 className="text-lg font-semibold mb-1">{config.name}</h2>
                <p className="text-sm text-text-secondary">
                  {config.deviceCount} appareil(s) · mise à jour le{" "}
                  {new Date(config.updatedAt).toLocaleDateString("fr-FR")}
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  <button
                    onClick={() => {
                      setActiveConfig(config)
                      void loadDevices(config.id)
                    }}
                    className="
                      px-4 py-2 rounded-lg
                      bg-blue-500/15 text-blue-400
                      border border-blue-500/20
                      hover:bg-blue-500/25
                      transition
                    "
                  >
                    Ouvrir le plan
                  </button>

                  <button
                    onClick={() => openRenameConfigPrompt(config)}
                    className="
                      px-4 py-2 rounded-lg
                      bg-surface-base
                      border border-border-base
                      hover:bg-surface-hover
                      transition
                    "
                  >
                    Renommer
                  </button>

                  <button
                    onClick={() => void handleDeleteConfig(config)}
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
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={openCreateConfigPrompt}
          className="
            px-4 py-2 rounded-lg
            bg-blue-500/15 text-blue-400
            border border-blue-500/20
            hover:bg-blue-500/25
            transition
          "
        >
          + Nouvelle configuration
        </button>

        {namePrompt && (
          <NamePromptDialog
            title={
              namePrompt.mode === "create"
                ? "Nouvelle configuration"
                : "Renommer la configuration"
            }
            placeholder="Ex. « Réseau salle vendeurs »"
            initialValue={
              namePrompt.mode === "rename" ? namePrompt.config.name : ""
            }
            confirmLabel={
              namePrompt.mode === "create"
                ? "Créer et ouvrir le plan"
                : "Renommer"
            }
            onConfirm={name => void confirmNamePrompt(name)}
            onClose={() => setNamePrompt(null)}
          />
        )}
      </div>
    )
  }

  // =========================
  // ÉTAPE 3 — CONFIGURATION DU PARC (canevas)
  // =========================
  const handleAddDevice = async (type: string, label: string) => {
    // Position en cascade (sur les points d'ancrage) pour ne pas superposer les appareils.
    const x = GRID + (devices.length % 6) * GRID
    const y = GRID + Math.floor(devices.length / 6) * GRID

    pendingNewType.current = type
    await addDevice({ configId: activeConfig.id, type, label, x, y })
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
      // Accrochage aux points d'ancrage de la grille pendant le glisser.
      const nx = clampToCanvas(snapToGrid(device.x + ev.clientX - startX), rect.width, DEVICE_WIDTH)
      const ny = clampToCanvas(snapToGrid(device.y + ev.clientY - startY), rect.height, DEVICE_HEIGHT)
      setDragOffset({ id: device.id, x: nx - device.x, y: ny - device.y })
    }

    const onUp = (ev: MouseEvent) => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
      setDragOffset(null)

      if (moved) {
        // Persistance de la position finale (accrochée à la grille).
        const nx = clampToCanvas(snapToGrid(device.x + ev.clientX - startX), rect.width, DEVICE_WIDTH)
        const ny = clampToCanvas(snapToGrid(device.y + ev.clientY - startY), rect.height, DEVICE_HEIGHT)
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
          onClick={backToConfigs}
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
            Configuration du parc — {activeConfig.name}
          </h1>
          <p className="text-text-secondary">
            Franchise {selected.name} · glissez les appareils — ils s'accrochent
            aux points d'ancrage de la grille ; cliquez dessus pour les décrire.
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
                className={`
                  absolute flex flex-col items-center justify-center gap-1
                  p-2 rounded-lg text-center select-none

                  bg-surface-hover
                  border border-border-base

                  shadow-sm hover:shadow-lg
                  hover:-translate-y-0.5

                  transition
                  cursor-move
                `}
                style={{
                  left: x,
                  top: y,
                  width: DEVICE_WIDTH,
                  height: DEVICE_HEIGHT,
                  zIndex: isDragging ? 10 : 1,
                  ...(isDragging && {
                    outline: "2px solid var(--accent-primary)",
                    boxShadow:
                      "0 0 0 4px color-mix(in srgb, var(--accent-primary) 25%, transparent)",
                  }),
                }}
                title="Cliquer pour décrire · glisser (accrochage à la grille)"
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
// BOÎTE DE DIALOGUE : nom de configuration (création / renommage)
// =========================
function NamePromptDialog({
  title,
  placeholder,
  initialValue,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string
  placeholder: string
  initialValue: string
  confirmLabel: string
  onConfirm: (name: string) => void
  onClose: () => void
}) {
  const [name, setName] = useState(initialValue)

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
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-sm text-text-secondary">
            Saisissez un nom pour identifier cette configuration de parc.
          </p>
        </div>

        <div>
          <label className="text-sm font-medium">Nom *</label>
          <input
            className="w-full mt-1 p-2 rounded bg-surface-hover border border-border-base"
            value={name}
            placeholder={placeholder}
            autoFocus
            onChange={event => setName(event.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && name.trim()) {
                onConfirm(name)
              }
            }}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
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
            disabled={!name.trim()}
            onClick={() => onConfirm(name)}
            className="
              px-4 py-2 rounded-lg
              bg-blue-500/15 text-blue-400
              border border-blue-500/20
              hover:bg-blue-500/25
              disabled:opacity-50 disabled:cursor-not-allowed
              transition
            "
          >
            {confirmLabel}
          </button>
        </div>
      </div>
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