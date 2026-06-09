import { NextResponse } from "next/server";
import { loginWithPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  const ok = await loginWithPassword(email, password);
  if (!ok) {
    return NextResponse.redirect(new URL("/admin/login?error=invalid", request.url), 303);
  }

  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
