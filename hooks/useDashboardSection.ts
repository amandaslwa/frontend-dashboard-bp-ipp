"use client"

import { useEffect, useState } from "react"

const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

/* -------------------------------------------------------------------------
 * Filter -> query string
 * ---------------------------------------------------------------------- */

export type DashboardFilter = {
    modePeriode: string
    startDate: string
    endDate: string
    selectedProvinsi: string
    selectedUp3: string
    selectedGardu: string
    selectedTrafo: string
    selectedPenyulang: string
}

// Every period mode becomes the same two params: tanggal_mulai / tanggal_selesai
const toRange = (f: DashboardFilter): Record<string, string> => {
    if (f.modePeriode === "harian" && f.startDate) {
        return { tanggal_mulai: f.startDate, tanggal_selesai: f.startDate }
    }

    if (f.modePeriode === "bulanan" && f.startDate) {
        const [year, month] = f.startDate.slice(0, 7).split("-").map(Number)
        const lastDay = new Date(year, month, 0).getDate()
        const mm = String(month).padStart(2, "0")

        return {
            tanggal_mulai: `${year}-${mm}-01`,
            tanggal_selesai: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
        }
    }

    if (f.modePeriode === "rentang" && f.startDate && f.endDate) {
        return { tanggal_mulai: f.startDate, tanggal_selesai: f.endDate }
    }

    return {} // "semua": no date range
}

export function buildDashboardQuery(f: DashboardFilter): string {
    const params = new URLSearchParams()

    if (f.selectedProvinsi !== "semua") params.set("provinsi_id", f.selectedProvinsi)
    if (f.selectedUp3 !== "semua") params.set("up3_id", f.selectedUp3)
    if (f.selectedGardu) params.set("gardu_induk_id", f.selectedGardu)
    if (f.selectedTrafo) params.set("trafo_id", f.selectedTrafo)
    if (f.selectedPenyulang) params.set("penyulang_id", f.selectedPenyulang)

    Object.entries(toRange(f)).forEach(([key, value]) => params.set(key, value))

    return params.toString()
}

/* -------------------------------------------------------------------------
 * One hook per dashboard endpoint
 * ---------------------------------------------------------------------- */

type Result<T> = { key: string; data: T | null }

export function useDashboardSection<T>(
    path: "up3" | "trafo" | "penyulang" | "ulp",
    query: string
) {
    const key = `${path}?${query}`
    const [result, setResult] = useState<Result<T> | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        let token: string | null = null
        try {
            token = localStorage.getItem("token")
        } catch {}

        fetch(`${API_URL}/api/dashboard/${path}?${query}`, {
            signal: controller.signal,
            headers: {
                Accept: "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        })
            .then((response) => {
                if (response.status === 401) {
                    try {
                        localStorage.removeItem("token")
                    } catch {}
                    window.location.replace("/auth/login")
                    throw new Error("Unauthenticated")
                }

                if (!response.ok) throw new Error(`HTTP ${response.status}`)

                return response.json() as Promise<T>
            })
            .then((data) => setResult({ key, data }))
            .catch((error: Error) => {
                if (error.name === "AbortError") return

                console.error(`Dashboard ${path}:`, error)
                setResult({ key, data: null })
            })

        // A newer filter cancels the older request
        return () => controller.abort()
    }, [key, path, query])

    return {
        // Keeps showing the previous data while the new filter loads
        data: result?.data ?? null,
        // True until the response for the CURRENT filter has arrived
        loading: result?.key !== key,
    }
}
