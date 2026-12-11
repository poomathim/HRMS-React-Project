import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import "./Layout.css";

function Layout({ role = "admin" }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = () => {
    setSidebarOpen(true);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div
      className="main-layout"
      style={{
        background: "var(--page-bg)",
        color: "var(--text-color)",
        minHeight: "100vh",
      }}
    >
      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        role={role}
      />

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      <div
        className="main-content"
        style={{
          background: "var(--page-bg)",
          minHeight: "100vh",
        }}
      >
        <Navbar
          onMenuClick={openSidebar}
          role={role}
        />

        <main
          className="page-content"
          style={{
            background: "var(--page-bg)",
            color: "var(--text-color)",
            minHeight: "calc(100vh - 64px)",
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
