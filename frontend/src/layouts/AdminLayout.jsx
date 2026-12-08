
import { useState } from "react";
import { Outlet } from "react-router-dom";

import AdminSidebar from "../components/admin/AdminSidebar";
import AdminNavbar from "../components/admin/AdminNavbar";
import "./AdminLayout.css";

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-layout relative min-h-screen overflow-x-hidden bg-[#090A0C] text-[#FFF7E9]">

      {/* SHARP SHARED BACKGROUND VIDEO */}
      <div className="admin-video-background fixed inset-0 z-0 overflow-hidden pointer-events-none">

        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            opacity: 1,
            filter: "none",
          }}
        >
          <source src="/videos/bg.mp4" type="video/mp4" />
        </video>

        {/* LIGHT DARK OVERLAY */}
        <div className="absolute inset-0 bg-[#090A0C]/10" />

        {/* TOP LEFT GOLD GLOW */}
        <div className="absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-[#D4A64F]/10" />

        {/* RIGHT CYAN GLOW */}
        <div className="absolute -right-40 top-[25%] h-[500px] w-[500px] rounded-full bg-[#00C8D7]/10" />

        {/* BOTTOM GOLD GLOW */}
        <div className="absolute -bottom-52 left-[30%] h-[500px] w-[650px] rounded-full bg-[#D4A64F]/10" />

        {/* LIGHT GRADIENT */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#090A0C]/15" />

        {/* SUBTLE GLOWING GRID */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(212,166,79,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,200,215,0.4) 1px, transparent 1px)",
            backgroundSize: "55px 55px",
          }}
        />

        {/* GOLD LIGHT STREAK */}
        <div className="absolute left-0 top-[35%] h-px w-full bg-gradient-to-r from-transparent via-[#D4A64F]/25 to-transparent" />

      </div>

      {/* ADMIN SIDEBAR */}
      <div className="relative z-30">
        <AdminSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 min-h-screen lg:pl-64">

        <AdminNavbar setSidebarOpen={setSidebarOpen} />

        <main className="relative z-10 min-h-[calc(100vh-80px)]">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default AdminLayout;
