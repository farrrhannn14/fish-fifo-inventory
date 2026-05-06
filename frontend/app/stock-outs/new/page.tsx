"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"

type FishType = { id: string; name: string }
type FifoStock = {
  id: string
  fish_type_name: string
  quality: string
  remaining_weight_kg: number
  entered_at: string
  cold_storage_name: string
  fifo_rank: number
}

function formatTanggal(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  })
}

export default function StockOutNewPage() {
  const router = useRouter()
  const [fishTypes, setFishTypes] = useState<FishType[]>([])
  const [fifoPreview, setFifoPreview] = useState<FifoStock[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<any>(null)

  const [fishTypeId, setFishTypeId] = useState("")
  const [weightKg, setWeightKg] = useState("")  // ← string, bukan number
  const [destination, setDestination] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    fetch(`${API_BASE}/fish-types`).then((r) => r.json()).then((j) => setFishTypes(j.data))
  }, [])

  useEffect(() => {
    if (!fishTypeId) { setFifoPreview([]); return }
    fetch(`${API_BASE}/stocks/fifo?fish_type_id=${fishTypeId}`)
      .then((r) => r.json())
      .then((j) => setFifoPreview(j.data))
  }, [fishTypeId])

  function handleWeightChange(val: string) {
    if (/^\d*\.?\d*$/.test(val)) setWeightKg(val)
  }

  const totalTersedia = fifoPreview.reduce((sum, s) => sum + s.remaining_weight_kg, 0)

  function handleSubmit() {
    if (!fishTypeId) return setError("Pilih jenis ikan dulu")
    const berat = parseFloat(weightKg)
    if (!weightKg || isNaN(berat) || berat <= 0) return setError("Masukkan berat yang valid")
    if (berat > totalTersedia) return setError(`Stok tidak cukup. Tersedia: ${totalTersedia} kg`)
    if (!destination.trim()) return setError("Masukkan tujuan pengeluaran")

    setSubmitting(true)
    setError("")

    fetch(`${API_BASE}/stock-outs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fish_type_id: fishTypeId,
        total_weight_kg: berat,
        destination,
        out_at: new Date().toISOString(),
        notes: notes || null,
      }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setResult(j.data)
        else { setError(j.message || "Gagal mencatat pengeluaran"); setSubmitting(false) }
      })
      .catch(() => { setError("Gagal terhubung ke server"); setSubmitting(false) })
  }

  // Tampilan sukses
  if (result) {
    return (
      <div>
        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-2xl p-6 mb-4 text-center">
          <p className="text-5xl mb-3">✅</p>
          <h2 className="text-lg font-bold text-green-800 dark:text-green-200 mb-1">
            Pengeluaran Berhasil!
          </h2>
          <p className="text-sm text-green-700 dark:text-green-300">
            {result.total_weight_kg} kg berhasil dikeluarkan ke {result.destination}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 mb-4">
          <h3 className="font-semibold mb-3 text-sm">Batch yang Dikurangi (FIFO)</h3>
          {result.items.map((item: any, i: number) => (
            <div
              key={i}
              className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-800 last:border-0"
            >
              <span className="text-sm text-gray-500">Batch {i + 1}</span>
              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                {item.weight_kg} kg
              </span>
            </div>
          ))}
        </div>

        <button
          onClick={() => router.push("/stocks")}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold mb-3"
        >
          Lihat Daftar Stok
        </button>
        <button
          onClick={() => {
            setResult(null)
            setFishTypeId("")
            setWeightKg("")
            setDestination("")
            setNotes("")
            setSubmitting(false)
          }}
          className="w-full border border-blue-600 text-blue-600 dark:text-blue-400 py-4 rounded-xl font-bold"
        >
          Catat Pengeluaran Lagi
        </button>
      </div>
    )
  }

  return (
    <div>
      <button
        onClick={() => router.push("/stocks")}
        className="text-blue-600 dark:text-blue-400 text-sm mb-4 flex items-center gap-1"
      >
        ← Kembali
      </button>

      <h1 className="text-xl font-bold mb-1">Catat Ikan Keluar</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Sistem akan mengurangi stok berdasarkan FIFO
      </p>

      {error && (
        <div className="bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 p-3 rounded-xl mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Jenis Ikan */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Jenis Ikan <span className="text-red-500">*</span>
          </label>
          <select
            value={fishTypeId}
            onChange={(e) => setFishTypeId(e.target.value)}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          >
            <option value="">-- Pilih Jenis Ikan --</option>
            {fishTypes.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>

        {/* Preview FIFO */}
        {fifoPreview.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-2xl p-4">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-3">
              📦 Stok tersedia: <span className="font-bold">{totalTersedia} kg</span>
            </p>
            <div className="flex flex-col gap-2">
              {fifoPreview.map((s) => (
                <div
                  key={s.id}
                  className="flex justify-between items-center bg-white dark:bg-gray-900 rounded-xl px-3 py-2"
                >
                  <div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 mr-2">
                      #{s.fifo_rank}
                    </span>
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {s.cold_storage_name}
                    </span>
                  </div>
                  <span className="text-sm font-bold">{s.remaining_weight_kg} kg</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {fishTypeId && fifoPreview.length === 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200 p-3 rounded-xl text-sm">
            ⚠️ Tidak ada stok tersedia untuk jenis ikan ini
          </div>
        )}

        {/* Berat — type="text" biar tidak berubah sendiri */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Berat Keluar (kg) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={weightKg}
            onChange={(e) => handleWeightChange(e.target.value)}
            placeholder={totalTersedia > 0 ? `Maks: ${totalTersedia} kg` : "0"}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          />
        </div>

        {/* Tujuan */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Tujuan Pengeluaran <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="contoh: Restoran Laut Makassar"
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          />
        </div>

        {/* Catatan */}
        <div>
          <label className="text-sm font-semibold block mb-2">Catatan (opsional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="contoh: Pesanan untuk makan siang"
            rows={3}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm resize-none"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting || fifoPreview.length === 0}
          className={`w-full py-4 rounded-xl text-white font-bold text-base transition-all ${
            submitting || fifoPreview.length === 0
              ? "bg-red-300 cursor-not-allowed"
              : "bg-red-500 hover:bg-red-600 active:scale-95"
          }`}
        >
          {submitting ? "Memproses..." : "Catat Pengeluaran"}
        </button>
      </div>
    </div>
  )
}