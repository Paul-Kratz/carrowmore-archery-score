import { formatResponse } from "@/helpers/formatResponse";
import { MAX_GUEST_NAME_LENGTH } from "@/helpers/participantDisplay";
import { deleteUserAccount } from "@/functions/deleteUserAccount";
import { auth } from "@/lib/auth";
import { connectMongoose } from "@/lib/mongoose";
import { IUser } from "@/models";
import { User } from "@/models/mongoose";
import { NextResponse } from "next/server";

export const GET = async () => {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectMongoose();

  const users = await User.find({}, { name: 1 }).lean();

  return NextResponse.json(formatResponse<IUser>(users), { status: 200 });
};

export const POST = async (request: Request) => {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectMongoose();

  const body = await request.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  if (name.length > MAX_GUEST_NAME_LENGTH) {
    return NextResponse.json(
      { error: `Name must be ${MAX_GUEST_NAME_LENGTH} characters or fewer` },
      { status: 400 },
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    session.user.id,
    { name },
    { new: true, fields: { name: 1 } },
  ).lean();

  return NextResponse.json(formatResponse<IUser>(updatedUser), { status: 200 });
};

export const DELETE = async () => {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await deleteUserAccount(session.user.id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error deleting account:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
};
