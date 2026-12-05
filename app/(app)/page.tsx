"use client"

import { useState, useEffect, startTransition } from "react";
import {
    Bar,
    BarChart,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

type Provinsi = {
    id: number
    nama: string
}

type UnitPelayanan = {
    id: number
    nama: string
    provinsi_id: number
    provinsi: Provinsi
}

type Ulp = {
    id: number
    nama: string
    unit_pelayanan: UnitPelayanan
}

type GarduInduk = {
    id: number
    nama: string
    kode: string | null
    ulp: Ulp[]
    trafo: Trafo[]
}

type Trafo = {
    id: number
    nama: string
    mva: string | null
    kapasitas: string | null
    tegangan: string | null
    gardu_induk_id: number
    penyulang: Penyulang[]
}

type Penyulang = {
    id: number
    nama: string
    setting_rele: string | null
    trafo_id: number
}

type DashboardResponse = {
    statistik: {
        siang: {
            puncak: number | string
            terendah: number | string
            rataRata: number | string
        }
        malam: {
            puncak: number | string
            terendah: number | string
            rataRata: number | string
        }
    }

    trendSiang: Record<string, string | number | null>[]
    trendMalam: Record<string, string | number | null>[]
    trendHarian: Record<string, string | number | null>[]

    tabelUp3Siang: {
        up3_id: number
        nama: string
        avg_siang: number | string
        avg_malam: number | string
        arus_siang: number | string
        mw_siang: number | string
        arus_malam: number | string
        mw_malam: number | string
    }[]

    tabelUp3Malam: {
        up3_id: number
        nama: string
        avg_siang: number | string
        avg_malam: number | string
        arus_siang: number | string
        mw_siang: number | string
        arus_malam: number | string
        mw_malam: number | string
    }[]

    rekapUp3: {
        up3_id: number
        nama: string
        arus_siang: number | string
        mw_siang: number | string
        arus_malam: number | string
        mw_malam: number | string
    }[]

    rekapPenyulang: {
        penyulang_id: number
        nama: string
        trafo_id: number
        trafo_nama: string
        gardu_induk_id: number
        gardu_induk_nama: string
        ulp_id: number
        ulp_nama: string
        up3_id: number
        up3_nama: string
        bebanSiang: number | string
        bebanMalam: number | string
    }[]

    rekapTrafo: {
        trafo_id: number
        nama: string
        kapasitas: number | string
        bebanTertinggi: number | string
        persentase: number | string
    }[]

    persentaseKapasitasTrafo: {
        kategori: string
        jumlah: number
    }[]

    rekapUlp: {
        ulp_id: number
        ulp_nama: string
        arusSiang: number | string
        bebanSiang: number | string
        arusMalam: number | string
        bebanMalam: number | string
    }[]
}

export default function Home() {
    const [dashboardData, setDashboardData] =
        useState<DashboardResponse | null>(null)
    const [garduList, setGarduList] = useState<GarduInduk[]>([])

    const [selectedProvinsi, setSelectedProvinsi] = useState("semua")
    const [selectedUp3, setSelectedUp3] = useState("semua")
    const [selectedGardu, setSelectedGardu] = useState("")
    const [selectedTrafo, setSelectedTrafo] = useState("")
    const [selectedPenyulang, setSelectedPenyulang] = useState("")

    const getDefaultDateRange = () => {
        const today = new Date()

        const endDate = `${today.getFullYear()}-${String(
            today.getMonth() + 1
        ).padStart(2, "0")}-${String(
            today.getDate()
        ).padStart(2, "0")}`

        const start = new Date(today)
        start.setMonth(start.getMonth() - 1)

        const startDate = `${start.getFullYear()}-${String(
            start.getMonth() + 1
        ).padStart(2, "0")}-${String(
            start.getDate()
        ).padStart(2, "0")}`

        return {
            startDate,
            endDate,
        }
    }

    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")
    const [modePeriode, setModePeriode] = useState("1bulanterakhir")

    const [appliedFilter, setAppliedFilter] = useState({
        modePeriode: "1bulanterakhir",
        startDate: "",
        endDate: "",
        selectedProvinsi: "semua",
        selectedUp3: "semua",
        selectedGardu: "",
        selectedTrafo: "",
        selectedPenyulang: "",
    })

  const [loading, setLoading] = useState(true)

useEffect(() => {
    const fetchData = async () => {
        try {
            setLoading(true)

            const params = new URLSearchParams()

            // =========================
            // FILTER MASTER
            // =========================

            if (
                appliedFilter.modePeriode === "1bulanterakhir" &&
                (!appliedFilter.startDate || !appliedFilter.endDate)
            ) {
                return
            }

            if (appliedFilter.selectedProvinsi !== "semua") {
                params.set(
                    "provinsi_id",
                    appliedFilter.selectedProvinsi
                )
            }

            if (appliedFilter.selectedUp3 !== "semua") {
                params.set(
                    "up3_id",
                    appliedFilter.selectedUp3
                )
            }

            if (appliedFilter.selectedGardu) {
                params.set(
                    "gardu_induk_id",
                    appliedFilter.selectedGardu
                )
            }

            if (appliedFilter.selectedTrafo) {
                params.set(
                    "trafo_id",
                    appliedFilter.selectedTrafo
                )
            }

            if (appliedFilter.selectedPenyulang) {
                params.set(
                    "penyulang_id",
                    appliedFilter.selectedPenyulang
                )
            }

            // =========================
            // FILTER TANGGAL
            // =========================

            if (
                appliedFilter.modePeriode === "harian" &&
                appliedFilter.startDate
            ) {
                params.set(
                    "tanggal_mulai",
                    appliedFilter.startDate
                )

                params.set(
                    "tanggal_selesai",
                    appliedFilter.startDate
                )
            }

            if (
                appliedFilter.modePeriode === "bulanan" &&
                appliedFilter.startDate
            ) {
                const tahunBulan =
                    appliedFilter.startDate.slice(0, 7)

                const [tahun, bulan] =
                    tahunBulan.split("-").map(Number)

                const tanggalAwal =
                    `${tahun}-${String(bulan).padStart(2, "0")}-01`

                const jumlahHari =
                    new Date(tahun, bulan, 0).getDate()

                const tanggalAkhir =
                    `${tahun}-${String(bulan).padStart(2, "0")}-${String(jumlahHari).padStart(2, "0")}`

                params.set(
                    "tanggal_mulai",
                    tanggalAwal
                )

                params.set(
                    "tanggal_selesai",
                    tanggalAkhir
                )
            }

            if (
                appliedFilter.modePeriode === "rentang"
            ) {
                if (appliedFilter.startDate) {
                    params.set(
                        "tanggal_mulai",
                        appliedFilter.startDate
                    )
                }

                if (appliedFilter.endDate) {
                    params.set(
                        "tanggal_selesai",
                        appliedFilter.endDate
                    )
                }
            }

            if (
                appliedFilter.modePeriode === "1bulanterakhir" &&
                appliedFilter.startDate &&
                appliedFilter.endDate
            ) {
                params.set(
                    "tanggal_mulai",
                    appliedFilter.startDate
                )

                params.set(
                    "tanggal_selesai",
                    appliedFilter.endDate
                )
            }

            // =========================
            // API RINGKASAN
            // =========================

            const dashboardUrl =
                `http://localhost:8000/api/dashboard/ringkasan?${params.toString()}`

            console.log(
                "Dashboard API:",
                dashboardUrl
            )

            const response = await fetch(
                dashboardUrl
            )

            if (!response.ok) {
                throw new Error(
                    `Gagal mengambil data dashboard: HTTP ${response.status}`
                )
            }

            const dashboard =
                await response.json()

            setDashboardData(dashboard)

        } catch (error) {
            console.error(
                "Gagal mengambil data:",
                error
            )

        } finally {
            setLoading(false)
        }
    }

    fetchData()

    if (appliedFilter.selectedGardu) {
        params.set("gardu_induk_id", appliedFilter.selectedGardu)
    }

    if (appliedFilter.selectedTrafo) {
        params.set("trafo_id", appliedFilter.selectedTrafo)
    }

    if (appliedFilter.selectedPenyulang) {
        params.set("penyulang_id", appliedFilter.selectedPenyulang)
    }

    dashboardUrl =
        `http://localhost:8000/api/dashboard/ringkasan?${params.toString()}`
    } else {
        dashboardUrl =
            `http://localhost:8000/api/dashboard?${params.toString()}`
    }

    const response = await fetch(dashboardUrl, {
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    })

    if (!response.ok) {
        throw new Error(
            `Gagal mengambil data dashboard: HTTP ${response.status}`
        )
    }

    const dashboard = await response.json()

    setDashboardData(dashboard)
    } catch (error) {
        console.error(
            "Gagal mengambil data:",
            error
        )

        setDashboardData(null)

    } finally {
        setLoading(false)
    }
}

fetchData()

}, [
    appliedFilter
])

