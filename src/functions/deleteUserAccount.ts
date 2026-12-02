import getMongoDbClient from "@/lib/db";
import { connectMongoose } from "@/lib/mongoose";
import { normalizeParticipantName } from "@/helpers/participantDisplay";
import { ShootDenormalized, User } from "@/models/mongoose";
import { ObjectId } from "mongodb";
import { Types } from "mongoose";

const FALLBACK_GUEST_NAME = "Deleted archer";

type DeleteUserAccountResult = {
  deletedShoots: number;
  anonymizedShoots: number;
};

/**
 * Deletes a user while preserving other members' shoot data.
 *
 * Shoots the user created where they were the only participant are deleted.
 * Everywhere else their participant entries become guest entries under their
 * last known name, so the user record itself (and auth adapter rows) can go.
 */
export async function deleteUserAccount(
  userId: string,
): Promise<DeleteUserAccountResult> {
  await connectMongoose();

  const userObjectId = new Types.ObjectId(userId);
  const user = await User.findById(userObjectId, { name: 1, email: 1 }).lean<{
    name?: string | null;
    email?: string | null;
  }>();

  if (!user) {
    throw new Error("User not found");
  }

  const guestName = user.name?.trim() || FALLBACK_GUEST_NAME;

  // Delete shoots the user created where no one else took part.
  const createdShoots = await ShootDenormalized.find(
    { createdBy: userObjectId },
    { "participants.user": 1 },
  ).lean<{ _id: Types.ObjectId; participants?: { user?: unknown }[] }[]>();

  const soloShootIds = createdShoots
    .filter((shoot) =>
      (shoot.participants ?? []).every(
        (participant) =>
          participant.user != null &&
          String(participant.user) === String(userObjectId),
      ),
    )
    .map((shoot) => shoot._id);

  const { deletedCount } = soloShootIds.length
    ? await ShootDenormalized.deleteMany({ _id: { $in: soloShootIds } })
    : { deletedCount: 0 };

  // Convert the user's remaining participant entries to guest entries.
  const { modifiedCount } = await ShootDenormalized.updateMany(
    { "participants.user": userObjectId },
    {
      $set: {
        "participants.$[p].guestName": guestName,
        "participants.$[p].guestNameNormalized":
          normalizeParticipantName(guestName),
        "participants.$[p].user": null,
      },
    },
    { arrayFilters: [{ "p.user": userObjectId }] },
  );

  // Remove auth adapter records, then the user itself. Ordered so a partial
  // failure never leaves a deleted user with a live session, and a retry is safe.
  const client = await getMongoDbClient();
  const db = client.db();
  const adapterUserId = new ObjectId(userId);

  await db.collection("sessions").deleteMany({ userId: adapterUserId });
  await db.collection("accounts").deleteMany({ userId: adapterUserId });
  if (user.email) {
    await db
      .collection("verification_tokens")
      .deleteMany({ identifier: user.email });
  }
  await User.deleteOne({ _id: userObjectId });

  return { deletedShoots: deletedCount, anonymizedShoots: modifiedCount };
}
