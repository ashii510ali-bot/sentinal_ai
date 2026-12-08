
import { useState } from "react";
import { Outlet } from "react-router-dom";

import UserSidebar from "../components/user/UserSidebar";
import UserNavbar from "../components/user/UserNavbar";

function UserLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#090A0C] text-[#FFF7E9]">

      {/* Background Video */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">

        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ opacity: 0.85 }}
        >
          <source src="/videos/bg.mp4" type="video/mp4" />
        </video>

        {/* Dark Base Overlay */}
        <div className="absolute inset-0 bg-[#090A0C]/25" />

        {/* Gold Glow - Top Left */}
        <div className="absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-[#D4A64F]/15 blur-[130px]" />

        {/* Cyan Glow - Right */}
        <div className="absolute -right-40 top-[25%] h-[500px] w-[500px] rounded-full bg-[#00C8D7]/10 blur-[140px]" />

        {/* Bottom Gold Glow */}
        <div className="absolute -bottom-52 left-[30%] h-[500px] w-[650px] rounded-full bg-[#D4A64F]/10 blur-[150px]" />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#090A0C]/10 via-[#090A0C]/15 to-[#090A0C]/50" />

        {/* Glowing Grid */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(212,166,79,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,200,215,0.4) 1px, transparent 1px)",
            backgroundSize: "55px 55px",
          }}
        />

        {/* Gold Light Streak */}
        <div className="absolute left-0 top-[35%] h-px w-full bg-gradient-to-r from-transparent via-[#D4A64F]/30 to-transparent blur-[1px]" />

      </div>

      {/* User Sidebar */}
      <div className="relative z-20">
        <UserSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen lg:pl-[270px]">

        {/* Navbar */}
        <UserNavbar
          onMenuClick={() => setSidebarOpen(true)}
        />

        {/* Dashboard Pages */}
        <main className="relative z-10 min-h-[calc(100vh-80px)]">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default UserLayout;
