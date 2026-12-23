import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { authErrorResponse, ownedBy, requireTargetUser } from "@/lib/session";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("user_id") || searchParams.get("userId");

    const client = await clientPromise;
    const db = client.db("site_monitor");
    const user = await requireTargetUser(db, userId);

    const sites = await db
      .collection("sites")
      .find(ownedBy(user))
      .toArray();

    const formattedSites = sites.map((site) => {
      const siteId = site._id.toString();
      const isUp = site.status === "ONLINE" || site.isUp === true || site.is_up === true;

      return {
        _id: siteId,
        id: siteId,
        url: site.url,
        status: site.status || (isUp ? "ONLINE" : "OFFLINE"),
        statusCode: site.statusCode || 200,
        responseTime: site.responseTime || 120,
        isUp,
        lastChecked: site.lastChecked || site.createdAt || new Date(),
        last_checked: site.lastChecked || site.createdAt || new Date(),
        createdAt: site.createdAt || new Date(),
      };
    });

    return NextResponse.json(formattedSites);
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;

    console.error("List Sites Error:", error);
    return NextResponse.json([]);
  }
}