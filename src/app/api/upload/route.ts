import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_MATERIAL_MIME_TYPES,
  MAX_IMAGE_BYTES,
  MAX_MATERIAL_BYTES,
} from "@/lib/constants";
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from "@/lib/cloudinary";
import { handleApiError } from "@/lib/api-utils";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            "Cloudinary is not configured yet. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local.",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") || "profile-photo");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (purpose === "material-pdf" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only Admin can upload meeting material files." },
        { status: 403 }
      );
    }

    if (purpose === "profile-photo" && user.role === "ADMIN") {
      return NextResponse.json(
        { error: "Admin accounts do not use Sevak profile photo verification." },
        { status: 400 }
      );
    }

    const isMaterial = purpose === "material-pdf" || purpose === "announcement-attachment";
    const allowedTypes = isMaterial
      ? (ALLOWED_MATERIAL_MIME_TYPES as readonly string[])
      : (ALLOWED_IMAGE_MIME_TYPES as readonly string[]);
    const maxBytes = isMaterial ? MAX_MATERIAL_BYTES : MAX_IMAGE_BYTES;

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          error: isMaterial
            ? "Unsupported file format. Allowed formats: PDF, JPEG, PNG, WebP."
            : "Invalid photo format. Only JPEG, PNG, and WebP images are allowed.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      return NextResponse.json(
        { error: `File size must be greater than 0 and under ${maxMb} MB.` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const folderMap: Record<string, string> = {
      "profile-photo": "sarvagnya/profiles",
      "material-pdf": "sarvagnya/materials",
      "prasang-media": "sarvagnya/prasang",
      "aheval-photo": "sarvagnya/aheval",
      "announcement-attachment": "sarvagnya/announcements",
    };

    const folder = folderMap[purpose] || "sarvagnya/misc";
    const resourceType = file.type === "application/pdf" ? "raw" : "image";

    const uploaded = await uploadBufferToCloudinary(buffer, {
      folder,
      resourceType,
      filename: file.name,
    });

    if (purpose === "profile-photo") {
      const existing = await User.findById(user._id);
      if (existing) {
        if (existing.photo?.publicId) {
          await deleteFromCloudinary(existing.photo.publicId, "image").catch(() => {});
        }
        existing.photo = {
          url: uploaded.url,
          publicId: uploaded.publicId,
          status: "PENDING",
          rejectionReason: "",
          uploadedAt: new Date(),
          verifiedBy: null,
          verifiedAt: null,
        };
        await existing.save();

        const admins = await User.find({ role: "ADMIN", isActive: true }).select("_id").lean();
        await dispatchNotifications({
          recipientIds: admins.map((a) => a._id),
          title: `Photo Verification Needed: ${existing.name}`,
          body: `${existing.name} (${existing.ytkId}) uploaded a new profile photo awaiting verification.`,
          type: "PHOTO_STATUS",
          link: "/dashboard/admin?tab=photos",
        });
      }
    }

    return NextResponse.json({
      url: uploaded.url,
      publicId: uploaded.publicId,
      bytes: uploaded.bytes,
      format: uploaded.format,
      resourceType: uploaded.resourceType,
      photoStatus: purpose === "profile-photo" ? "PENDING" : undefined,
    });
  } catch (err) {
    return handleApiError(err, "Media upload failed.");
  }
}
