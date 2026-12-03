import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FitPlato",
    short_name: "FitPlato",
    description: "Cuenta calorías con fotos y come para ganar músculo.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f3ec",
    theme_color: "#1f5c43",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
