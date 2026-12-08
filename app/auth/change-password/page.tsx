"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

type FieldErrors = Partial<
    Record<
        "email" | "current_password" | "password" | "password_confirmation",
        string
    >
>

function ChangePasswordForm() {
    const router = useRouter()
    const searchParams = useSearchParams()

    // Prefilled when the user is sent here right after logging in with a default password
    const [email, setEmail] = useState(searchParams.get("email") ?? "")
    const forced = searchParams.get("required") === "1"

    const [currentPassword, setCurrentPassword] = useState("")
    const [password, setPassword] = useState("")
    const [passwordConfirmation, setPasswordConfirmation] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
    const [done, setDone] = useState(false)

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        const errors: FieldErrors = {}

        if (!email.trim()) {
            errors.email = "Email harus diisi"
        } else if (!/^\S+@\S+\.\S+$/.test(email)) {
            errors.email = "Format email tidak valid"
        }

        if (!currentPassword) {
            errors.current_password = "Password lama harus diisi"
        }

        if (password.length < 8) {
            errors.password = "Password baru minimal 8 karakter"
        } else if (password === currentPassword) {
            errors.password = "Password baru harus berbeda dari password lama"
        }

        if (passwordConfirmation !== password) {
            errors.password_confirmation = "Konfirmasi password tidak sama"
        }

        setFieldErrors(errors)
        setError("")

        if (Object.keys(errors).length > 0) return

        setLoading(true)

        try {
            const response = await fetch(`${API_URL}/api/change-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    email,
                    current_password: currentPassword,
                    password,
                    password_confirmation: passwordConfirmation,
                }),
            })

            const result = await response.json().catch(() => null)

            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error(
                        "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
                    )
                }

                if (response.status === 422 && result?.errors) {
                    const serverErrors: FieldErrors = {}

                    for (const key of [
                        "email",
                        "current_password",
                        "password",
                        "password_confirmation",
                    ] as const) {
                        if (result.errors[key]?.[0]) {
                            serverErrors[key] = result.errors[key][0]
                        }
                    }

                    setFieldErrors(serverErrors)

                    if (Object.keys(serverErrors).length > 0) return
                }

                throw new Error(result?.message || "Gagal mengubah password")
            }

            // The server signs the user out everywhere, so log in again
            try {
                localStorage.removeItem("token")
            } catch {}

            setDone(true)
            setTimeout(() => router.replace("/auth/login"), 2000)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal mengubah password. Coba lagi."
            )
        } finally {
            setLoading(false)
        }
    }

    const inputClass = (hasError: boolean) =>
        `w-full rounded-lg border bg-white px-3 py-2 focus:outline-none focus:ring-1 ${
            hasError
                ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                : "border-zinc-300 focus:border-zinc-900 focus:ring-zinc-900"
        }`

    const labelClass = "mb-1 block text-sm font-medium text-zinc-700"
    const errorTextClass = "mt-1 text-sm text-red-600"

    if (done) {
        return (
            <div
                role="status"
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm text-zinc-950"
            >
                <p className="text-sm text-zinc-700">
                    Password berhasil diubah. Silakan masuk dengan password
                    baru.
                </p>

                <div className="mt-5 border-t border-zinc-200 pt-4">
                    <Link
                        href="/auth/login"
                        className="block w-full rounded-lg bg-black px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-zinc-800"
                    >
                        Masuk sekarang
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <>
            <div className="mb-6">
                <h1 className="text-4xl font-bold text-zinc-900">
                    Ganti Password
                </h1>
                <p className="mt-2 text-sm text-zinc-500">
                    {forced
                        ? "Akun Anda masih memakai password awal. Buat password baru sebelum melanjutkan."
                        : "Masukkan email dan password lama, lalu buat password baru."}
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            >
                <div className="space-y-4">
                    <div>
                        <label htmlFor="email" className={labelClass}>
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            autoFocus={!email}
                            aria-invalid={!!fieldErrors.email}
                            className={inputClass(!!fieldErrors.email)}
                        />
                        {fieldErrors.email && (
                            <p className={errorTextClass}>{fieldErrors.email}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="current_password" className={labelClass}>
                            {forced ? "Password Awal" : "Password Lama"}
                        </label>
                        <input
                            id="current_password"
                            type={showPassword ? "text" : "password"}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            autoComplete="current-password"
                            autoFocus={!!email}
                            aria-invalid={!!fieldErrors.current_password}
                            className={inputClass(!!fieldErrors.current_password)}
                        />
                        {fieldErrors.current_password && (
                            <p className={errorTextClass}>
                                {fieldErrors.current_password}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password" className={labelClass}>
                            Password Baru
                        </label>

                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                aria-invalid={!!fieldErrors.password}
                                className={`${inputClass(!!fieldErrors.password)} pr-16`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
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

                        {fieldErrors.password ? (
                            <p className={errorTextClass}>{fieldErrors.password}</p>
                        ) : (
                            <p className="mt-1 text-xs text-zinc-500">
                                Minimal 8 karakter.
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="password_confirmation"
                            className={labelClass}
                        >
                            Konfirmasi Password Baru
                        </label>
                        <input
                            id="password_confirmation"
                            type={showPassword ? "text" : "password"}
                            value={passwordConfirmation}
                            onChange={(e) =>
                                setPasswordConfirmation(e.target.value)
                            }
                            autoComplete="new-password"
                            aria-invalid={!!fieldErrors.password_confirmation}
                            className={inputClass(
                                !!fieldErrors.password_confirmation
                            )}
                        />
                        {fieldErrors.password_confirmation && (
                            <p className={errorTextClass}>
                                {fieldErrors.password_confirmation}
                            </p>
                        )}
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
                        {loading ? "Menyimpan..." : "Simpan password baru"}
                    </button>
                </div>
            </form>
        </>
    )
}

export default function ChangePasswordPage() {
    return (
        <div className="font-sans flex min-h-screen w-full items-center justify-center bg-zinc-50 p-6">
            <div className="w-full max-w-md">
                {/* useSearchParams needs Suspense for production builds */}
                <Suspense fallback={null}>
                    <ChangePasswordForm />
                </Suspense>

                <p className="mt-4 text-center text-sm text-zinc-500">
                    <Link
                        href="/auth/login"
                        className="font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-700"
                    >
                        Kembali ke halaman masuk
                    </Link>
                </p>
            </div>
        </div>
    )
}
