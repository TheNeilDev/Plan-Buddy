import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user, items] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { workingHoursStart: true, workingHoursEnd: true },
    }),
    prisma.scheduleItem.findMany({
      where: { userId: session.user.id },
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        locationName: true,
        estimatedTravelMinutes: true,
      },
      orderBy: { startTime: "asc" },
    }),
  ]);

  return NextResponse.json({
    workingHoursStart: user?.workingHoursStart ?? "09:00",
    workingHoursEnd: user?.workingHoursEnd ?? "18:00",
    items,
  });
}
