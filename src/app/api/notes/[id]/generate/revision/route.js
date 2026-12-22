import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireApiSession } from "@/lib/auth-server";
import {
  NOTE_GENERATION_TYPES,
  REVISION_DEPTHS,
} from "@/lib/notes/note-utils";
import { generateResourceForDocument } from "@/lib/server/generation-service";
import {
  handleApiError,
  isValidId,
  jsonError,
  parseJsonBody,
} from "@/lib/server/api-helpers";

export const maxDuration = 60;

export async function POST(request, context) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  if (!isValidId(id)) return jsonError("Invalid note document ID.", 400);

  const { data: body, error } = await parseJsonBody(request);
  const rawBody = error ? {} : body;
  const depth = Object.values(REVISION_DEPTHS).includes(rawBody.depth)
    ? rawBody.depth
    : REVISION_DEPTHS.STANDARD;

  try {
    const generation = await generateResourceForDocument({
      documentId: id,
      userId,
      type: NOTE_GENERATION_TYPES.REVISION,
      settings: { depth },
    });
    revalidatePath("/notes");
    revalidatePath(`/notes/${id}`);
    return NextResponse.json({ generation }, { status: 201 });
  } catch (err) {
    return handleApiError(
      err,
      "Failed to generate revision notes.",
      "POST /api/notes/[id]/generate/revision"
    );
  }
}
