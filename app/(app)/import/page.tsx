"use client"

import { useRef, useState, type DragEvent } from "react"

const API = "http://localhost:8000/api/import"

type PreviewRow = {
    row: number
    trafo: string
    penyulang: string
    tanggal: string | number | null
    jam: string | number | null
    arus: string | number | null
    tegangan: string | number | null
    beban_mw: string | number | null
    penyulang_id: number | null
    found: boolean
}

type Notice = { ok: boolean; text: string }

// ---------------------------------------------------------------
// Upload helper (XHR so we can show upload progress on big files)
// ---------------------------------------------------------------
function uploadFile<T = { message?: string }>(
    path: string,
    file: File,
    onProgress?: (percent: number) => void
): Promise<T> {
    return new Promise((resolve, reject) => {
        const form = new FormData()
        form.append("file", file)

        const xhr = new XMLHttpRequest()
        xhr.open("POST", `${API}${path}`)
        xhr.setRequestHeader("Accept", "application/json")
        xhr.setRequestHeader(
            "Authorization",
            `Bearer ${localStorage.getItem("token")}`
        )
        // No Content-Type: the browser must add the multipart boundary itself

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable && onProgress) {
                onProgress(Math.round((e.loaded / e.total) * 100))
            }
        }

        xhr.onload = () => {
            let body: any = null
            try {
                body = JSON.parse(xhr.responseText)
            } catch {
                /* non-JSON response */
            }

            if (xhr.status >= 200 && xhr.status < 300) {
                resolve(body as T)
            } else {
                reject(
                    new Error(
                        body?.message ||
                            body?.errors?.file?.[0] ||
                            `HTTP ${xhr.status}`
                    )
                )
            }
        }

        xhr.onerror = () =>
            reject(new Error("Tidak dapat terhubung ke server"))

        xhr.send(form)
    })
}

// ---------------------------------------------------------------
// Excel values: dates arrive as serial numbers, times as fractions
// ---------------------------------------------------------------
function formatTanggal(v: string | number | null): string {
    if (typeof v === "number" || (typeof v === "string" && /^\d+(\.\d+)?$/.test(v))) {
        const n = Number(v)
        const ms = Math.round((n - 25569) * 86400 * 1000)
        return new Date(ms).toISOString().slice(0, 10)
    }
    return v === null ? "-" : String(v).slice(0, 10)
}

function formatJam(v: string | number | null): string {
    if (typeof v === "number" || (typeof v === "string" && /^0?\.\d+$/.test(v))) {
        const totalMinutes = Math.round(Number(v) * 24 * 60)
        const h = Math.floor(totalMinutes / 60) % 24
        const m = totalMinutes % 60
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    }
    return v === null ? "-" : String(v).slice(0, 5)
}

const formatSize = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${(bytes / 1024).toFixed(0)} KB`
        : `${(bytes / 1024 / 1024).toFixed(1)} MB`

// ---------------------------------------------------------------
// File drop zone
// ---------------------------------------------------------------
function DropZone({
    file,
    onFile,
    disabled,
}: {
    file: File | null
    onFile: (file: File | null) => void
    disabled?: boolean
}) {
    const inputRef = useRef<HTMLInputElement>(null)
    const [dragging, setDragging] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const accept = (f: File | undefined) => {
        if (!f) return
        if (!f.name.toLowerCase().endsWith(".xlsx")) {
            setError("Hanya file .xlsx yang dapat diunggah")
            return
        }
        if (f.size > 50 * 1024 * 1024) {
            setError("Ukuran file maksimal 50 MB")
            return
        }
        setError(null)
        onFile(f)
    }

    const onDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        setDragging(false)
        if (disabled) return
        accept(e.dataTransfer.files?.[0])
    }

    return (
        <div>
            <div
                role="button"
                tabIndex={0}
                onClick={() => !disabled && inputRef.current?.click()}
                onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !disabled) {
                        e.preventDefault()
                        inputRef.current?.click()
                    }
                }}
                onDragOver={(e) => {
                    e.preventDefault()
                    if (!disabled) setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-5 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    dragging
                        ? "border-blue-500 bg-blue-50"
                        : "border-zinc-300 bg-zinc-50 hover:border-zinc-400"
                } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
                {file ? (
                    <>
                        <p className="text-sm font-medium text-zinc-900">
                            {file.name}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            {formatSize(file.size)} · klik atau tarik file lain
                            untuk mengganti
                        </p>
                    </>
                ) : (
                    <>
                        <p className="text-sm font-medium text-zinc-700">
                            Tarik file .xlsx ke sini
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            atau klik untuk memilih file (maks. 50 MB)
                        </p>
                    </>
                )}

                <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx"
                    className="hidden"
                    onChange={(e) => {
                        accept(e.target.files?.[0])
                        e.target.value = "" // allow re-selecting the same file
                    }}
                />
            </div>

            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
    )
}

function ProgressBar({ percent }: { percent: number }) {
    return (
        <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded bg-zinc-200">
                <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${percent}%` }}
                />
            </div>
            <p className="mt-1 text-xs text-zinc-500">
                {percent < 100
                    ? `Mengunggah ${percent}%`
                    : "Upload selesai, server sedang memproses..."}
            </p>
        </div>
    )
}