useEffect(() => {
    const fetchGardu = async () => {
        try {
            const response = await fetch(
                "http://localhost:8000/api/gardu-induk", {
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            )

            if (!response.ok) {
                throw new Error(
                    `Gagal mengambil data gardu induk: HTTP ${response.status}`
                )
            }

            const data = await response.json()

            setGarduList(data)
        } catch (error) {
            console.error(
                "Gagal mengambil data gardu induk:",
                error
            )
        }
    }

    fetchGardu()
}, [])

    const filteredGarduByProvinsi =
        selectedProvinsi === "semua"
            ? garduList
            : garduList.filter((gardu) =>
                gardu.ulp.some(
                    (ulp) =>
                        ulp.unit_pelayanan.provinsi.id.toString() ===
                        selectedProvinsi
                )
            )

    const filteredGarduList =
        selectedUp3 === "semua"
            ? filteredGarduByProvinsi
            : filteredGarduByProvinsi.filter((gardu) =>
                gardu.ulp.some(
                    (ulp) =>
                        ulp.unit_pelayanan.id.toString() ===
                        selectedUp3
                )
            )

    const selectedGarduData = filteredGarduList.find(
        (gardu) => gardu.id.toString() === selectedGardu
    )

        const up3List = Array.from(
        new Map(
            filteredGarduByProvinsi.flatMap((gardu) =>
                gardu.ulp.map((ulp) => [
                    ulp.unit_pelayanan.id,
                    ulp.unit_pelayanan,
                ])
            )
        ).values()
    )

    const provinsiList = Array.from(
        new Map(
            garduList.flatMap((gardu) =>
                gardu.ulp
                    .filter((ulp) => ulp.unit_pelayanan.provinsi)
                    .map((ulp) => [
                        ulp.unit_pelayanan.provinsi.id,
                        ulp.unit_pelayanan.provinsi,
                    ])
            )
        ).values()
    )

    const trafoList = selectedGarduData
        ? selectedGarduData.trafo
        : filteredGarduList.flatMap(
            (gardu) => gardu.trafo
        )

    const selectedTrafoData = trafoList.find(
        (trafo) => trafo.id.toString() === selectedTrafo
    )

    const penyulangList = selectedTrafoData
        ? selectedTrafoData.penyulang
        : trafoList.flatMap(
            (trafo) => trafo.penyulang
        )

    const up3Colors: Record<string, string> = {
        "Palembang": "#22c55e",
        "Jambi": "#8b5cf6",
        "Bengkulu": "#ec4899",
        "Ogan Ilir": "#f97316",
        "Lahat": "#3b82f6",
        "Bungo": "#14b8a6",
        "Linggau": "#facc15",
    }

    const trenHarianColors: Record<string, string> = {
        "Siang": "#f97316",
        "Malam": "#3b82f6",
    }

    const handleTerapkan = () => {
    setAppliedFilter({
        modePeriode,
        startDate,
        endDate,
        selectedProvinsi,
        selectedUp3,
        selectedGardu,
        selectedTrafo,
        selectedPenyulang,
    })
}

const resetFilter = () => {
    const { startDate, endDate } = getDefaultDateRange()

    setSelectedProvinsi("semua")
    setSelectedUp3("semua")
    setSelectedGardu("")
    setSelectedTrafo("")
    setSelectedPenyulang("")

    setModePeriode("1bulanterakhir")
    setStartDate(startDate)
    setEndDate(endDate)

    setAppliedFilter({
        modePeriode: "1bulanterakhir",
        startDate,
        endDate,
        selectedProvinsi: "semua",
        selectedUp3: "semua",
        selectedGardu: "",
        selectedTrafo: "",
        selectedPenyulang: "",
    })
}
   
      const kapasitasGiChart = Object.values(
        filteredGarduList
            .flatMap((gardu) => gardu.trafo ?? [])
            .reduce((acc, trafo) => {
                const kapasitas = parseFloat(
                    trafo.mva ?? "0"
                )

                if (kapasitas <= 0) return acc

                if (!acc[kapasitas]) {
                    acc[kapasitas] = {
                        kapasitas,
                        jumlah: 0,
                    }
                }

                acc[kapasitas].jumlah += 1

                return acc
            }, {} as Record<number, {
                kapasitas: number
                jumlah: number
            }>)
    ).sort(
        (a, b) => a.kapasitas - b.kapasitas
    )

    const statistikSiang = dashboardData?.statistik?.siang ?? {
    puncak: 0,
    terendah: 0,
    rataRata: 0,
}

    const statistikMalam = dashboardData?.statistik?.malam ?? {
        puncak: 0,
        terendah: 0,
        rataRata: 0,
    }

    const trendSiang = dashboardData?.trendSiang ?? []
    const trendMalam = dashboardData?.trendMalam ?? []
    const trendHarian = dashboardData?.trendHarian ?? []

    const tabelUp3Siang = dashboardData?.tabelUp3Siang ?? []
    const tabelUp3Malam = dashboardData?.tabelUp3Malam ?? []

    const rekapUp3 = dashboardData?.rekapUp3 ?? []
    const rekapPenyulang = dashboardData?.rekapPenyulang ?? []
    const rekapTrafo = dashboardData?.rekapTrafo ?? []
    const persentaseKapasitasTrafo =
        dashboardData?.persentaseKapasitasTrafo ?? []
    const rekapUlp = dashboardData?.rekapUlp ?? []


const chartUp3List = Array.from(
    new Set(
        [
            ...trendSiang,
            ...trendMalam,
        ].flatMap((item) =>
            Object.keys(item).filter(
                (key) => key !== "tanggal" && key !== "jam"
            )
        )
    )
)

const getTanggalTick = (value: string) => {
    if (!value) return ""

    const date = new Date(value)

    if (isNaN(date.getTime())) return value

    const tanggal = date.getDate()

    // Hanya tampilkan label setiap tanggal kelipatan 5
    if (tanggal % 5 === 0) {
        return formatChartXAxis(value)
    }

    return ""
}

const formatChartXAxis = (value: string) => {
    if (!value) return ""

    if (appliedFilter.modePeriode === "harian") {
        if (value.includes(" ")) {
            const waktu = value.split(" ")[1]

            if (waktu) {
                return waktu.slice(0, 2)
            }
        }

        return value
    }

    const date = new Date(value)

    if (!isNaN(date.getTime())) {
        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
        })
    }

    return value
}

