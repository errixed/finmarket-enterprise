const backendOrigin =
    process.env.BACKEND_API_ORIGIN ||
    "http://localhost:8080";

const nextConfig = {
    output: "standalone",
    reactStrictMode: true,
    poweredByHeader: false,

    async rewrites() {
        return [
            {
                source: "/api/v1/:path*",
                destination:
                    `${backendOrigin.replace(/\/+$/, "")}/api/v1/:path*`
            }
        ];
    }
};

export default nextConfig;