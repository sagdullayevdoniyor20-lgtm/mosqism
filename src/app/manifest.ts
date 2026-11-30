import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mosqism — mashinangizga mos ehtiyot qismlar",
    short_name: "Mosqism",
    description: "Mashinangizni tanlang va faqat unga mos keladigan ehtiyot qismlarni ko'ring.",
    // "/" — proxy til cookie'si bo'yicha /uz yoki /ru ga yo'naltiradi
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#1F2937",
    lang: "uz",
    categories: ["shopping", "auto"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Qidiruv", short_name: "Qidiruv", url: "/uz/qidiruv", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Savat", short_name: "Savat", url: "/uz/savat", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
