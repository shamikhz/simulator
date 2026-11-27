export default function manifest() {
  return {
    name: "What If Lab — Life Decision Simulator",
    short_name: "What If Lab",
    description:
      "Interactive Life Decision Simulator with 18 simple tools across Career, Money, and Business.",
    start_url: "/",
    display: "standalone",
    background_color: "#e4ece9",
    theme_color: "#4338ca",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
