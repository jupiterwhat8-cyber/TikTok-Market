import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  basePath: "/TikTok-Market",
  assetPrefix: "/TikTok-Market/",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
