import { NextResponse, type NextRequest } from "next/server";
import { isRegion } from "@/lib/regions";

// Validate before the page streams so unknown regions also return HTTP 404.
export function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];
  if (!isRegion(id)) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
}

export const config = { matcher: "/regiao/:id" };
