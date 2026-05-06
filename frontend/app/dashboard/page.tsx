 "use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"

type Summary = {
  total_available_weight_kg: number
  total_stock_batches: number
  total_available_batches: number
  total_depleted_batches: number
  today_stock_in_kg: number
  today_stock_out_kg: number
  fish_type_summary: { fish_type_name: string; available_weight_kg: number }[]
  cold_storage_summary: { cold_storage_name: string; available_weight_kg: number }[]
}

type Movement = {
  id: string
  movement_type: string
  fish_type_name: string
  weight_kg: number
  description: string
  created_at: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [movements, setMovements] = useState<Movement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/dashboard/summary`).then((r) => r.json()),
      fetch(`${API_BASE}/dashboard/recent-movements?limit=5`).then((r) => r.json()),
    ]).then(([summaryData, movementsData]) => {
      setSummary(summaryData.data)
      setMovements(movementsData.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  function formatTanggal(iso: string) {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric", month: "short",
      hour: "2-digit", minute: "2-digit"
    })
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 480, margin: "0 auto", padding: 16, textAlign: "center", paddingTop: 80 }}>
        <p style={{ color: "#6b7280" }}>Memuat dashboard...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: "bold", margin: 0 }}>Dashboard</h1>
        <p style={{ fontSize: 13, color: "#6b7280", margin: "4px 0 0" }}>
          Ringkasan stok ikan hari ini
        </p>
      </div>

      {/* Kartu utama — total stok */}
      <div style={{
        background: "linear-gradient(135deg, #1e40af, #3b82f6)",
        borderRadius: 16, padding: 20, marginBottom: 16, color: "#fff"
      }}>
        <p style={{ fontSize: 13, margin: "0 0 4px", opacity: 0.8 }}>Total Stok Tersedia</p>
        <p style={{ fontSize: 36, fontWeight: "bold", margin: "0 0 16px" }}>
          {summary?.total_available_weight_kg ?? 0} kg
        </p>
        <div style={{ display: "flex", gap: 16 }}>
          <div>
            <p style={{ fontSize: 12, margin: "0 0 2px", opacity: 0.8 }}>Batch Aktif</p>
            <p style={{ fontSize: 20, fontWeight: "bold", margin: 0 }}>
              {summary?.total_available_batches ?? 0}
            </p>
          </div>
          <div>
            <p style={{ fontSize: 12, margin: "0 0 2px", opacity: 0.8 }}>Batch Habis</p>
            <p style={{ fontSize: 20, fontWeight: "bold", margin: 0 }}>
              {summary?.total_depleted_batches ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Stok hari ini */}
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <div style={{
          flex: 1, background: "#d1fae5", borderRadius: 12, padding: 16
        }}>
          <p style={{ fontSize: 12, color: "#065f46", margin: "0 0 4px", fontWeight: 600 }}>
            ↑ Masuk Hari Ini
          </p>
          <p style={{ fontSize: 22, fontWeight: "bold", color: "#065f46", margin: 0 }}>
            {summary?.today_stock_in_kg ?? 0} kg
          </p>
        </div>
        <div style={{
          flex: 1, background: "#fee2e2", borderRadius: 12, padding: 16
        }}>
          <p style={{ fontSize: 12, color: "#991b1b", margin: "0 0 4px", fontWeight: 600 }}>
            ↓ Keluar Hari Ini
          </p>
          <p style={{ fontSize: 22, fontWeight: "bold", color: "#991b1b", margin: 0 }}>
            {summary?.today_stock_out_kg ?? 0} kg
          </p>
        </div>
      </div>

      {/* Shortcut navigasi */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[
          { label: "Tambah Stok", path: "/stocks/new", bg: "#1e40af" },
          { label: "Catat Keluar", path: "/stock-outs/new", bg: "#dc2626" },
          { label: "Lihat Stok", path: "/stocks", bg: "#059669" },
        ].map((btn) => (
          <button
            key={btn.path}
            onClick={() => router.push(btn.path)}
            style={{
              flex: 1, background: btn.bg, color: "#fff",
              border: "none", borderRadius: 8, padding: "10px 4px",
              fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Summary per jenis ikan */}
      {summary?.fish_type_summary && summary.fish_type_summary.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: "bold", margin: "0 0 12px" }}>
            Stok per Jenis Ikan
          </h2>
          {summary.fish_type_summary.map((f) => (
            <div
              key={f.fish_type_name}
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "10px 0", borderBottom: "1px solid #f3f4f6",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 20 }}>🐟</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{f.fish_type_name}</span>
              </div>
              <span style={{
                background: "#dbeafe", color: "#1e40af",
                padding: "4px 12px", borderRadius: 999, fontSize: 13, fontWeight: 600
              }}>
                {f.available_weight_kg} kg
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Recent movements */}
      {movements.length > 0 && (
        <div>
          <h2 style={{ fontSize: 15, fontWeight: "bold", margin: "0 0 12px" }}>
            Aktivitas Terbaru
          </h2>
          {movements.map((m) => (
            <div
              key={m.id}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 0", borderBottom: "1px solid #f3f4f6",
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 999, flexShrink: 0,
                background: m.movement_type === "in" ? "#d1fae5" : "#fee2e2",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16,
              }}>
                {m.movement_type === "in" ? "↑" : "↓"}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, margin: 0, fontWeight: 600 }}>
                  {m.fish_type_name} — {m.weight_kg} kg
                </p>
                <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0" }}>
                  {formatTanggal(m.created_at)}
                </p>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999,
                background: m.movement_type === "in" ? "#d1fae5" : "#fee2e2",
                color: m.movement_type === "in" ? "#065f46" : "#991b1b",
              }}>
                {m.movement_type === "in" ? "MASUK" : "KELUAR"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}