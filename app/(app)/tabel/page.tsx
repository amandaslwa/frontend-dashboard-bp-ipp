"use client"

import {
    useState,
    useEffect,
    Fragment,
    useRef,
    startTransition,
} from "react"

type Pengukuran = {
    id: number
    penyulang_id: number
    tanggal: string
    jam: string
    arus: string
    tegangan: string
    beban_mw: string
    penyulang: {
        id: number
        nama: string
        trafo: {
            id: number
            nama: string
            gardu_induk: {
                id: number
                nama: string
            }
        }
    }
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

type UnitPelayanan = {
    id: number
    nama: string
}

type Ulp = {
    id: number
    nama: string
    unit_pelayanan: UnitPelayanan
}

export default function Tabel() {
    const [data, setData] = useState<Pengukuran[]>([])
    const [garduList, setGarduList] = useState<GarduInduk[]>([])
    const tableScrollRef = useRef<HTMLDivElement>(null)

    const [loading, setLoading] = useState(false)
    const [selectedUp3, setSelectedUp3] = useState("")
    const [selectedGardu, setSelectedGardu] = useState("")
    const [selectedTrafo, setSelectedTrafo] = useState("")
    const [selectedPenyulang, setSelectedPenyulang] = useState("")
    const [exporting, setExporting] = useState(false)
    const [showExportModal, setShowExportModal] = useState(false)


const getToday = () => {
    const today = new Date()

    return `${today.getFullYear()}-${String(
        today.getMonth() + 1
    ).padStart(2, "0")}-${String(
        today.getDate()
    ).padStart(2, "0")}`
}

const [selectedDate, setSelectedDate] = useState("")

const [appliedFilter, setAppliedFilter] = useState({
    selectedUp3: "",
    selectedGardu: "",
    selectedTrafo: "",
    selectedPenyulang: "",
    selectedDate: "",
})

useEffect(() => {
    const today = getToday()

    startTransition(() => {
        setSelectedDate(today)

        setAppliedFilter((prev) => ({
            ...prev,
            selectedDate: today,
        }))
    })
}, [])

    const [editingCell, setEditingCell] = useState<{
        id: number | null
        jam: string
        field: "arus" | "tegangan"
    } | null>(null)

    const [addingCell, setAddingCell] = useState<string | null>(null)


useEffect(() => {
    if (!appliedFilter.selectedDate) return

    const fetchData = async () => {
        setLoading(true)

        try {
            const response = await fetch(
              `http://localhost:8000/api/pengukuran?tanggal=${appliedFilter.selectedDate}`,
              {
                  headers: {
                      Accept: "application/json",
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
              }
            )

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`)
            }

            const result = await response.json()

            setData(result)
        } catch (error) {
            console.error("Gagal mengambil data:", error)
            setData([])
        } finally {
            setLoading(false)
        }
    }

    fetchData()
}, [appliedFilter])

    const up3List = Array.from(
        new Map(
            garduList.flatMap((gardu) =>
                gardu.ulp.map((ulp) => [
                    ulp.unit_pelayanan.id,
                    ulp.unit_pelayanan,
                ])
            )
        ).values()
    )

const filteredGarduList = appliedFilter.selectedUp3
    ? garduList.filter((gardu) =>
        gardu.ulp.some(
            (ulp) =>
                ulp.unit_pelayanan.nama ===
                appliedFilter.selectedUp3
        )
    )
    : []

const selectedGarduData = filteredGarduList.find(
    (gardu) =>
        gardu.id.toString() ===
        appliedFilter.selectedGardu
)

    const trafoList = selectedGarduData
        ? selectedGarduData.trafo
        : filteredGarduList.flatMap(
            (gardu) => gardu.trafo
        )

    const displayTrafoList = selectedTrafo
        ? trafoList.filter(
            (trafo) =>
                trafo.id.toString() === selectedTrafo
        )
        : trafoList

    const penyulangList = displayTrafoList.flatMap(
        (trafo) =>
            trafo.penyulang.map((penyulang) => ({
                ...penyulang,
                trafoNama: trafo.nama,
            }))
    )

    const filteredDisplayPenyulangList = selectedPenyulang
        ? penyulangList.filter(
            (penyulang) =>
                penyulang.id.toString() === selectedPenyulang
        )
        : penyulangList

    const filteredData = data.filter((item) => {
    const allowedGarduIds = new Set(
        filteredGarduList.map((gardu) => gardu.id)
    )

const cocokUp3 =
    appliedFilter.selectedUp3 === "" ||
    allowedGarduIds.has(
        item.penyulang.trafo.gardu_induk.id
    )

const cocokGardu =
    appliedFilter.selectedGardu === "" ||
    item.penyulang.trafo.gardu_induk.id.toString() ===
        appliedFilter.selectedGardu

const cocokTrafo =
    appliedFilter.selectedTrafo === "" ||
    item.penyulang.trafo.id.toString() ===
        appliedFilter.selectedTrafo

const cocokPenyulang =
    appliedFilter.selectedPenyulang === "" ||
    item.penyulang.id.toString() ===
        appliedFilter.selectedPenyulang

    const tanggal = item.tanggal.slice(0, 10)

const cocokTanggal =
    appliedFilter.selectedDate === "" ||
    tanggal === appliedFilter.selectedDate

    return (
        cocokUp3 &&
        cocokGardu &&
        cocokTrafo &&
        cocokPenyulang &&
        cocokTanggal
    )
    }).sort((a, b) => {
        const waktuA = `${a.tanggal.slice(0, 10)} ${a.jam}`
        const waktuB = `${b.tanggal.slice(0, 10)} ${b.jam}`

        return waktuB.localeCompare(waktuA)
    })

    useEffect(() => {
    fetch("http://localhost:8000/api/gardu-induk", {
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    })
        .then((response) => response.json())
        .then((result) => {
            setGarduList(result)
        })
        .catch((error) => {
            console.error("Gagal mengambil data gardu:", error)
        })
}, [])

    const jamList = Array.from({ length: 24 }, (_, i) =>
        `${i.toString().padStart(2, "0")}:00`
    )

    const getDataByJamAndPenyulang = (
        penyulangId: number,
        jam: string
    ) => {
        return filteredData.find(
            (item) =>
                item.penyulang_id === penyulangId &&
                item.jam.slice(0, 5) === jam
        )
    }

    const updatePengukuran = async (
        id: number,
        arus: string,
        tegangan: string
    ) => {
        try {
            const response = await fetch(
                `http://localhost:8000/api/pengukuran/${id}`,
                {
                    method: "PUT",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                    body: JSON.stringify({
                        arus: Number(arus),
                        tegangan: Number(tegangan),
                    }),
                }
            )

            const result = await response.json()

            if (!response.ok) {
                throw new Error(
                    result.message || "Gagal memperbarui data"
                )
            }

            setData((prevData) =>
                prevData.map((item) =>
                    item.id === id ? result.data : item
                )
            )

            setEditingCell(null)
        } catch (error) {
            console.error("ERROR UPDATE:", error)
            alert("Gagal menyimpan perubahan")
        }
    }

    const createPengukuran = async (
        penyulangId: number,
        jam: string,
        arus: string,
        tegangan: string
    ) => {
        if (!selectedDate) {
            alert("Pilih tanggal terlebih dahulu")
            return
        }

        if (arus === "" || tegangan === "") {
            alert("Arus dan tegangan harus diisi")
            return
        }

        try {
            const response = await fetch(
                "http://localhost:8000/api/pengukuran",
                {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                    body: JSON.stringify({
                        penyulang_id: penyulangId,
                        tanggal: selectedDate,
                        jam,
                        arus: Number(arus),
                        tegangan: Number(tegangan),
                    }),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                console.error(errorData)
                throw new Error("Gagal menambahkan data")
            }

            const result = await response.json()

            setData((prevData) => [
                ...prevData,
                result.data,
            ])

            setAddingCell(null)

        } catch (error) {
            console.error(error)
            alert("Gagal menyimpan data")
        }
    }

    const saveAddingCell = async () => {
        if (!addingCell) return

        const [penyulangId, jam] = addingCell.split("-")

        const arusInput = document.getElementById(
            `arus-${penyulangId}-${jam}`
        ) as HTMLInputElement | null

        const teganganInput = document.getElementById(
            `tegangan-${penyulangId}-${jam}`
        ) as HTMLInputElement | null

        if (!arusInput || !teganganInput) return

        const arus = arusInput.value
        const tegangan = teganganInput.value

        if (arus === "" && tegangan === "") {
            setAddingCell(null)
            return
        }

        if (arus === "" || tegangan === "") {
            alert("Arus dan tegangan harus diisi")
            return
        }

        await createPengukuran(
            Number(penyulangId),
            jam,
            arus,
            tegangan
        )
    }

useEffect(() => {
    if (!addingCell) return

    const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node

        const [penyulangId, jam] = addingCell.split("-")

        const arusInput = document.getElementById(
            `arus-${penyulangId}-${jam}`
        )

        const teganganInput = document.getElementById(
            `tegangan-${penyulangId}-${jam}`
        )

        // Kalau klik bukan di input yang sedang aktif
        if (
            !arusInput?.contains(target) &&
            !teganganInput?.contains(target)
        ) {
            setAddingCell(null)
        }
    }

        document.addEventListener("mousedown", handleClickOutside)

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            )
        }
    }, [addingCell])

const handleTerapkan = () => {
    setLoading(true)

    setAppliedFilter({
        selectedUp3,
        selectedGardu,
        selectedTrafo,
        selectedPenyulang,
        selectedDate,
    })
}

const resetFilter = () => {
    setLoading(true)
    const today = getToday()

    setSelectedUp3("")
    setSelectedGardu("")
    setSelectedTrafo("")
    setSelectedPenyulang("")
    setSelectedDate(today)

    setAppliedFilter({
        selectedUp3: "",
        selectedGardu: "",
        selectedTrafo: "",
        selectedPenyulang: "",
        selectedDate: today,
    })
}

    if (loading) {
        return (
            <div className="font-sans p-10 bg-zinc-50 min-h-screen w-full animate-pulse">

                <div className="flex items-center justify-between">
                    <div className="h-10 w-[430px] bg-zinc-200 rounded-lg" />
                    <div className="h-10 w-32 bg-zinc-200 rounded-lg" />
                </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-6 mb-4">
                    <div className="h-6 w-20 bg-zinc-200 rounded mb-5" />

                    <div className="w-full mb-4">
                        <div className="h-4 w-12 bg-zinc-200 rounded mb-2" />
                        <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                        <div>
                            <div className="h-4 w-14 bg-zinc-200 rounded mb-2" />
                            <div className="h-11 w-full bg-zinc-100 border border-zinc-200 rounded-lg" />
                        </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-zinc-200">
                        <div className="h-10 w-28 bg-zinc-200 rounded-lg" />
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
                    <div className="min-w-[1900px]">
                        <div className="flex border-b border-zinc-200 bg-zinc-100">
                            <div className="sticky left-0 z-10 w-28 min-w-28 px-4 py-4 bg-zinc-100 border-r border-zinc-200">
                                <div className="h-4 w-10 bg-zinc-200 rounded" />
                            </div>

                            {Array.from({ length: 24 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="w-24 min-w-24 px-3 py-4 border-r border-zinc-200"
                                >
                                    <div className="h-4 w-12 bg-zinc-200 rounded mx-auto" />
                                </div>
                            ))}
                        </div>

                        {Array.from({ length: 4 }).map((_, penyulangIndex) => (
                            <div key={penyulangIndex}>
                                <div className="flex bg-zinc-50 border-b border-zinc-200">
                                    <div className="sticky left-0 z-10 w-28 min-w-28 px-4 py-3 bg-zinc-50 border-r border-zinc-200">
                                        <div className="h-4 w-16 bg-zinc-200 rounded" />
                                    </div>
                                    <div className="flex-1 px-4 py-3">
                                        <div className="h-4 w-36 bg-zinc-200 rounded" />
                                    </div>
                                </div>

                                <div className="flex border-b border-zinc-200">
                                    <div className="sticky left-0 z-10 w-28 min-w-28 px-4 py-4 bg-white border-r border-zinc-200">
                                        <div className="h-4 w-12 bg-zinc-100 rounded" />
                                    </div>

                                    {Array.from({ length: 24 }).map((_, index) => (
                                        <div
                                            key={index}
                                            className="w-24 min-w-24 px-3 py-4 border-r border-zinc-200"
                                        >
                                            <div className="h-4 w-14 bg-zinc-100 rounded mx-auto" />
                                        </div>
                                    ))}
                                </div>

                                <div className="flex border-b border-zinc-200">
                                    <div className="sticky left-0 z-10 w-28 min-w-28 px-4 py-4 bg-white border-r border-zinc-200">
                                        <div className="h-4 w-16 bg-zinc-100 rounded" />
                                    </div>

                                    {Array.from({ length: 24 }).map((_, index) => (
                                        <div
                                            key={index}
                                            className="w-24 min-w-24 px-3 py-4 border-r border-zinc-200"
                                        >
                                            <div className="h-4 w-14 bg-zinc-100 rounded mx-auto" />
                                        </div>
                                    ))}
                                </div>

                                <div className="flex border-b border-zinc-200">
                                    <div className="sticky left-0 z-10 w-28 min-w-28 px-4 py-4 bg-white border-r border-zinc-200">
                                        <div className="h-4 w-20 bg-zinc-100 rounded" />
                                    </div>

                                    {Array.from({ length: 24 }).map((_, index) => (
                                        <div
                                            key={index}
                                            className="w-24 min-w-24 px-3 py-4 border-r border-zinc-200"
                                        >
                                            <div className="h-4 w-14 bg-zinc-100 rounded mx-auto" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        )
  }

  const handleExport = async (e: React.FormEvent) => {
      e.preventDefault()

      if (!tanggal) {
          alert("Pilih tanggal terlebih dahulu")
          return
      }

      // Each value maps to one server param
      const params: ExportParams = {
          tanggal,
          up3_id: up3Id,
          gardu_induk_id: garduId,
          trafo_id: trafoId,
          penyulang_id: penyulangId,
      }

      setExporting(true)

      try {
          const response = await fetch(
              `http://localhost:8000/api/pengukuran/export?${buildExportQuery(params)}`,
              { headers: { Accept: "text/csv" } }
          )

          if (!response.ok) {
              throw new Error(`HTTP ${response.status}`)
          }

          const blob = await response.blob()

          if (blob.size === 0) {
              alert("Tidak ada data untuk diexport.")
              return
          }

          const url = URL.createObjectURL(blob)
          const link = document.createElement("a")

          link.href = url
          link.download = `data-beban-penyulang-${tanggal}.csv`

          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)

          onClose()
      } catch (error) {
          console.error("Gagal export CSV:", error)
          alert("Gagal mengexport data")
      } finally {
          setExporting(false)
      }
  }

  type ExportModalProps = {
      garduList: GarduInduk[]
      defaultDate: string
      onClose: () => void
  }

  function ExportModal({ garduList, defaultDate, onClose }: ExportModalProps) {
      // State that belongs only to this modal
      const [up3Id, setUp3Id] = useState("")
      const [garduId, setGarduId] = useState("")
      const [trafoId, setTrafoId] = useState("")
      const [penyulangId, setPenyulangId] = useState("")
      const [tanggalMulai, setTanggalMulai] = useState(defaultDate)
      const [tanggalSelesai, setTanggalSelesai] = useState(defaultDate)
      const [exporting, setExporting] = useState(false)

      // Close on Escape
      useEffect(() => {
          const onKeyDown = (e: KeyboardEvent) => {
              if (e.key === "Escape") onClose()
          }
          document.addEventListener("keydown", onKeyDown)
          return () => document.removeEventListener("keydown", onKeyDown)
      }, [onClose])

      // Cascading options
      const up3Options = Array.from(
          new Map(
              garduList.flatMap((gardu) =>
                  gardu.ulp.map(
                      (ulp) =>
                          [ulp.unit_pelayanan.id, ulp.unit_pelayanan] as const
                  )
              )
          ).values()
      )

      const garduOptions = up3Id
          ? garduList.filter((gardu) =>
                gardu.ulp.some(
                    (ulp) => ulp.unit_pelayanan.id.toString() === up3Id
                )
            )
          : garduList

      const selectedGardu = garduOptions.find(
          (gardu) => gardu.id.toString() === garduId
      )

      const trafoOptions = selectedGardu
          ? selectedGardu.trafo
          : garduOptions.flatMap((gardu) => gardu.trafo)

      const penyulangOptions = (
          trafoId
              ? trafoOptions.filter((t) => t.id.toString() === trafoId)
              : trafoOptions
      ).flatMap((trafo) => trafo.penyulang)

      const handleExport = async (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault()

          if (!tanggalMulai || !tanggalSelesai) {
              alert("Pilih rentang tanggal terlebih dahulu")
              return
          }

          if (tanggalMulai > tanggalSelesai) {
              alert("Tanggal mulai tidak boleh lebih besar dari tanggal selesai")
              return
          }

          const params: ExportParams = {
              tanggal_mulai: tanggalMulai,
              tanggal_selesai: tanggalSelesai,
              up3_id: up3Id,
              gardu_induk_id: garduId,
              trafo_id: trafoId,
              penyulang_id: penyulangId,
          }

          setExporting(true)

          try {
              const response = await fetch(
                  `http://localhost:8000/api/pengukuran/export?${buildExportQuery(params)}`,
                  // Makes Laravel return JSON validation errors instead of redirecting
                  { headers: { Accept: "application/json" } }
              )

              if (!response.ok) {
                  const err = await response.json().catch(() => null)
                  throw new Error(err?.message || `HTTP ${response.status}`)
              }

              const blob = await response.blob()

              if (blob.size === 0) {
                  alert("Tidak ada data untuk diexport.")
                  return
              }

              const url = URL.createObjectURL(blob)
              const link = document.createElement("a")

              link.href = url
              link.download =
                  tanggalMulai === tanggalSelesai
                      ? `data-beban-penyulang-${tanggalMulai}.csv`
                      : `data-beban-penyulang-${tanggalMulai}_sd_${tanggalSelesai}.csv`

              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
              URL.revokeObjectURL(url)

              onClose()
          } catch (error) {
              console.error("Gagal export CSV:", error)
              alert(
                  error instanceof Error
                      ? error.message
                      : "Gagal mengexport data"
              )
          } finally {
              setExporting(false)
          }
      }

      const selectClass =
          "w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
      const labelClass = "block text-sm font-medium text-zinc-700 mb-1"

      return (
          <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onMouseDown={(e) => {
                  // Close only when clicking the backdrop itself
                  if (e.target === e.currentTarget) onClose()
              }}
          >
              <form
                  onSubmit={handleExport}
                  className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl"
              >
                  <div className="mb-5 flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-zinc-900">
                          Export CSV
                      </h2>

                      <button
                          type="button"
                          onClick={onClose}
                          className="text-2xl leading-none text-zinc-400 hover:text-zinc-700"
                          aria-label="Tutup"
                      >
                          ×
                      </button>
                  </div>

                  <div className="space-y-4">
                      <div>
                          <label className={labelClass}>UP3</label>
                          <select
                              value={up3Id}
                              onChange={(e) => {
                                  setUp3Id(e.target.value)
                                  setGarduId("")
                                  setTrafoId("")
                                  setPenyulangId("")
                              }}
                              className={selectClass}
                          >
                              <option value="">Semua UP3</option>
                              {up3Options.map((up3) => (
                                  <option key={up3.id} value={up3.id}>
                                      {up3.nama}
                                  </option>
                              ))}
                          </select>
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                              <label className={labelClass}>Gardu Induk</label>
                              <select
                                  value={garduId}
                                  onChange={(e) => {
                                      setGarduId(e.target.value)
                                      setTrafoId("")
                                      setPenyulangId("")
                                  }}
                                  className={selectClass}
                              >
                                  <option value="">Semua Gardu Induk</option>
                                  {garduOptions.map((gardu) => (
                                      <option key={gardu.id} value={gardu.id}>
                                          {gardu.nama}
                                      </option>
                                  ))}
                              </select>
                          </div>

                          <div>
                              <label className={labelClass}>Trafo</label>
                              <select
                                  value={trafoId}
                                  onChange={(e) => {
                                      setTrafoId(e.target.value)
                                      setPenyulangId("")
                                  }}
                                  className={selectClass}
                              >
                                  <option value="">Semua Trafo</option>
                                  {trafoOptions.map((trafo) => (
                                      <option key={trafo.id} value={trafo.id}>
                                          {trafo.nama}
                                      </option>
                                  ))}
                              </select>
                          </div>

                          <div>
                              <label className={labelClass}>Penyulang</label>
                              <select
                                  value={penyulangId}
                                  onChange={(e) => setPenyulangId(e.target.value)}
                                  className={selectClass}
                              >
                                  <option value="">Semua Penyulang</option>
                                  {penyulangOptions.map((penyulang) => (
                                      <option
                                          key={penyulang.id}
                                          value={penyulang.id}
                                      >
                                          {penyulang.nama}
                                      </option>
                                  ))}
                              </select>
                          </div>

                          <div className="md:col-span-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                              <div>
                                  <label className={labelClass}>Tanggal Mulai</label>
                                  <input
                                      type="date"
                                      value={tanggalMulai}
                                      max={tanggalSelesai || undefined}
                                      onChange={(e) => {
                                          const value = e.target.value
                                          setTanggalMulai(value)

                                          // Keep the range valid: push the end date forward if needed
                                          if (tanggalSelesai && value > tanggalSelesai) {
                                              setTanggalSelesai(value)
                                          }
                                      }}
                                      required
                                      className={selectClass}
                                  />
                              </div>

                              <div>
                                  <label className={labelClass}>Tanggal Selesai</label>
                                  <input
                                      type="date"
                                      value={tanggalSelesai}
                                      min={tanggalMulai || undefined}
                                      onChange={(e) => setTanggalSelesai(e.target.value)}
                                      required
                                      className={selectClass}
                                  />
                              </div>
                          </div>
                      </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-2 border-t border-zinc-200 pt-4">
                      <button
                          type="button"
                          onClick={onClose}
                          className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-200"
                      >
                          Batal
                      </button>

                      <button
                          type="submit"
                          disabled={exporting}
                          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                          {exporting ? "Mengexport..." : "↓ Download CSV"}
                      </button>
                  </div>
              </form>
          </div>
      )
  }

  type ExportParams = {
      tanggal_mulai: string
      tanggal_selesai: string
      up3_id?: string
      gardu_induk_id?: string
      trafo_id?: string
      penyulang_id?: string
  }

  const buildExportQuery = (params: ExportParams): string => {
      const query = new URLSearchParams()

      // Only send params that actually have a value
      Object.entries(params).forEach(([key, value]) => {
          if (value) query.set(key, value)
      })

      return query.toString()
  }

    return (
    <div className="font-sans p-10 bg-zinc-50 min-h-screen w-full">
        <div className="flex items-center justify-between">
            <h1 className="text-4xl font-bold flex-start">
                Tabel Beban Penyulang
            </h1>

            <button
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition"
            >
                ↓ Export CSV
            </button>
        </div>

                <div className="overflow-x-auto">
                    <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-6 mb-4">
                        <h2 className="text-lg font-semibold text-zinc-900 mb-4">
                            Filter
                        </h2>

                        <div className="w-full mb-4">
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
                                <option value="">Pilih UP3</option>

                                {up3List.map((up3) => (
                                    <option key={up3.id} value={up3.nama}>
                                        {up3.nama}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
                            <div className="w-full">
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
                                    <option value="">Pilih Gardu Induk</option>

                                    {filteredGarduList.map((gardu) => (
                                        <option
                                            key={gardu.id}
                                            value={gardu.id}
                                        >
                                            {gardu.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="w-full">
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
                                            value={trafo.id}
                                        >
                                            {trafo.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="w-full">
                                <label className="block text-sm font-medium text-zinc-700 mb-1">
                                    Penyulang
                                </label>

                                <select
                                    value={selectedPenyulang}
                                    onChange={(e) => {
                                        setSelectedPenyulang(e.target.value)
                                    }}
                                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                                >
                                    <option value="">Semua Penyulang</option>

                                    {penyulangList.map((penyulang) => (
                                        <option
                                            key={penyulang.id}
                                            value={penyulang.id}
                                        >
                                            {penyulang.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="w-full">
                                <label className="block text-sm font-medium text-zinc-700 mb-1">
                                    Tanggal
                                </label>

                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                                />
                            </div>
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

                {appliedFilter.selectedUp3 ? (
                    <div
                        ref={tableScrollRef}
                        className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm"
                        onMouseDown={(e) => {
                            const el = tableScrollRef.current
                            if (!el) return

                            el.dataset.dragging = "true"
                            el.dataset.startX = String(e.clientX)
                            el.dataset.scrollLeft = String(el.scrollLeft)

                            el.classList.remove("cursor-grab")
                            el.classList.add("cursor-grabbing")
                        }}
                        onMouseMove={(e) => {
                            const el = tableScrollRef.current

                            if (!el || el.dataset.dragging !== "true") return

                            const startX = Number(el.dataset.startX)
                            const scrollLeft = Number(el.dataset.scrollLeft)

                            const walk = e.clientX - startX

                            el.scrollLeft = scrollLeft - walk
                        }}
                        onMouseUp={() => {
                            const el = tableScrollRef.current
                            if (!el) return

                            el.dataset.dragging = "false"

                            el.classList.remove("cursor-grabbing")
                            el.classList.add("cursor-grab")
                        }}
                        onMouseLeave={() => {
                            const el = tableScrollRef.current
                            if (!el) return

                            el.dataset.dragging = "false"

                            el.classList.remove("cursor-grabbing")
                            el.classList.add("cursor-grab")
                        }}
                    >
                        <table className="w-full min-w-max border-separate border-spacing-0">
                            <thead>
                                <tr className="sticky top-0 z-30 bg-zinc-100">
                                    <th className="sticky left-0 top-0 z-40 bg-zinc-100 border border-zinc-200 px-4 py-3 text-left">
                                        Jam
                                    </th>

                                    {jamList.map((jam) => (
                                        <th
                                            key={jam}
                                            className="sticky top-0 z-30 border border-zinc-200 bg-zinc-100 px-4 py-3 text-center min-w-[100px]"
                                        >
                                            {jam}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {filteredDisplayPenyulangList.map((penyulang) => (
                                    <Fragment key={penyulang.id}>
                                        <tr className="bg-gray-100">
                                            <td
                                                colSpan={25}
                                                className="sticky top-[54px] z-20 bg-gray-100 px-4 py-3 font-semibold text-gray-700"
                                            >
                                                {penyulang.trafoNama} — {penyulang.nama}
                                            </td>
                                        </tr>

                                        <tr>
                                            <td className="sticky left-0 z-10 bg-white px-4 py-3 font-medium">
                                                Arus
                                            </td>

                                            {jamList.map((jam) => {
                                                const item =
                                                    getDataByJamAndPenyulang(
                                                        penyulang.id,
                                                        jam
                                                    )

                                                const isEditing =
                                                    editingCell?.id === item?.id &&
                                                    editingCell?.jam === jam &&
                                                    editingCell?.field === "arus"

                                                const addingKey =
                                                    `${penyulang.id}-${jam}`

                                                return (
                                                    <td
                                                        key={jam}
                                                        className="px-2 py-3 text-center"
                                                    >
                                                        {item ? (
                                                            isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    defaultValue={item.arus}
                                                                    className="w-20 rounded border px-2 py-1 text-center"
                                                                    autoFocus
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") {
                                                                            updatePengukuran(
                                                                                item.id,
                                                                                e.currentTarget.value,
                                                                                item.tegangan
                                                                            )
                                                                        }
                                                                    }}
                                                                />
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingCell({
                                                                            id: item.id,
                                                                            jam,
                                                                            field: "arus",
                                                                        })
                                                                    }
                                                                    className="cursor-pointer"
                                                                >
                                                                    {item.arus}
                                                                </button>
                                                            )
                                                        ) : addingCell === addingKey ? (
                                                            <div className="flex flex-col items-center gap-1">
                                                                <input
                                                                    id={`arus-${penyulang.id}-${jam}`}
                                                                    type="number"
                                                                    placeholder="Arus"
                                                                    className="w-20 rounded border border-zinc-200 px-2 py-1 text-center"
                                                                    autoFocus
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") {
                                                                            saveAddingCell()
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div
                                                                onClick={() => setAddingCell(addingKey)}
                                                                className="w-full h-full min-h-[40px] cursor-text flex items-center justify-center text-gray-400"
                                                            >
                                                                -
                                                            </div>
                                                        )}
                                                    </td>
                                                )
                                            })}
                                        </tr>

                                        <tr>
                                            <td className="sticky left-0 z-10 bg-white px-4 py-3 font-medium">
                                                Tegangan
                                            </td>

                                            {jamList.map((jam) => {
                                                const item =
                                                    getDataByJamAndPenyulang(
                                                        penyulang.id,
                                                        jam
                                                    )

                                                const isEditing =
                                                    editingCell?.id === item?.id &&
                                                    editingCell?.jam === jam &&
                                                    editingCell?.field === "tegangan"

                                                const addingKey =
                                                    `${penyulang.id}-${jam}`

                                                return (
                                                    <td
                                                        key={jam}
                                                        className="px-2 py-3 text-center"
                                                    >
                                                        {item ? (
                                                            isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    defaultValue={item.tegangan}
                                                                    className="w-20 rounded border px-2 py-1 text-center"
                                                                    autoFocus
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") {
                                                                            updatePengukuran(
                                                                                item.id,
                                                                                item.arus,
                                                                                e.currentTarget.value
                                                                            )
                                                                        }
                                                                    }}
                                                                />
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setEditingCell({
                                                                            id: item.id,
                                                                            jam,
                                                                            field: "tegangan",
                                                                        })
                                                                    }
                                                                    className="cursor-pointer"
                                                                >
                                                                    {item.tegangan}
                                                                </button>
                                                            )
                                                        ) : addingCell === addingKey ? (
                                                            <input
                                                                id={`tegangan-${penyulang.id}-${jam}`}
                                                                type="number"
                                                                placeholder="Tegangan"
                                                                className="w-20 rounded border border-zinc-200 px-2 py-1 text-center"
                                                                onKeyDown={(e) => {
                                                                    if (e.key === "Enter") {
                                                                        saveAddingCell()
                                                                    }
                                                                }}
                                                            />
                                                        ) : (
                                                            <div
                                                                onClick={() => setAddingCell(addingKey)}
                                                                className="w-full h-full min-h-[40px] cursor-text flex items-center justify-center text-gray-400"
                                                            >
                                                                -
                                                            </div>
                                                        )}
                                                    </td>
                                                )
                                            })}
                                        </tr>

                                        <tr>
                                            <td className="sticky left-0 z-10 bg-white px-4 py-3 font-medium">
                                                Beban MW
                                            </td>

                                            {jamList.map((jam) => {
                                                const item =
                                                    getDataByJamAndPenyulang(
                                                        penyulang.id,
                                                        jam
                                                    )

                                                return (
                                                    <td
                                                        key={jam}
                                                        className="px-2 py-3 text-center"
                                                    >
                                                        {item
                                                            ? item.beban_mw
                                                            : "-"}
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center shadow-sm">
                        <p className="text-zinc-500">
                            Silakan pilih UP3 terlebih dahulu.
                        </p>
                    </div>
                )}
        </div>
        {showExportModal && (
            <ExportModal
                garduList={garduList}
                defaultDate={selectedDate}
                onClose={() => setShowExportModal(false)}
            />
        )}
    </div>
    )
}
