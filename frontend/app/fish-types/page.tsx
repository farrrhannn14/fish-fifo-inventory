"use client"
import { useEffect, useState } from "react"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL

type FishType = {
  id: string
  name: string
  image_url: string
  description: string
}

export default function FishTypesPage() {
  const [fishTypes, setFishTypes] = useState<FishType[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  const [name, setName] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [description, setDescription] = useState("")

  function fetchFishTypes() {
    setLoading(true)
    fetch(`${API_BASE}/fish-types`)
      .then((r) => r.json())
      .then((j) => { setFishTypes(j.data); setLoading(false) })
      .catch(() => { setError("Gagal memuat data."); setLoading(false) })
  }

  useEffect(() => { fetchFishTypes() }, [])

  function handleSubmit() {
    if (!name.trim()) return setError("Nama ikan wajib diisi")
    setSubmitting(true)
    setError("")

    fetch(`${API_BASE}/fish-types`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, image_url: imageUrl || null, description: description || null }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) {
          setSuccess(`${name} berhasil ditambahkan!`)
          setName(""); setImageUrl(""); setDescription("")
          setShowForm(false)
          fetchFishTypes()
        } else setError("Gagal menambahkan jenis ikan")
        setSubmitting(false)
      })
      .catch(() => { setError("Gagal terhubung ke server"); setSubmitting(false) })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Jenis Ikan</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Master data jenis ikan</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setError(""); setSuccess("") }}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg font-semibold"
        >
          {showForm ? "Batal" : "+ Tambah"}
        </button>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 p-3 rounded-xl mb-4 text-sm">
          ✅ {success}
        </div>
      )}
      {error && (
        <div className="bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 p-3 rounded-xl mb-4 text-sm">
          ❌ {error}
        </div>
      )}

      {showForm && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 mb-6">
          <h2 className="font-bold mb-4">Tambah Jenis Ikan</h2>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-sm font-semibold block mb-1">
                Nama Ikan <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="contoh: Tuna"
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-semibold block mb-1">URL Gambar</label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="contoh: /images/tuna.png"
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-semibold block mb-1">Deskripsi</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="contoh: Ikan tuna sirip kuning segar"
                rows={3}
                className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm resize-none"
              />
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className={`w-full py-3 rounded-xl text-white font-bold transition-all ${
                submitting ? "bg-blue-300 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {submitting ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      )}

      {loading && <p className="text-center text-gray-400 py-10">Memuat data...</p>}

      {!loading && fishTypes.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-5xl mb-3">🐟</p>
          <p className="font-semibold text-gray-600 dark:text-gray-300">Belum ada jenis ikan</p>
          <p className="text-sm mt-1">Klik + Tambah untuk menambahkan</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {!loading && fishTypes.map((fish) => (
          <div
            key={fish.id}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-4 shadow-sm"
          >
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-2xl shrink-0">
              🐟
            </div>
            <div>
              <p className="font-bold">{fish.name}</p>
              {fish.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{fish.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}