/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["stripe", "twilio", "openai"],
  },
};

export default nextConfig;
