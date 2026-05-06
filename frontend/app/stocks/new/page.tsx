"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"

type FishType = { id: string; name: string }
type ColdStorage = { id: string; name: string; location_label: string }

export default function StockNewPage() {
  const router = useRouter()
  const [fishTypes, setFishTypes] = useState<FishType[]>([])
  const [coldStorages, setColdStorages] = useState<ColdStorage[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const [fishTypeId, setFishTypeId] = useState("")
  const [coldStorageId, setColdStorageId] = useState("")
  const [quality, setQuality] = useState("")
  const [weightKg, setWeightKg] = useState("")  // ← string, bukan number
  const [enteredAt, setEnteredAt] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    const now = new Date()
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    setEnteredAt(local.toISOString().slice(0, 16))

    fetch(`${API_BASE}/fish-types`).then((r) => r.json()).then((j) => setFishTypes(j.data))
    fetch(`${API_BASE}/cold-storages`).then((r) => r.json()).then((j) => setColdStorages(j.data))
  }, [])

  function handleWeightChange(val: string) {
    // Hanya izinkan angka dan satu titik desimal
    if (/^\d*\.?\d*$/.test(val)) setWeightKg(val)
  }

  function handleSubmit() {
    if (!fishTypeId) return setError("Pilih jenis ikan dulu")
    if (!coldStorageId) return setError("Pilih lokasi cold storage dulu")
    if (!quality) return setError("Pilih kualitas ikan")
    const berat = parseFloat(weightKg)
    if (!weightKg || isNaN(berat) || berat <= 0) return setError("Masukkan berat yang valid")
    if (!enteredAt) return setError("Masukkan waktu masuk")

    setSubmitting(true)
    setError("")

    fetch(`${API_BASE}/stocks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fish_type_id: fishTypeId,
        cold_storage_id: coldStorageId,
        quality,
        initial_weight_kg: berat,
        entered_at: new Date(enteredAt).toISOString(),
        notes: notes || null,
      }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) router.push("/stocks")
        else { setError("Gagal menyimpan stok"); setSubmitting(false) }
      })
      .catch(() => { setError("Gagal terhubung ke server"); setSubmitting(false) })
  }

  return (
    <div>
      <button
        onClick={() => router.push("/stocks")}
        className="text-blue-600 dark:text-blue-400 text-sm mb-4 flex items-center gap-1"
      >
        ← Kembali
      </button>

      <h1 className="text-xl font-bold mb-1">Tambah Stok Ikan</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Catat ikan yang baru masuk ke cold storage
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

        {/* Cold Storage */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Lokasi Cold Storage <span className="text-red-500">*</span>
          </label>
          <select
            value={coldStorageId}
            onChange={(e) => setColdStorageId(e.target.value)}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          >
            <option value="">-- Pilih Lokasi --</option>
            {coldStorages.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.location_label ? `(${c.location_label})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Kualitas */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Kualitas Ikan <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { val: "baik", label: "Baik", active: "bg-green-100 border-green-500 text-green-800 dark:bg-green-900 dark:text-green-200" },
              { val: "sedang", label: "Sedang", active: "bg-yellow-100 border-yellow-500 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
              { val: "buruk", label: "Buruk", active: "bg-red-100 border-red-500 text-red-800 dark:bg-red-900 dark:text-red-200" },
            ].map((q) => (
              <button
                key={q.val}
                onClick={() => setQuality(q.val)}
                className={`p-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                  quality === q.val
                    ? q.active
                    : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Berat — pakai type="text" biar tidak berubah sendiri */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Berat Ikan (kg) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={weightKg}
            onChange={(e) => handleWeightChange(e.target.value)}
            placeholder="contoh: 50"
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          />
        </div>

        {/* Waktu Masuk */}
        <div>
          <label className="text-sm font-semibold block mb-2">
            Waktu Masuk <span className="text-red-500">*</span>
          </label>
          <input
            type="datetime-local"
            value={enteredAt}
            onChange={(e) => setEnteredAt(e.target.value)}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
          />
        </div>

        {/* Catatan */}
        <div>
          <label className="text-sm font-semibold block mb-2">Catatan (opsional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="contoh: Tangkapan pagi dari kapal pertama"
            rows={3}
            className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm resize-none"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className={`w-full py-4 rounded-xl text-white font-bold text-base transition-all ${
            submitting ? "bg-blue-300 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 active:scale-95"
          }`}
        >
          {submitting ? "Menyimpan..." : "Simpan Stok Masuk"}
        </button>
      </div>
    </div>
  )
}