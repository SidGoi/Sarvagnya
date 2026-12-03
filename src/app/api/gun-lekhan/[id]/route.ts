import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { GunLekhan } from "@/models/GunLekhan";
import { handleApiError } from "@/lib/api-utils";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const item = await GunLekhan.findById(id);
    if (!item) {
      return NextResponse.json({ error: "Gun Lekhan entry not found." }, { status: 404 });
    }

    if (item.author.toString() !== user._id.toString() && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    await item.deleteOne();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete Gun Lekhan entry.");
  }
}
