import { NextRequest, NextResponse } from "next/server";
import { authenticateAdmin, COOKIE_NAME, getClientIp } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = body?.username?.trim();
    const password = body?.password;

    if (!username || !password) {
      return NextResponse.json(
        { detail: "Username and password are required" },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const result = await authenticateAdmin(username, password, ip);

    if (!result.success || !result.token) {
      return NextResponse.json({ detail: result.message }, { status: 401 });
    }

    const res = NextResponse.json({
      status: "ok",
      message: "Login successful",
      username: result.user?.username,
      token: result.token,
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" || req.url.startsWith("https://");

    res.cookies.set({
      name: COOKIE_NAME,
      value: result.token,
      httpOnly: true,
      path: "/",
      maxAge: 24 * 3600,
      sameSite: "lax",
      secure: isHttps,
    });

    return res;
  } catch (error: any) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { detail: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
