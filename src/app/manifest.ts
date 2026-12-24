import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Correos del conjunto",
    short_name: "Conjunto",
    description: "Avisos de los correos importantes del conjunto residencial",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#e9eef4",
    theme_color: "#e9eef4",
    categories: ["productivity", "utilities"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
