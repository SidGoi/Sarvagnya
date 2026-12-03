import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  isValidIndianMobile,
  normalizeIndianMobile,
  stripMobileCountryPrefix,
} from "../lib/constants";
import {
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} from "../lib/auth";
import { getGroupIdString } from "../lib/api-utils";
import { normalizeMongoUri } from "../lib/db";
import { User } from "../models/User";
import { GosthiGroup } from "../models/GosthiGroup";
import { MonthlyGosthi } from "../models/MonthlyGosthi";
import { PrePlanningPoll } from "../models/PrePlanningPoll";
import { Aheval } from "../models/Aheval";

test("Indian mobile normalization defaults to +91", () => {
  assert.equal(normalizeIndianMobile("9876543210"), "+919876543210");
  assert.equal(normalizeIndianMobile("09876543210"), "+919876543210");
  assert.equal(normalizeIndianMobile("+91 98765-43210"), "+919876543210");
  assert.equal(stripMobileCountryPrefix("+919876543210"), "9876543210");
  assert.equal(isValidIndianMobile("9876543210"), true);
  assert.equal(isValidIndianMobile("1234567890"), false);
  assert.equal(isValidIndianMobile("98765"), false);
});

test("Password hashing and verification work accurately", async () => {
  const hash = await hashPassword("Sarvagnya@2026");
  assert.notEqual(hash, "Sarvagnya@2026");
  assert.equal(await verifyPassword("Sarvagnya@2026", hash), true);
  assert.equal(await verifyPassword("WrongPassword", hash), false);
});

test("JWT signToken and verifyToken isolate session vs first_login onboarding", async () => {
  const sessionToken = await signToken({
    sub: "user-123",
    ytkId: "YTK-101",
    role: "SANCHALAK",
    purpose: "session",
  });
  const onboardingToken = await signToken({
    sub: "user-124",
    ytkId: "YTK-104",
    role: "SEVAK",
    purpose: "first_login",
  });

  const s = await verifyToken(sessionToken);
  assert.ok(s);
  assert.equal(s.sub, "user-123");
  assert.equal(s.role, "SANCHALAK");
  assert.equal(s.purpose, "session");

  const o = await verifyToken(onboardingToken);
  assert.ok(o);
  assert.equal(o.purpose, "first_login");
  assert.equal(await verifyToken("invalid.jwt.token"), null);
});

test("getGroupIdString extracts group ID from string, ObjectId, and populated objects", () => {
  const oid = new mongoose.Types.ObjectId();
  assert.equal(getGroupIdString(null), null);
  assert.equal(getGroupIdString("abc123"), "abc123");
  assert.equal(getGroupIdString(oid), oid.toString());
  assert.equal(getGroupIdString({ _id: oid, name: "Navrangpura" }), oid.toString());
});

test("normalizeMongoUri escapes '@' in password and defaults database to sarvagnya", () => {
  assert.equal(
    normalizeMongoUri("mongodb+srv://admin:admin@1234@cluster0.nihktsx.mongodb.net/"),
    "mongodb+srv://admin:admin%401234@cluster0.nihktsx.mongodb.net/sarvagnya?retryWrites=true&w=majority"
  );
  assert.equal(
    normalizeMongoUri("mongodb+srv://admin:admin%401234@cluster0.nihktsx.mongodb.net/sarvagnya?retryWrites=true"),
    "mongodb+srv://admin:admin%401234@cluster0.nihktsx.mongodb.net/sarvagnya?retryWrites=true"
  );
});

test("Mongoose schemas enforce roles, polls, materials, and aheval constraints", () => {
  const validUser = new User({
    ytkId: "ytk-999",
    name: "Test Sevak",
    mobile: "+919876543210",
    passwordHash: "hashed",
    role: "SEVAK",
  });
  assert.equal(validUser.validateSync(), undefined);
  assert.equal(validUser.ytkId, "YTK-999");

  const invalidRoleUser = new User({
    ytkId: "YTK-998",
    name: "Invalid",
    mobile: "+919876543211",
    passwordHash: "hashed",
    role: "UNKNOWN_ROLE",
  });
  assert.ok(invalidRoleUser.validateSync());

  const groupId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  const group = new GosthiGroup({
    name: "Test Mandal",
    code: "grp-01",
    city: "Ahmedabad",
    sanchalak: userId,
    sahSanchalaks: [new mongoose.Types.ObjectId()],
  });
  assert.equal(group.validateSync(), undefined);
  assert.equal(group.code, "GRP-01");

  const material = new MonthlyGosthi({
    month: 12,
    year: 2026,
    title: "Dec Gosthi",
    materialTable: { columns: ["Segment"], rows: [{ cells: ["Dhoon"] }] },
    materialLinks: [{ title: "Box", kind: "BOX", url: "https://app.box.com/s/test" }],
    createdBy: userId,
  });
  assert.equal(material.validateSync(), undefined);

  const poll = new PrePlanningPoll({
    gosthiGroup: groupId,
    month: 12,
    year: 2026,
    title: "Dec Date Poll",
    optionOne: { dateTime: new Date(), label: "Opt 1" },
    optionTwo: { dateTime: new Date(), label: "Opt 2" },
    createdBy: userId,
  });
  assert.equal(poll.validateSync(), undefined);

  const aheval = new Aheval({
    gosthiGroup: groupId,
    month: 12,
    year: 2026,
    submittedBy: userId,
    gosthiDate: new Date(),
    venue: "Center Hall",
    topicsCovered: "Ekta and Seva Bhav",
    attendance: [
      { user: userId, ytkId: "YTK-101", name: "Harshil", role: "SANCHALAK", status: "PRESENT" },
    ],
  });
  assert.equal(aheval.validateSync(), undefined);
});
