"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

type User = {
    id: number
    name: string
    email: string
}

const getInitials = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")

export default function SideBar() {
    const pathname = usePathname()
    const router = useRouter()

    const [user, setUser] = useState<User | null>(null)
    const [loadingUser, setLoadingUser] = useState(true)
    const [loggingOut, setLoggingOut] = useState(false)

    const isBebanPenyulangActive =
        pathname === "/" || pathname === "/tabel-bp"
    const isIPPActive =
        pathname === "/dashboard-ipp" || pathname === "/tabel-ipp"
    const isToolsActive =
        pathname === "/tools-pickup"

    // Load the logged-in user's info
    useEffect(() => {
        const controller = new AbortController()

        const loadUser = async () => {
            let token: string | null = null

            try {
                token = localStorage.getItem("token")
            } catch {
                // storage blocked: treat as logged out
            }

            if (!token) {
                router.replace("/auth/login")
                return
            }

            try {
                const response = await fetch(`${API_URL}/api/user`, {
                    signal: controller.signal,
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                })

                // Token expired or revoked
                if (response.status === 401) {
                    try {
                        localStorage.removeItem("token")
                    } catch {}
                    router.replace("/login")
                    return
                }

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`)
                }

                setUser(await response.json())
            } catch (error) {
                if ((error as Error).name === "AbortError") return
                console.error("Gagal mengambil data user:", error)
            } finally {
                if (!controller.signal.aborted) setLoadingUser(false)
            }
        }

        loadUser()

        return () => controller.abort()
    }, [router])

    const handleLogout = async () => {
        setLoggingOut(true)

        try {
            const token = localStorage.getItem("token")

            if (token) {
                await fetch(`${API_URL}/api/logout`, {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                })
            }
        } catch (error) {
            // Log out locally even if the server call fails
            console.error("Gagal logout di server:", error)
        } finally {
            try {
                localStorage.removeItem("token")
            } catch {}
            router.replace("/auth/login")
        }
    }

    return (
        <div className="fixed left-0 top-0 flex h-screen w-60 flex-col overflow-y-auto bg-sky-800 text-white">
            {/* User profile */}
            <div className="border-b border-sky-700 bg-sky-900 p-5">
                {loadingUser ? (
                    <div className="flex animate-pulse items-center gap-3">
                        <div className="h-11 w-11 rounded-full bg-sky-700" />
                        <div className="flex-1 space-y-2">
                            <div className="h-3 w-24 rounded bg-sky-700" />
                            <div className="h-3 w-32 rounded bg-sky-700" />
                        </div>
                    </div>
                ) : user ? (
                    <div className="flex items-center gap-3">
                        <div
                            aria-hidden="true"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-sky-800"
                        >
                            {getInitials(user.name)}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p
                                className="truncate text-sm font-semibold"
                                title={user.name}
                            >
                                {user.name}
                            </p>
                            <p
                                className="truncate text-xs text-sky-200"
                                title={user.email}
                            >
                                {user.email}
                            </p>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-sky-200">
                        Data pengguna tidak tersedia
                    </p>
                )}
                <Link
                    href="/auth/change-password"
                    className="mt-4 block w-full rounded-lg border border-sky-600 px-3 py-2 text-center text-sm font-medium text-white transition-colors hover:bg-sky-700"
                >
                    Ganti Password
                </Link>
                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="mt-4 w-full rounded-lg border border-sky-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loggingOut ? "Keluar..." : "Keluar"}
                </button>
            </div>

            <div className="group w-full">
                <div
                    className={`
                        w-full p-10 text-center cursor-pointer
                        transition-colors duration-200
                        ${
                            isBebanPenyulangActive
                                ? "bg-sky-800"
                                : "hover:bg-sky-700"
                        }
                    `}
                >
                    Beban Penyulang
                </div>

                <div
                    className={`
                        w-full overflow-hidden text-left text-sm
                        transition-all duration-300 ease-out
                        ${
                            isBebanPenyulangActive
                                ? "max-h-40 opacity-100 translate-y-0"
                                : `
                                    max-h-0 opacity-0 -translate-y-2
                                    group-hover:max-h-40
                                    group-hover:opacity-100
                                    group-hover:translate-y-0
                                `
                        }
                    `}
                >
                    <Link
                        href="/"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}
                        Dashboard
                    </Link>

                    <Link
                        href="/tabel-bp"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/tabel-bp"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/tabel-bp" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}

                        Tabel
                    </Link>
                </div>
            </div>

            <div className="group w-full">
                <div
                    className={`
                        w-full p-10 text-center cursor-pointer
                        transition-colors duration-200
                        ${
                            isIPPActive
                                ? "bg-sky-800"
                                : "hover:bg-sky-700"
                        }
                    `}
                >
                    IPP
                </div>

                <div
                    className={`
                        w-full overflow-hidden text-left text-sm
                        transition-all duration-300 ease-out
                        ${
                            isIPPActive
                                ? "max-h-40 opacity-100 translate-y-0"
                                : `
                                    max-h-0 opacity-0 -translate-y-2
                                    group-hover:max-h-40
                                    group-hover:opacity-100
                                    group-hover:translate-y-0
                                `
                        }
                    `}
                >
                    <Link
                        href="/dashboard-ipp"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/dashboard-ipp"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/dashboard-ipp" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}
                        Dashboard
                    </Link>

                    <Link
                        href="/tabel-ipp"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/tabel-ipp"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/tabel-ipp" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}

                        Tabel
                    </Link>
                </div>
            </div>
            
            <div className="group w-full">
                <div
                    className={`
                        w-full p-10 text-center cursor-pointer
                        transition-colors duration-200
                        ${
                            isToolsActive
                                ? "bg-sky-800"
                                : "hover:bg-sky-700"
                        }
                    `}
                >
                    Tools
            </div>

                <div
                    className={`
                        w-full overflow-hidden text-left text-sm
                        transition-all duration-300 ease-out
                        ${
                            isToolsActive
                                ? "max-h-40 opacity-100 translate-y-0"
                                : `
                                    max-h-0 opacity-0 -translate-y-2
                                    group-hover:max-h-40
                                    group-hover:opacity-100
                                    group-hover:translate-y-0
                                `
                        }
                    `}
                >
                    <Link
                        href="/tools-pickup"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/tools-pickup"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/tools-pickup" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}
                        Pickup
                    </Link>
                </div>
            </div>
        </div>
    )
}
