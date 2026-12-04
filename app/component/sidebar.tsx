"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export default function SideBar() {
    const pathname = usePathname()
    const isBebanPenyulangActive =
        pathname === "/" || pathname === "/tabel"
    const isIPPActive =
        pathname === "dashboardipp" || pathname === "/ipp"

    return (
        <div className="fixed left-0 top-0 w-60 h-screen bg-sky-800 text-white">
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
                        href="/tabel"
                        className={`
                            relative block w-full p-5 
                            transition-colors duration-200
                            ${
                                pathname === "/tabel"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/tabel" && (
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
                        href="/dashboardipp"
                        className={`
                            relative block w-full p-5
                            transition-colors duration-200
                            ${
                                pathname === "/dashboardipp"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/dashboardipp" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}
                        Dashboard
                    </Link>

                    <Link
                        href="/tabelipp"
                        className={`
                            relative block w-full p-5 
                            transition-colors duration-200
                            ${
                                pathname === "/tabelipp"
                                    ? "bg-sky-700"
                                    : "bg-sky-700 hover:bg-sky-600"
                            }
                        `}
                    >
                        {pathname === "/tabelipp" && (
                            <span className="absolute left-0 top-0 h-full w-1 bg-white" />
                        )}

                        Tabel
                    </Link>

                </div>
            </div>
        </div>
    );
}