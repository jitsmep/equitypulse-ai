import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!prisma) {
    return NextResponse.json({ items: [], dbAvailable: false });
  }

  try {
    const items = await prisma.watchlistItem.findMany({
      orderBy: { addedAt: "desc" },
      take: 20,
    });
    return NextResponse.json({
      items: items.map((item) => ({
        id: item.id,
        ticker: item.ticker,
        companyName: item.companyName,
        sector: item.sector,
        addedAt: item.addedAt.toISOString(),
      })),
      dbAvailable: true,
    });
  } catch {
    return NextResponse.json({ items: [], dbAvailable: false });
  }
}

export async function POST(request: NextRequest) {
  if (!prisma) {
    return NextResponse.json(
      { error: "Database not connected", dbAvailable: false },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      ticker?: string;
      companyName?: string;
      sector?: string | null;
    };
    const ticker = body.ticker?.trim().toUpperCase();
    const companyName = body.companyName?.trim() || ticker;

    if (!ticker) {
      return NextResponse.json(
        { error: "Ticker is required." },
        { status: 400 }
      );
    }

    const item = await prisma.watchlistItem.upsert({
      where: { ticker },
      update: {
        companyName: companyName ?? ticker,
        sector: body.sector ?? null,
      },
      create: {
        ticker,
        companyName: companyName ?? ticker,
        sector: body.sector ?? null,
      },
    });

    return NextResponse.json({
      item: {
        id: item.id,
        ticker: item.ticker,
        companyName: item.companyName,
        sector: item.sector,
        addedAt: item.addedAt.toISOString(),
      },
      dbAvailable: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not save watchlist item.", dbAvailable: false },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!prisma) {
    return NextResponse.json({ dbAvailable: false }, { status: 503 });
  }

  const ticker = request.nextUrl.searchParams.get("ticker")?.trim().toUpperCase();
  if (!ticker) {
    return NextResponse.json({ error: "Ticker is required." }, { status: 400 });
  }

  try {
    await prisma.watchlistItem.deleteMany({ where: { ticker } });
    return NextResponse.json({ deleted: true, ticker, dbAvailable: true });
  } catch {
    return NextResponse.json(
      { error: "Could not remove watchlist item." },
      { status: 500 }
    );
  }
}
