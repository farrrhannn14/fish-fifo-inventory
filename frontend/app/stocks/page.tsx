"use client"
import { useEffect, useState } from "react"
import Link from "next/link"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL

type FishType = { id: string; name: string }
type Stock = {
  id: string
  fish_type_name: string
  quality: string
  remaining_weight_kg: number
  entered_at: string
  cold_storage_name: string
  location_label: string
  fifo_rank: number
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  })
}

function badgeKualitas(quality: string) {
  if (quality === "baik") return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
  if (quality === "sedang") return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
  return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
}

export default function StocksPage() {
  const [stocks, setStocks] = useState<Stock[]>([])
  const [fishTypes, setFishTypes] = useState<FishType[]>([])
  const [selectedFishType, setSelectedFishType] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    fetch(`${API_BASE}/fish-types`)
      .then((r) => r.json())
      .then((j) => setFishTypes(j.data))
  }, [])

  function fetchStocks() {
    setLoading(true)
    setError("")
    const url = selectedFishType
      ? `${API_BASE}/stocks/fifo?fish_type_id=${selectedFishType}`
      : `${API_BASE}/stocks/fifo`

    fetch(url)
      .then((r) => r.json())
      .then((j) => { setStocks(j.data); setLoading(false) })
      .catch(() => { setError("Gagal memuat data stok."); setLoading(false) })
  }

  useEffect(() => { fetchStocks() }, [selectedFishType])

  function handleDelete(id: string) {
    setDeletingId(id)
    fetch(`${API_BASE}/stocks/${id}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) fetchStocks()
        else setError("Gagal menghapus stok")
        setDeletingId(null)
      })
      .catch(() => { setError("Gagal terhubung ke server"); setDeletingId(null) })
  }

  function handleReset() {
    setResetting(true)
    fetch(`${API_BASE}/stocks/reset`, { method: "DELETE" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) { fetchStocks(); setShowResetConfirm(false) }
        else setError("Gagal mereset data")
        setResetting(false)
      })
      .catch(() => { setError("Gagal terhubung ke server"); setResetting(false) })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">Daftar Stok Ikan</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Diurutkan berdasarkan FIFO</p>
        </div>
        <div className="flex gap-2">
          {stocks.length > 0 && (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="text-red-500 border border-red-300 dark:border-red-700 text-xs px-3 py-2 rounded-lg font-semibold hover:bg-red-50 dark:hover:bg-red-950"
            >
              Reset
            </button>
          )}
          <Link
            href="/stocks/new"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg font-semibold"
          >
            + Tambah
          </Link>
        </div>
      </div>

      {/* Konfirmasi reset */}
      {showResetConfirm && (
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-2xl p-4 mb-4">
          <p className="font-semibold text-red-700 dark:text-red-300 mb-1">Hapus semua stok?</p>
          <p className="text-sm text-red-600 dark:text-red-400 mb-3">
            Semua riwayat stok masuk dan keluar akan dihapus. Tindakan ini tidak bisa dibatalkan.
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

      <select
        value={selectedFishType}
        onChange={(e) => setSelectedFishType(e.target.value)}
        className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm mb-4"
      >
        <option value="">Semua Jenis Ikan</option>
        {fishTypes.map((f) => (
          <option key={f.id} value={f.id}>{f.name}</option>
        ))}
      </select>

      {error && (
        <div className="bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 p-3 rounded-xl mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      {loading && (
        <p className="text-center text-gray-400 py-10">Memuat data stok...</p>
      )}

      {!loading && stocks.length === 0 && !error && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-5xl mb-3">🐟</p>
          <p className="font-semibold text-gray-600 dark:text-gray-300">Tidak ada stok tersedia</p>
          <p className="text-sm mt-1">Belum ada ikan untuk jenis ini</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {!loading && stocks.map((stok) => (
          <div
            key={stok.id}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-sm"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                {stok.fifo_rank}
              </span>
              <span className="font-bold text-base flex-1">{stok.fish_type_name}</span>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${badgeKualitas(stok.quality)}`}>
                {stok.quality}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm mb-3">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1">Sisa Berat</p>
                <p className="font-bold text-blue-600 dark:text-blue-400">
                  {stok.remaining_weight_kg} kg
                </p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1">Waktu Masuk</p>
                <p className="font-medium text-xs">{formatTanggal(stok.entered_at)}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 col-span-2">
                <p className="text-xs text-gray-400 mb-1">Lokasi</p>
                <p className="font-medium">{stok.cold_storage_name} — {stok.location_label}</p>
              </div>
            </div>

            {/* Tombol hapus */}
            <button
              onClick={() => handleDelete(stok.id)}
              disabled={deletingId === stok.id}
              className="w-full text-red-500 border border-red-200 dark:border-red-800 py-2 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
            >
              {deletingId === stok.id ? "Menghapus..." : "🗑 Hapus Batch Ini"}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}