const formatChartTooltipLabel = (value: React.ReactNode) => {
    if (value === null || value === undefined) {
        return ""
    }

    const text = String(value)

    if (!text) return ""

    if (appliedFilter.modePeriode === "harian") {
        return `Jam ${text}`
    }

    const date = new Date(text)

    if (!isNaN(date.getTime())) {
        return `Tanggal ${date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        })}`
    }

    return `Tanggal ${text}`
}

const trendHarianChart = trendHarian

const trendUp3Chart = (
    data: Record<string, string | number | null>[]
) => {
    return data
}

const trendSiangChart = trendUp3Chart(trendSiang)
const trendMalamChart = trendUp3Chart(trendMalam)

const allTrafo = [...rekapTrafo].sort(
    (a, b) => Number(b.persentase) - Number(a.persentase)
)

const allPenyulang = [...rekapPenyulang].sort(
    (a, b) =>
        Math.max(Number(b.bebanSiang), Number(b.bebanMalam)) -
        Math.max(Number(a.bebanSiang), Number(a.bebanMalam))
)

const allUlp = [...rekapUlp].sort(
    (a, b) => Number(b.bebanSiang) - Number(a.bebanSiang)
)


useEffect(() => {
    const { startDate, endDate } = getDefaultDateRange()

    startTransition(() => {
        setStartDate(startDate)
        setEndDate(endDate)

        setAppliedFilter((prev) => ({
            ...prev,
            modePeriode: "1bulanterakhir",
            startDate,
            endDate,
        }))
    })
}, [])

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-50 animate-pulse">
                <div className="flex">
                    <main className="flex-1 p-10">
                        <div className="max-w-7xl mx-auto">

                            <div className="h-10 w-[480px] bg-zinc-200 rounded-lg mb-8" />

                            <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-6 mb-6">
                                <div className="h-6 w-20 bg-zinc-200 rounded mb-5" />

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <div className="h-4 w-20 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                    <div>
                                        <div className="h-4 w-14 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                    <div>
                                        <div className="h-4 w-24 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                    <div>
                                        <div className="h-4 w-12 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                    <div>
                                        <div className="h-4 w-20 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <div className="h-4 w-16 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                    <div>
                                        <div className="h-4 w-16 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                    <div>
                                        <div className="h-4 w-24 bg-zinc-200 rounded mb-2" />
                                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                                    </div>
                                </div>

                                <div className="mt-5 pt-4 border-t border-zinc-200">
                                    <div className="h-10 w-28 bg-zinc-200 rounded-lg" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                                <div className="bg-white border border-zinc-200 rounded-xl p-5 h-[142px]">
                                    <div className="h-5 w-32 bg-zinc-200 rounded mb-6" />
                                    <div className="grid grid-cols-3 gap-6">
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white border border-zinc-200 rounded-xl p-5 h-[142px]">
                                    <div className="h-5 w-32 bg-zinc-200 rounded mb-6" />

                                    <div className="grid grid-cols-3 gap-6">
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                        <div>
                                            <div className="h-4 w-24 bg-zinc-100 rounded mb-2" />
                                            <div className="h-7 w-24 bg-zinc-200 rounded" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-x-6 gap-y-2 mb-5">
                                {Array.from({ length: 7 }).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center gap-2"
                                    >
                                        <div className="w-3 h-3 rounded-sm bg-zinc-200" />
                                        <div className="h-4 w-20 bg-zinc-200 rounded" />
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                                <div className="col-span-2 bg-white border border-zinc-200 rounded-xl p-5 h-[460px]">
                                    <div className="h-5 w-48 bg-zinc-200 rounded mb-6" />
                                    <div className="h-[370px] bg-zinc-100 rounded-lg" />
                                </div>
                                <div className="bg-white border border-zinc-200 rounded-xl p-5 h-[460px]">
                                    <div className="h-5 w-48 bg-zinc-200 rounded mb-6" />

                                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                                        <div className="h-12 bg-zinc-100" />

                                        {Array.from({ length: 7 }).map((_, index) => (
                                            <div
                                                key={index}
                                                className="h-11 border-t border-zinc-200 bg-zinc-50"
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">

                                <div className="col-span-2 bg-white border border-zinc-200 rounded-xl p-5 h-[460px]">
                                    <div className="h-5 w-48 bg-zinc-200 rounded mb-6" />
                                    <div className="h-[370px] bg-zinc-100 rounded-lg" />
                                </div>
                                <div className="bg-white border border-zinc-200 rounded-xl p-5 h-[460px]">
                                    <div className="h-5 w-48 bg-zinc-200 rounded mb-6" />

                                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                                        <div className="h-12 bg-zinc-100" />

                                        {Array.from({ length: 7 }).map((_, index) => (
                                            <div
                                                key={index}
                                                className="h-11 border-t border-zinc-200 bg-zinc-50"
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-zinc-200 rounded-xl p-5 h-[450px]">
                                <div className="h-5 w-48 bg-zinc-200 rounded mb-3" />

                                <div className="h-4 w-64 bg-zinc-100 rounded mb-6" />

                                <div className="h-[350px] bg-zinc-100 rounded-lg" />
                            </div>

                        </div>
                    </main>
                </div>
            </div>
        )
    }

    return (
        <div className="font-sans p-10 bg-zinc-50 min-h-screen w-full">
            <div className="flex flex-col">
                <h1 className="text-4xl font-bold">
                    Dashboard Beban Penyulang
                </h1>
            </div>

        <div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-6 mb-4">
                <h2 className="text-lg font-semibold text-zinc-900 mb-2">
                    Filter
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="w-full">
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            Provinsi
                        </label>

                        <select
                            value={selectedProvinsi}
                            onChange={(e) => {
                                setSelectedProvinsi(e.target.value)
                                setSelectedUp3("semua")
                                setSelectedGardu("")
                                setSelectedTrafo("")
                                setSelectedPenyulang("")
                            }}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="semua">Semua Provinsi</option>

                            {provinsiList.map((provinsi) => (
                                <option
                                    key={provinsi.id}
                                    value={provinsi.id}
                                >
                                    {provinsi.nama}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="w-full">
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            UP3
                        </label>

                        <select
                            value={selectedUp3}
                            onChange={(e) => {
                                setSelectedUp3(e.target.value)
                                setSelectedGardu("")
                                setSelectedTrafo("")
                                setSelectedPenyulang("")
                            }}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="semua">Semua UP3</option>

                            {up3List.map((up3) => (
                                <option key={up3.id} value={up3.id}>
                                    {up3.nama}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            Gardu Induk
                        </label>

                        <select
                            value={selectedGardu}
                            onChange={(e) => {
                                setSelectedGardu(e.target.value)
                                setSelectedTrafo("")
                                setSelectedPenyulang("")
                            }}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="">Semua Gardu Induk</option>

                            {filteredGarduList.map((gardu) => (
                                <option
                                    key={gardu.id}
                                    value={gardu.id.toString()}
                                >
                                    {gardu.nama}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            Trafo
                        </label>

                        <select
                            value={selectedTrafo}
                            onChange={(e) => {
                                setSelectedTrafo(e.target.value)
                                setSelectedPenyulang("")
                            }}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="">Semua Trafo</option>

                            {trafoList.map((trafo) => (
                                <option
                                    key={trafo.id}
                                    value={trafo.id.toString()}
                                >
                                    {trafo.nama}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            Penyulang
                        </label>

                        <select
                            value={selectedPenyulang}
                            onChange={(e) =>
                                setSelectedPenyulang(e.target.value)
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="">Semua Penyulang</option>

                            {penyulangList.map((penyulang) => (
                                <option
                                    key={penyulang.id}
                                    value={penyulang.id.toString()}
                                >
                                    {penyulang.nama}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <div>
                        <label className="block text-sm font-medium text-zinc-700 mb-1">
                            Periode
                        </label>

                        <select
                            value={modePeriode}
                            onChange={(e) => {
                                setModePeriode(e.target.value)
                                setStartDate("")
                                setEndDate("")
                            }}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        >
                            <option value="1bulanterakhir">1 Bulan Terakhir</option>
                            <option value="harian">Harian</option>
                            <option value="bulanan">Bulanan</option>
                            <option value="rentang">Rentang tanggal</option>
                        </select>
                    </div>

                    {modePeriode === "harian" && (
                        <div>
                            <label className="block text-sm font-medium text-zinc-700 mb-1">
                                Tanggal
                            </label>

                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value)
                                    setEndDate(e.target.value)
                                }}
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                            />
                        </div>
                    )}

                    {modePeriode === "bulanan" && (
                        <div>
                            <label className="block text-sm font-medium text-zinc-700 mb-1">
                                Bulan
                            </label>

                            <input
                                type="month"
                                value={startDate.slice(0, 7)}
                                onChange={(e) => {
                                    setStartDate(`${e.target.value}-01`)
                                    setEndDate("")
                                }}
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                            />
                        </div>
                    )}

                    {modePeriode === "rentang" && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 mb-1">
                                    Tanggal Mulai
                                </label>

                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) =>
                                        setStartDate(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-700 mb-1">
                                    Tanggal Akhir
                                </label>

                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) =>
                                        setEndDate(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                                />
                            </div>
                        </>
                    )}

                </div>

                <div className="mt-5 pt-4 border-t border-zinc-200 flex gap-2">
                    <button
                        type="button"
                        onClick={handleTerapkan}
                        disabled={loading}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? "Memuat..." : "Terapkan"}
                    </button>
                    <button
                        type="button"
                        onClick={resetFilter}
                        className="px-4 py-2 rounded-lg bg-zinc-800 text-white text-sm font-medium hover:bg-zinc-700 transition"
                    >
                        Reset Filter
                    </button>
                </div>
            </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-2">
                            Beban Siang
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Puncak
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikSiang.puncak).toFixed(2)} MW
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Terendah
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikSiang.terendah).toFixed(2)} MW
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Rata-rata
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikSiang.rataRata).toFixed(2)} MW
                                </p>
                            </div>

                        </div>
                    </div>

                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-2">
                            Beban Malam
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Puncak
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikMalam.puncak).toFixed(2)} MW
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Terendah
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikMalam.terendah).toFixed(2)} MW
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-zinc-500">
                                    Beban Rata-rata
                                </p>
                                <p className="text-2xl font-bold mt-1">
                                    {Number(statistikMalam.rataRata).toFixed(2)} MW
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap md:col-span-2 gap-x-6 gap-y-2">
                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: trenHarianColors["Siang"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Siang</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: trenHarianColors["Malam"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Malam</span>
                        </div>
                    </div>

                </div>

                    <div className="bg-white border border-zinc-200 md:col-span-3 rounded-xl p-5 mb-4">
                        <h2 className="text-lg font-semibold text-zinc-800 mb-1">
                            Tren Beban Harian
                        </h2>

                        <p className="text-sm text-zinc-500 mb-5">
                            Beban puncak harian siang dan malam
                        </p>

                        <div className="h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart
                                    data={trendHarianChart}
                                    margin={{
                                        top: 10,
                                        right: 20,
                                        left: 10,
                                        bottom: 10,
                                    }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" />

                                    <XAxis
                                        dataKey="tanggal"
                                        type="category"
                                        interval={0}
                                        tickFormatter={getTanggalTick}
                                    />

                                                                        <YAxis unit=" MW" />

                                    <Tooltip
                                        formatter={(value, name) => [
                                            `${Number(value).toFixed(2)} MW`,
                                            name,
                                        ]}
                                        labelFormatter={formatChartTooltipLabel}
                                    />

                                    <Line
                                        type="linear"
                                        dataKey="siang"
                                        name="Siang"
                                        stroke="#f97316"
                                        strokeWidth={2}
                                        dot={false}
                                        connectNulls={false}
                                    />

                                    <Line
                                        type="linear"
                                        dataKey="malam"
                                        name="Malam"
                                        stroke="#3b82f6"
                                        strokeWidth={2}
                                        dot={false}
                                        connectNulls={false}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="flex flex-wrap md:col-span-2 gap-x-6 gap-y-2 mb-4">
                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Palembang"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Palembang</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Jambi"],
                                }}
                            />

                            <span className="text-sm text-zinc-700">Jambi</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Bengkulu"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Bengkulu</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Ogan Ilir"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Ogan Ilir</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Lahat"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Lahat</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Bungo"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Bungo (Muara Bungo)</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="w-3 h-3 rounded-sm"
                                style={{
                                    backgroundColor: up3Colors["Linggau"],
                                }}
                            />
                            <span className="text-sm text-zinc-700">Linggau (Lubuk Linggau)</span>
                        </div>
                    </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-white border border-zinc-200 md:col-span-2 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-4">
                            Tren Beban Puncak Siang
                        </h2>

                        <div className="w-full h-[400px]">
                            {trendSiang.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-zinc-500">
                                    Tidak ada data
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart
                                        data={trendSiangChart}
                                        margin={{
                                            top: 10,
                                            right: 20,
                                            left: 10,
                                            bottom: 10,
                                        }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" />

                                        <XAxis
                                            dataKey="tanggal"
                                            type="category"
                                            interval={0}
                                            tickFormatter={getTanggalTick}
                                        />

                                        <YAxis unit=" MW" />

                                        <Tooltip
                                            formatter={(value, name) => [
                                                `${Number(value).toFixed(2)} MW`,
                                                name,
                                            ]}
                                            labelFormatter={formatChartTooltipLabel}
                                        />

                                        {chartUp3List.map((up3) => (
                                            <Line
                                                key={up3}
                                                type="linear"
                                                dataKey={up3}
                                                name={up3}
                                                stroke={up3Colors[up3] ?? "#000000"}
                                                strokeWidth={2}
                                                dot={false}
                                                connectNulls={false}
                                            />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className="bg-white border border-zinc-200 md:col-span-1 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-4">
                            Beban Rata-rata Siang
                        </h2>

                        <div className="overflow-hidden rounded-lg border border-zinc-200">
                        {tabelUp3Siang.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-zinc-500">
                                Tidak ada data
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-zinc-100">
                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            UP3
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Beban
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {tabelUp3Siang.map((item) => (
                                        <tr
                                            key={item.nama}
                                            className="border-t border-zinc-200"
                                        >
                                            <td className="px-4 py-3 text-sm text-zinc-700">
                                                {item.nama}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right font-medium">
                                                {Number(item.avg_siang).toFixed(2)} MW
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                        </div>
                    </div>

                    <div className="bg-white border border-zinc-200 md:col-span-2 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-4">
                            Tren Beban Puncak Malam
                        </h2>

                        <div className="w-full h-[400px]">
                            {trendMalam.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-zinc-500">
                                    Tidak ada data
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart
                                        data={trendMalamChart}
                                        margin={{
                                            top: 10,
                                            right: 20,
                                            left: 10,
                                            bottom: 10,
                                        }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" />

                                        <XAxis
                                        dataKey="tanggal"
                                        type="category"
                                        interval={0}
                                        tickFormatter={getTanggalTick}
                                    />

                                        <YAxis unit=" MW" />

                                        <Tooltip
                                            formatter={(value, name) => [
                                                `${Number(value).toFixed(2)} MW`,
                                                name,
                                            ]}
                                            labelFormatter={formatChartTooltipLabel}
                                        />

                                        {chartUp3List.map((up3) => (
                                            <Line
                                                key={up3}
                                                type="linear"
                                                dataKey={up3}
                                                name={up3}
                                                stroke={up3Colors[up3] ?? "#000000"}
                                                strokeWidth={2}
                                                dot={false}
                                                connectNulls={false}
                                            />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className="bg-white border border-zinc-200 md:col-span-1 rounded-xl p-5">
                        <h2 className="text-lg font-semibold mb-4">
                            Beban Rata-rata Malam
                        </h2>

                        <div className="overflow-hidden rounded-lg border border-zinc-200">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-zinc-100">
                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            UP3
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Beban
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {tabelUp3Malam.map((item) => (
                                        <tr
                                            key={item.nama}
                                            className="border-t border-zinc-200"
                                        >
                                            <td className="px-4 py-3 text-sm text-zinc-700">
                                                {item.nama}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right font-medium">
                                                {Number(item.avg_malam).toFixed(2)} MW
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-white border border-zinc-200 rounded-xl p-5">
                        <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                            Gardu Induk
                        </h3>

                        <div className="overflow-x-auto max-h-[600px] overflow-y-auto rounded-lg border border-zinc-200">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-zinc-100">
                                        <th className="text-center px-4 py-3 text-sm font-semibold text-zinc-700">
                                            No
                                        </th>

                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Trafo / TD
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Kapasitas (MVA)
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Beban Tertinggi (MW)
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            % Trafo
                                        </th>
                                    </tr>
                                </thead>

                    <tbody>
                        {allTrafo.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-4 py-8 text-center text-sm text-zinc-500"
                                >
                                    Tidak ada data Gardu Induk
                                </td>
                            </tr>
                        ) : (
                            allTrafo.map((item, index) => (
                                <tr
                                    key={`${item.trafo_id}-${index}`}
                                    className="border-t border-zinc-200"
                                >
                                    <td className="px-4 py-3 text-sm text-center text-zinc-700">
                                        {index + 1}
                                    </td>

                                    <td className="px-4 py-3 text-sm text-center text-zinc-700">
                                        {item.nama}
                                    </td>

                                    <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                        {Number(item.kapasitas).toFixed(2)}
                                    </td>

                                    <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                        {Number(item.bebanTertinggi).toFixed(2)}
                                    </td>

                                    <td className="px-4 py-3 text-sm text-right font-semibold">
                                        {Number(item.persentase).toFixed(2)}%
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div className="bg-white border border-zinc-200 rounded-xl p-5">
                            <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                                Jumlah Kapasitas TD GI (MVA)
                            </h3>

                            <div className="h-[400px]">
                                {kapasitasGiChart.length === 0 ? (
                                    <div className="h-full flex items-center justify-center text-sm text-zinc-500">
                                        Tidak ada data
                                    </div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={kapasitasGiChart}
                                            margin={{
                                                top: 10,
                                                right: 10,
                                                left: 0,
                                                bottom: 10,
                                            }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />

                                            <XAxis
                                                dataKey="kapasitas"
                                                tick={{ fontSize: 11 }}
                                                tickFormatter={(value) => `${value} MVA`}
                                            />

                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 11 }}
                                            />

                                            <Tooltip
                                                formatter={(value) => [
                                                    `${value} TD`,
                                                    "Jumlah",
                                                ]}
                                            />

                                            <Bar
                                                dataKey="jumlah"
                                                name="Jumlah TD"
                                                fill="#f59e0b"
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                            <div className="md:col-span-1 bg-white border border-zinc-200 rounded-xl p-5">
                                <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                                    Persentase Kapasitas Trafo
                                </h3>

                                <div className="h-[300px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={persentaseKapasitasTrafo}
                                            margin={{
                                                top: 10,
                                                right: 10,
                                                left: 0,
                                                bottom: 10,
                                            }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />

                                            <XAxis
                                                dataKey="kategori"
                                                tick={{ fontSize: 11 }}
                                            />

                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fontSize: 11 }}
                                            />

                                            <Tooltip
                                                formatter={(value) => [
                                                    `${value} Trafo`,
                                                    "Jumlah",
                                                ]}
                                            />

                                            <Bar
                                                dataKey="jumlah"
                                                name="Jumlah Trafo"
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>


                    <div className="md:col-span-2 bg-white border border-zinc-200 rounded-xl p-5">
                        <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                            Penyulang
                        </h3>

                        <div className="overflow-x-auto max-h-[600px] overflow-y-auto rounded-lg border border-zinc-200">
                            <table className="w-full min-w-[850px]">
                                <thead>
                                    <tr className="bg-zinc-100">
                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Penyulang
                                        </th>

                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Gardu Induk
                                        </th>

                                        <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                            Trafo
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            BP Siang (A)
                                        </th>

                                        <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                            BP Malam (A)
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {allPenyulang.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-4 py-8 text-center text-sm text-zinc-500"
                                            >
                                                Tidak ada data penyulang
                                            </td>
                                        </tr>
                                    ) : (
                                        allPenyulang.map((item, index) => (
                                            <tr
                                                key={`${item.penyulang_id}-${index}`}
                                                className="border-t border-zinc-200"
                                            >
                                                <td className="px-4 py-3 text-sm text-zinc-700">
                                                    {item.nama}
                                                </td>

                                                <td className="px-4 py-3 text-sm text-zinc-700">
                                                    {item.gardu_induk_nama}
                                                </td>

                                                <td className="px-4 py-3 text-sm text-zinc-700">
                                                    {item.trafo_nama}
                                                </td>

                                                <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                    {Number(item.bebanSiang).toFixed(2)}
                                                </td>

                                                <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                    {Number(item.bebanMalam).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-4">
                    <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                        UP3
                    </h3>

                    <div className="overflow-x-auto rounded-lg border border-zinc-200">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-zinc-100">
                                    <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                        UP3
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        Beban Siang (A)
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        MW Siang
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        Beban Malam (A)
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        MW Malam
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {rekapUp3.map((item, index) => (
                                    <tr
                                        key={`${item.up3_id}-${index}`}
                                        className="border-t border-zinc-200"
                                    >
                                        <td className="px-4 py-3 text-sm text-zinc-700">
                                            {item.nama}
                                        </td>

                                        <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                            {Number(item.arus_siang).toFixed(2)}
                                        </td>

                                        <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                            {Number(item.mw_siang).toFixed(2)}
                                        </td>

                                        <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                            {Number(item.arus_malam).toFixed(2)}
                                        </td>

                                        <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                            {Number(item.mw_malam).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-4">
                    <h3 className="text-lg font-semibold text-zinc-900 mb-4">
                        ULP
                    </h3>

                    <div className="overflow-x-auto max-h-[600px] overflow-y-auto rounded-lg border border-zinc-200">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-zinc-100">
                                    <th className="text-left px-4 py-3 text-sm font-semibold text-zinc-700">
                                        ULP
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        Beban Siang (A)
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        MW Siang
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        Beban Malam (A)
                                    </th>

                                    <th className="text-right px-4 py-3 text-sm font-semibold text-zinc-700">
                                        MW Malam
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {allUlp.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-4 py-8 text-center text-sm text-zinc-500"
                                        >
                                            Tidak ada data ULP
                                        </td>
                                    </tr>
                                ) : (
                                    allUlp.map((item) => (
                                        <tr
                                            key={item.ulp_id}
                                            className="border-t border-zinc-200"
                                        >
                                            <td className="px-4 py-3 text-sm text-zinc-700">
                                                {item.ulp_nama}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                {Number(item.arusSiang).toFixed(2)}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                {Number(item.bebanSiang).toFixed(2)}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                {Number(item.arusMalam).toFixed(2)}
                                            </td>

                                            <td className="px-4 py-3 text-sm text-right text-zinc-700">
                                                {Number(item.bebanMalam).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}
