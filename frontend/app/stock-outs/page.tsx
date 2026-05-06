 "use client"
import { useEffect, useState } from "react"
import Link from "next/link"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"

type StockOutItem = {
  stock_batch_id: string
  fish_type_name: string
  weight_kg: number
}

type StockOut = {
  id: string
  destination: string
  total_weight_kg: number
  out_at: string
  notes: string
  items: StockOutItem[]
  created_at: string
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  })
}

export default function StockOutsPage() {
  const [stockOuts, setStockOuts] = useState<StockOut[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  function fetchStockOuts() {
    setLoading(true)
    setError("")
    fetch(`${API_BASE}/stock-outs`)
      .then((r) => r.json())
      .then((j) => { setStockOuts(j.data); setLoading(false) })
      .catch(() => { setError("Gagal memuat data."); setLoading(false) })
  }

  useEffect(() => { fetchStockOuts() }, [])

  function handleDelete(id: string) {
    setDeletingId(id)
    fetch(`${API_BASE}/stock-outs/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) fetchStockOuts()
        else setError("Gagal menghapus riwayat")
        setDeletingId(null)
      })
      .catch(() => { setError("Gagal terhubung ke server"); setDeletingId(null) })
  }

  function handleReset() {
    setResetting(true)
    fetch(`${API_BASE}/stock-outs/reset`, { method: "DELETE" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) { fetchStockOuts(); setShowResetConfirm(false) }
        else setError("Gagal mereset data")
        setResetting(false)
      })
      .catch(() => { setError("Gagal terhubung ke server"); setResetting(false) })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">Riwayat Pengeluaran</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Semua catatan ikan keluar
          </p>
        </div>
        <div className="flex gap-2">
          {stockOuts.length > 0 && (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="text-red-500 border border-red-300 dark:border-red-700 text-xs px-3 py-2 rounded-lg font-semibold hover:bg-red-50 dark:hover:bg-red-950"
            >
              Reset
            </button>
          )}
          <Link
            href="/stock-outs/new"
            className="bg-red-500 hover:bg-red-600 text-white text-sm px-4 py-2 rounded-lg font-semibold"
          >
            − Catat Keluar
          </Link>
        </div>
      </div>

      {/* Konfirmasi reset */}
      {showResetConfirm && (
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-2xl p-4 mb-4">
          <p className="font-semibold text-red-700 dark:text-red-300 mb-1">
            Hapus semua riwayat pengeluaran?
          </p>
          <p className="text-sm text-red-600 dark:text-red-400 mb-3">
            Semua catatan pengeluaran akan dihapus. Tindakan ini tidak bisa dibatalkan.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleReset}
              disabled={resetting}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-xl text-sm font-bold"
            >
              {resetting ? "Menghapus..." : "Ya, Hapus Semua"}
            </button>
            <button
              onClick={() => setShowResetConfirm(false)}
              className="flex-1 border border-gray-300 dark:border-gray-700 py-2 rounded-xl text-sm font-bold"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 p-3 rounded-xl mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      {loading && (
        <p className="text-center text-gray-400 py-10">Memuat riwayat...</p>
      )}

      {!loading && stockOuts.length === 0 && !error && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-5xl mb-3">📋</p>
          <p className="font-semibold text-gray-600 dark:text-gray-300">
            Belum ada riwayat pengeluaran
          </p>
          <p className="text-sm mt-1">Catat pengeluaran ikan pertama lo</p>
          <Link
            href="/stock-outs/new"
            className="inline-block mt-4 bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-xl text-sm font-semibold"
          >
            Catat Sekarang
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {!loading && stockOuts.map((so) => (
          <div
            key={so.id}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-sm"
          >
            {/* Header kartu */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center text-xl shrink-0">
                  📦
                </div>
                <div>
                  <p className="font-bold text-sm">{so.destination}</p>
                  <p className="text-xs text-gray-400">{formatTanggal(so.out_at)}</p>
                </div>
              </div>
              <span className="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 text-sm font-bold px-3 py-1 rounded-full shrink-0">
                {so.total_weight_kg} kg
              </span>
            </div>

            {/* Catatan */}
            {so.notes && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 italic">
                "{so.notes}"
              </p>
            )}

            {/* Detail batch — bisa expand */}
            {so.items && so.items.length > 0 && (
              <button
                onClick={() => setExpandedId(expandedId === so.id ? null : so.id)}
                className="text-xs text-blue-600 dark:text-blue-400 mb-2 font-semibold"
              >
                {expandedId === so.id ? "▲ Sembunyikan detail" : `▼ Lihat ${so.items.length} batch`}
              </button>
            )}

            {expandedId === so.id && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 mb-3">
                {so.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-gray-700 last:border-0 text-sm"
                  >
                    <span className="text-gray-500 dark:text-gray-400">
                      {item.fish_type_name || `Batch ${i + 1}`}
                    </span>
                    <span className="font-semibold">{item.weight_kg} kg</span>
                  </div>
                ))}
              </div>
            )}

            {/* Tombol hapus */}
            <button
              onClick={() => handleDelete(so.id)}
              disabled={deletingId === so.id}
              className="w-full text-red-500 border border-red-200 dark:border-red-800 py-2 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
            >
              {deletingId === so.id ? "Menghapus..." : "🗑 Hapus Riwayat Ini"}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}