// ---------------------------------------------------------------
// Page
// ---------------------------------------------------------------
export default function ImportPage() {
    const [masterFile, setMasterFile] = useState<File | null>(null)
    const [pengFile, setPengFile] = useState<File | null>(null)
    const [preview, setPreview] = useState<PreviewRow[]>([])

    // which action is running: "master" | "preview" | "pengukuran" | null
    const [busy, setBusy] = useState<string | null>(null)
    const [progress, setProgress] = useState(0)

    const [masterNotice, setMasterNotice] = useState<Notice | null>(null)
    const [pengNotice, setPengNotice] = useState<Notice | null>(null)

    const missingCount = preview.filter((r) => !r.found).length

    const run = async (
        action: string,
        setNotice: (n: Notice | null) => void,
        fn: () => Promise<void>
    ) => {
        setBusy(action)
        setProgress(0)
        setNotice(null)

        try {
            await fn()
        } catch (e) {
            setNotice({
                ok: false,
                text: e instanceof Error ? e.message : "Terjadi kesalahan",
            })
        } finally {
            setBusy(null)
        }
    }

    const importMaster = () =>
        run("master", setMasterNotice, async () => {
            const r = await uploadFile("/master-data", masterFile!, setProgress)
            setMasterNotice({
                ok: true,
                text: r.message ?? "Import master data selesai",
            })
            setMasterFile(null)
        })

    const checkPengukuran = () =>
        run("preview", setPengNotice, async () => {
            const r = await uploadFile<{ rows: PreviewRow[] }>(
                "/pengukuran/preview",
                pengFile!,
                setProgress
            )
            setPreview(r.rows)

            if (r.rows.length === 0) {
                setPengNotice({
                    ok: false,
                    text: "Tidak ada baris data pada file ini.",
                })
            }
        })

    const importPengukuran = () => {
        if (
            missingCount > 0 &&
            !window.confirm(
                `${missingCount} baris pada pratinjau tidak cocok dengan penyulang. Tetap lanjutkan import?`
            )
        ) {
            return
        }

        return run("pengukuran", setPengNotice, async () => {
            const r = await uploadFile("/pengukuran", pengFile!, setProgress)
            setPengNotice({
                ok: true,
                text: r.message ?? "Import pengukuran selesai",
            })
            setPengFile(null)
            setPreview([])
        })
    }

    const noticeClass = (n: Notice) =>
        n.ok
            ? "border-green-200 bg-green-50 text-green-800"
            : "border-red-200 bg-red-50 text-red-700"

    const headers = [
        "Baris",
        "Trafo",
        "Penyulang",
        "Tanggal",
        "Jam",
        "Arus",
        "Tegangan",
        "Beban MW",
        "Status",
    ]

    return (
        <div className="min-h-screen w-full bg-zinc-50 p-10 font-sans">
            <h1 className="text-4xl font-bold">Import Data</h1>
            <p className="mt-2 text-zinc-600">
                Unggah file Excel untuk memperbarui master data atau menambah
                data pengukuran.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                {/* ---------------- Master data ---------------- */}
                <section className="h-fit rounded-xl border border-zinc-200 bg-white p-5">
                    <h2 className="mb-1 text-lg font-semibold text-zinc-900">
                        Master Data
                    </h2>
                    <p className="mb-4 text-sm text-zinc-500">
                        UP3, ULP, gardu induk, trafo, dan penyulang. Setiap
                        sheet diproses satu per satu.
                    </p>

                    <DropZone
                        file={masterFile}
                        onFile={setMasterFile}
                        disabled={busy !== null}
                    />

                    {busy === "master" && <ProgressBar percent={progress} />}

                    {masterNotice && (
                        <p
                            role="status"
                            className={`mt-3 rounded-lg border px-3 py-2 text-sm ${noticeClass(
                                masterNotice
                            )}`}
                        >
                            {masterNotice.text}
                        </p>
                    )}

                    <div className="mt-5 border-t border-zinc-200 pt-4">
                        <button
                            type="button"
                            onClick={importMaster}
                            disabled={!masterFile || busy !== null}
                            className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {busy === "master"
                                ? "Mengimport..."
                                : "Import master data"}
                        </button>
                    </div>
                </section>

                {/* ---------------- Pengukuran ---------------- */}
                <section className="rounded-xl border border-zinc-200 bg-white p-5">
                    <h2 className="mb-1 text-lg font-semibold text-zinc-900">
                        Pengukuran
                    </h2>
                    <p className="mb-4 text-sm text-zinc-500">
                        Kolom yang dibaca: trafo, penyulang, tanggal, jam,
                        arus, tegangan, beban MW. Cek 10 baris pertama sebelum
                        import.
                    </p>

                    <DropZone
                        file={pengFile}
                        onFile={(f) => {
                            setPengFile(f)
                            setPreview([])
                            setPengNotice(null)
                        }}
                        disabled={busy !== null}
                    />

                    {(busy === "preview" || busy === "pengukuran") && (
                        <ProgressBar percent={progress} />
                    )}

                    {pengNotice && (
                        <p
                            role="status"
                            className={`mt-3 rounded-lg border px-3 py-2 text-sm ${noticeClass(
                                pengNotice
                            )}`}
                        >
                            {pengNotice.text}
                        </p>
                    )}

                    {preview.length > 0 && (
                        <div className="mt-4">
                            <p className="mb-2 text-sm text-zinc-700">
                                {missingCount === 0
                                    ? `Semua ${preview.length} baris cocok dengan data penyulang.`
                                    : `${missingCount} dari ${preview.length} baris tidak cocok dengan penyulang. Periksa nama trafo dan penyulang pada file.`}
                            </p>

                            <div className="overflow-x-auto rounded-lg border border-zinc-200">
                                <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
                                    <thead>
                                        <tr className="bg-zinc-100">
                                            {headers.map((h) => (
                                                <th
                                                    key={h}
                                                    className="border-b border-zinc-200 px-3 py-2 text-left font-medium text-zinc-700"
                                                >
                                                    {h}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {preview.map((r) => (
                                            <tr
                                                key={r.row}
                                                className={
                                                    r.found ? "" : "bg-red-50"
                                                }
                                            >
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.row}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.trafo}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.penyulang}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {formatTanggal(r.tanggal)}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {formatJam(r.jam)}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.arus ?? "-"}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.tegangan ?? "-"}
                                                </td>
                                                <td className="border-b border-zinc-100 px-3 py-2">
                                                    {r.beban_mw ?? "-"}
                                                </td>
                                                <td
                                                    className={`border-b border-zinc-100 px-3 py-2 font-medium ${
                                                        r.found
                                                            ? "text-green-700"
                                                            : "text-red-600"
                                                    }`}
                                                >
                                                    {r.found
                                                        ? `Cocok (ID ${r.penyulang_id})`
                                                        : "Tidak ditemukan"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    <div className="mt-5 flex gap-2 border-t border-zinc-200 pt-4">
                        <button
                            type="button"
                            onClick={checkPengukuran}
                            disabled={!pengFile || busy !== null}
                            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {busy === "preview"
                                ? "Memeriksa..."
                                : "Cek 10 baris pertama"}
                        </button>

                        <button
                            type="button"
                            onClick={importPengukuran}
                            disabled={!pengFile || busy !== null}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {busy === "pengukuran"
                                ? "Mengimport..."
                                : "Import pengukuran"}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    )
}
