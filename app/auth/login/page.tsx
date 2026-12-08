"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

export default function LoginPage() {
    const router = useRouter()

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        if (!email || !password) {
            setError("Email dan password harus diisi")
            return
        }

        setLoading(true)
        setError("")

        try {
            const response = await fetch(`${API_URL}/api/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({ email, password }),
            })

            const result = await response.json().catch(() => null)

            if (!response.ok) {
                throw new Error(
                    result?.message || "Email atau password salah"
                )
          }

            if (result.user?.must_change_password) {
                router.push(
                    `/auth/change-password?required=1&email=${encodeURIComponent(email)}`
                )
                return
            }

            try {
                localStorage.setItem("token", result.token)
            } catch {
                throw new Error(
                    "Browser memblokir penyimpanan sesi. Aktifkan penyimpanan lokal lalu coba lagi."
                )
          }

          router.push("/")
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal masuk. Coba lagi."
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="font-sans flex min-h-screen w-full items-center justify-center bg-zinc-50 p-6 text-zinc-950">
            <div className="w-full max-w-md">
                <div className="mb-6">
                    <h1 className="text-4xl font-bold text-zinc-900">
                        Masuk
                    </h1>
                    <p className="mt-2 text-sm text-zinc-500">
                        Masuk untuk melihat tabel beban penyulang.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
                >
                    <div className="space-y-4">
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-1 block text-sm font-medium text-zinc-700"
                            >
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                autoFocus
                                required
                                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="password"
                                className="mb-1 block text-sm font-medium text-zinc-700"
                            >
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-3 pr-16 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Sembunyikan password"
                                            : "Tampilkan password"
                                    }
                                    className="absolute inset-y-0 right-0 px-3 text-sm font-medium text-zinc-500 hover:text-zinc-900"
                                >
                                    {showPassword ? "Sembunyikan" : "Lihat"}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="mt-5 border-t border-zinc-200 pt-4">
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? "Memproses..." : "Masuk"}
                        </button>
                  </div>
                  <p className="mt-4 text-center text-sm text-zinc-500">
                      <Link
                          href="/auth/change-password"
                          className="font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-700"
                      >
                          Ubah Password
                      </Link>
                  </p>
                </form>
        </div>
        </div>
    )
}
