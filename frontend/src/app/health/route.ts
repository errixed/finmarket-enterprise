import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
    return NextResponse.json(
        {
            success: true,
            data: {
                application: "finmarket-enterprise-frontend",
                status: "OK",
                timestamp: new Date().toISOString()
            }
        },
        {
            status: 200,
            headers: {
                "Cache-Control": "no-store"
            }
        }
    );
}