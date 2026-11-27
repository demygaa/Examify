import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["systeminformation", "exceljs", "pdfkit"],
};

export default nextConfig;
