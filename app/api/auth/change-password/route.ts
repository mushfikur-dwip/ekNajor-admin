import { NextResponse } from "next/server";
import { compare, hash } from "bcryptjs";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (response) return response;

  const body = (await request.json()) as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!body.currentPassword || !body.newPassword) {
    return NextResponse.json({ error: "Current and new password are required" }, { status: 400 });
  }

  if (body.newPassword.length < 10) {
    return NextResponse.json({ error: "New password must be at least 10 characters" }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user?.id } });
  if (!dbUser?.passwordHash) {
    return NextResponse.json({ error: "Password login is not enabled for this user" }, { status: 400 });
  }

  const ok = await compare(body.currentPassword, dbUser.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: dbUser.id },
    data: { passwordHash: await hash(body.newPassword, 12) }
  });

  return NextResponse.json({ ok: true });
}
