
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleMenuClick = () => {
    setSidebarOpen((previous) => !previous);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#090A0C] text-[#F4EBDD]">

      {/* Background Video */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className="
            absolute inset-0
            h-full w-full
            object-cover
            opacity-[0.85]
          "
        >
          <source src="/videos/bg.mp4" type="video/mp4" />
        </video>

        {/* Light Dark Overlay */}
        <div className="absolute inset-0 bg-[#090A0C]/20" />

        {/* Subtle Gradient for Text Readability */}
        <div className="
          absolute inset-0
          bg-gradient-to-b
          from-[#090A0C]/25
          via-[#090A0C]/10
          to-[#090A0C]/45
        " />

        {/* Subtle Grid */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(212,166,79,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(212,166,79,0.35) 1px, transparent 1px)",
            backgroundSize: "55px 55px",
          }}
        />

      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          w-[280px] p-3
          transition-transform duration-300 ease-in-out
          lg:inset-y-5 lg:left-5 lg:w-[250px] lg:p-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        <Sidebar
          isOpen={sidebarOpen}
          onClose={closeSidebar}
        />
      </aside>

      {/* Main Page Content */}
      <div
        className="
          relative z-10 mx-auto
          min-h-screen w-full max-w-[1920px]
          px-3 py-3
          sm:px-4 sm:py-4
          lg:pl-[290px] lg:pr-5 lg:py-5
        "
      >

        {/* Navbar */}
        <header className="relative z-20 mb-5 min-w-0">
          <Navbar onMenuClick={handleMenuClick} />
        </header>

        {/* Page Content */}
        <main className="relative z-10 min-w-0">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default MainLayout;
