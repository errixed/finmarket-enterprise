import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = dirname(
    fileURLToPath(import.meta.url)
);

const backendOrigin =
    process.env.BACKEND_API_ORIGIN ||
    "http://localhost:8080";

const nextConfig = {
    output: "standalone",
    outputFileTracingRoot: frontendRoot,

    turbopack: {
        root: frontendRoot
    },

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