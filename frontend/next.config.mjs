/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    serverComponentsExternalPackages: ["sqlite3", "sqlite", "ffmpeg-static"],
  },
  async rewrites() {
    return [
      {
        source: "/:key([a-f0-9]{32}).txt",
        destination: "/api/indexnow-key?key=:key",
      },
    ];
  },
};

export default nextConfig;
