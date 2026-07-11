/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["stripe", "twilio", "openai", "inngest"],
  },
};

export default nextConfig;
