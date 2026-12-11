/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const ThemeContext = createContext(null);

const themes = {
  teal: {
    name: "Deep Teal",
    primary: "#0F766E",
    sidebar: "#073B3A",
    hover: "#115E59",
    light: "#CCFBF1",
  },

  blue: {
    name: "Ocean Blue",
    primary: "#2563EB",
    sidebar: "#172554",
    hover: "#1D4ED8",
    light: "#DBEAFE",
  },

  purple: {
    name: "Royal Purple",
    primary: "#7C3AED",
    sidebar: "#3B0764",
    hover: "#6D28D9",
    light: "#EDE9FE",
  },

  green: {
    name: "Forest Green",
    primary: "#15803D",
    sidebar: "#14532D",
    hover: "#166534",
    light: "#DCFCE7",
  },
};

export const ThemeProvider = ({ children }) => {
  const [mode, setMode] = useState(() => {
    const savedMode = localStorage.getItem("hrms_theme_mode");
    return savedMode === "dark" ? "dark" : "light";
  });

  const [colorTheme, setColorTheme] = useState(() => {
    const savedTheme = localStorage.getItem("hrms_color_theme");
    return themes[savedTheme] ? savedTheme : "teal";
  });

  const selectedTheme = useMemo(
    () => themes[colorTheme] || themes.teal,
    [colorTheme]
  );

  useEffect(() => {
    const root = document.documentElement;

    // Save preferences
    localStorage.setItem("hrms_theme_mode", mode);
    localStorage.setItem("hrms_color_theme", colorTheme);

    // Theme attributes
    root.setAttribute("data-theme", mode);
    root.setAttribute("data-color-theme", colorTheme);

    // Dynamic colors
    root.style.setProperty("--primary-color", selectedTheme.primary);
    root.style.setProperty("--sidebar-color", selectedTheme.sidebar);
    root.style.setProperty("--hover-color", selectedTheme.hover);
    root.style.setProperty("--light-color", selectedTheme.light);

    // Background colors
    root.style.setProperty(
      "--page-bg",
      mode === "dark" ? "#111827" : "#F0FDFA"
    );

    root.style.setProperty(
      "--card-bg",
      mode === "dark" ? "#1F2937" : "#FFFFFF"
    );

    // Text colors
    root.style.setProperty(
      "--text-color",
      mode === "dark" ? "#F9FAFB" : "#073B3A"
    );

    root.style.setProperty(
      "--text-secondary",
      mode === "dark" ? "#D1D5DB" : "#64748B"
    );

    // Border colors
    root.style.setProperty(
      "--border-color",
      mode === "dark" ? "#374151" : "#E5E7EB"
    );

    // Ant Design color variables
    root.style.setProperty("--ant-primary", selectedTheme.primary);
    root.style.setProperty("--ant-primary-hover", selectedTheme.hover);

  }, [mode, colorTheme, selectedTheme]);

  const value = {
    mode,
    setMode,
    colorTheme,
    setColorTheme,
    themes,
    selectedTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
};
