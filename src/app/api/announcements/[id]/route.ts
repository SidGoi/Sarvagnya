import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { Announcement } from "@/models/Announcement";
import { handleApiError } from "@/lib/api-utils";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const deleted = await Announcement.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete announcement.");
  }
}
