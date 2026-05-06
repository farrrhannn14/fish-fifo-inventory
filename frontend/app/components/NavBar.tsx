 "use client"
import Link from "next/link"
import { usePathname } from "next/navigation"

const navItems = [
  { label: "Dashboard", path: "/dashboard", icon: "📊" },
  { label: "Stok", path: "/stocks", icon: "📦" },
  { label: "Keluar", path: "/stock-outs", icon: "📋" },
  { label: "Jenis Ikan", path: "/fish-types", icon: "🐟" },
  { label: "Gudang", path: "/cold-storages", icon: "🏭" },
]

export default function NavBar() {
  const pathname = usePathname()

  return (
    <>
      {/* Top bar */}
      <header className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-blue-700 dark:text-blue-400">
              FishFlow
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Manajemen Inventori Ikan
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/stocks/new"
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-semibold"
            >
              + Stok Masuk
            </Link>
            <Link
              href="/stock-outs/new"
              className="text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg font-semibold"
            >
              − Stok Keluar
            </Link>
          </div>
        </div>
      </header>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-lg mx-auto flex">
          {navItems.map((item) => {
            const isActive = pathname === item.path ||
              (item.path === "/stocks" && pathname.startsWith("/stocks"))
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex-1 flex flex-col items-center py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span>{item.label}</span>
                {isActive && (
                  <span className="mt-0.5 w-4 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                )}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Spacer bawah biar konten tidak ketutup navbar */}
      <div className="h-16" />
    </>
  )
}