const mockConnectMongoose = jest.fn();
const mockShootFind = jest.fn();
const mockShootDeleteMany = jest.fn();
const mockShootUpdateMany = jest.fn();
const mockUserFindById = jest.fn();
const mockUserDeleteOne = jest.fn();
const mockCollectionDeleteMany = jest.fn();
const mockCollection = jest.fn((_name: string) => ({
  deleteMany: mockCollectionDeleteMany,
}));
const mockDb = jest.fn(() => ({ collection: mockCollection }));
const mockGetMongoDbClient = jest.fn(async () => ({ db: mockDb }));

class MockObjectId {
  constructor(private readonly value: string) {}
  toString() {
    return this.value;
  }
}

jest.mock("mongoose", () => ({
  __esModule: true,
  Types: { ObjectId: MockObjectId },
}));

jest.mock("mongodb", () => ({
  __esModule: true,
  ObjectId: MockObjectId,
}));

jest.mock("@/lib/mongoose", () => ({ connectMongoose: mockConnectMongoose }));
jest.mock("@/lib/db", () => ({
  __esModule: true,
  default: mockGetMongoDbClient,
}));

jest.mock("@/models/mongoose", () => ({
  ShootDenormalized: {
    find: mockShootFind,
    deleteMany: mockShootDeleteMany,
    updateMany: mockShootUpdateMany,
  },
  User: {
    findById: mockUserFindById,
    deleteOne: mockUserDeleteOne,
  },
}));

import { deleteUserAccount } from "./deleteUserAccount";

const userId = "507f1f77bcf86cd799439012";

const leanResult = <T>(value: T) => ({ lean: jest.fn().mockResolvedValue(value) });

describe("deleteUserAccount", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserFindById.mockReturnValue(
      leanResult({ name: "Paul", email: "paul@example.com" }),
    );
    mockShootFind.mockReturnValue(leanResult([]));
    mockShootDeleteMany.mockResolvedValue({ deletedCount: 0 });
    mockShootUpdateMany.mockResolvedValue({ modifiedCount: 0 });
    mockUserDeleteOne.mockResolvedValue({ deletedCount: 1 });
    mockCollectionDeleteMany.mockResolvedValue({ deletedCount: 1 });
  });

  it("throws when the user does not exist", async () => {
    mockUserFindById.mockReturnValue(leanResult(null));
    await expect(deleteUserAccount(userId)).rejects.toThrow("User not found");
    expect(mockShootUpdateMany).not.toHaveBeenCalled();
    expect(mockUserDeleteOne).not.toHaveBeenCalled();
  });

  it("deletes created shoots only when the user was the sole participant", async () => {
    mockShootFind.mockReturnValue(
      leanResult([
        { _id: "solo", participants: [{ user: userId }] },
        { _id: "shared", participants: [{ user: userId }, { user: "other" }] },
        { _id: "with-guest", participants: [{ user: userId }, { user: null }] },
      ]),
    );
    mockShootDeleteMany.mockResolvedValue({ deletedCount: 1 });

    const result = await deleteUserAccount(userId);

    expect(mockShootDeleteMany).toHaveBeenCalledWith({ _id: { $in: ["solo"] } });
    expect(result.deletedShoots).toBe(1);
  });

  it("skips shoot deletion entirely when no solo shoots exist", async () => {
    mockShootFind.mockReturnValue(
      leanResult([{ _id: "shared", participants: [{ user: userId }, { user: "other" }] }]),
    );

    await deleteUserAccount(userId);

    expect(mockShootDeleteMany).not.toHaveBeenCalled();
  });

  it("converts the user's participant entries to guest entries under their name", async () => {
    mockShootUpdateMany.mockResolvedValue({ modifiedCount: 3 });

    const result = await deleteUserAccount(userId);

    expect(mockShootUpdateMany).toHaveBeenCalledWith(
      { "participants.user": expect.any(MockObjectId) },
      {
        $set: {
          "participants.$[p].guestName": "Paul",
          "participants.$[p].guestNameNormalized": "paul",
          "participants.$[p].user": null,
        },
      },
      { arrayFilters: [{ "p.user": expect.any(MockObjectId) }] },
    );
    expect(result.anonymizedShoots).toBe(3);
  });

  it("falls back to a placeholder guest name when the user has none", async () => {
    mockUserFindById.mockReturnValue(leanResult({ name: "  ", email: null }));

    await deleteUserAccount(userId);

    const [, update] = mockShootUpdateMany.mock.calls[0];
    expect(update.$set["participants.$[p].guestName"]).toBe("Deleted archer");
    expect(update.$set["participants.$[p].guestNameNormalized"]).toBe(
      "deleted archer",
    );
  });

  it("removes adapter records and the user, sessions first", async () => {
    await deleteUserAccount(userId);

    expect(mockCollection.mock.calls.map((call) => call[0])).toEqual([
      "sessions",
      "accounts",
      "verification_tokens",
    ]);
    expect(mockCollectionDeleteMany).toHaveBeenCalledWith({
      identifier: "paul@example.com",
    });
    expect(mockUserDeleteOne).toHaveBeenCalledWith({
      _id: expect.any(MockObjectId),
    });
    // user deletion happens after session cleanup
    expect(mockUserDeleteOne.mock.invocationCallOrder[0]).toBeGreaterThan(
      mockCollectionDeleteMany.mock.invocationCallOrder[0],
    );
  });

  it("skips verification tokens when the user has no email", async () => {
    mockUserFindById.mockReturnValue(leanResult({ name: "Paul", email: null }));

    await deleteUserAccount(userId);

    expect(mockCollection.mock.calls.map((call) => call[0])).toEqual([
      "sessions",
      "accounts",
    ]);
  });
});
