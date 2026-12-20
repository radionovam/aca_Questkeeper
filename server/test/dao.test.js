// Tests of the DAO layer (work directly with the JSON files in dao/storage).
// Every test creates its own data (unique names) and removes it afterwards.

const test = require("node:test");
const assert = require("node:assert/strict");

const campaignDao = require("../dao/campaignDao");
const questDao = require("../dao/questDao");

const MISSING_ID = "00000000000000000000000000000000";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const uniqueName = (label) => `dao-test ${label} ${Date.now()}`;

test("campaignDao.create generates id and equal timestamps", (t) => {
  const campaign = campaignDao.create({ name: uniqueName("create") });
  t.after(() => campaignDao.remove(campaign.id));

  assert.match(campaign.id, /^[a-f0-9]{32}$/);
  assert.equal(campaign.createdAt, campaign.updatedAt);
  assert.deepEqual(campaignDao.get(campaign.id), campaign);
});

test("campaignDao.create rejects a duplicate name", (t) => {
  const name = uniqueName("duplicate");
  const campaign = campaignDao.create({ name });
  t.after(() => campaignDao.remove(campaign.id));

  assert.throws(() => campaignDao.create({ name }), {
    code: "uniqueNameAlreadyExists",
  });
});

test("campaignDao.get and update return null for a missing campaign", () => {
  assert.equal(campaignDao.get(MISSING_ID), null);
  assert.equal(campaignDao.update({ id: MISSING_ID, name: "x" }), null);
});

test("campaignDao rejects an id that could escape the storage folder", () => {
  assert.throws(() => campaignDao.get("../../app"));
});

test("campaignDao.update merges fields and keeps createdAt", async (t) => {
  const campaign = campaignDao.create({
    name: uniqueName("update"),
    description: "old",
  });
  t.after(() => campaignDao.remove(campaign.id));

  await sleep(20);
  const updated = campaignDao.update({ id: campaign.id, description: "new" });

  assert.equal(updated.description, "new");
  assert.equal(updated.name, campaign.name); // untouched field survives
  assert.equal(updated.createdAt, campaign.createdAt);
  assert.ok(updated.updatedAt > campaign.updatedAt);
});

test("campaignDao.update without fields only refreshes updatedAt", async (t) => {
  const campaign = campaignDao.create({
    name: uniqueName("empty update"),
    description: "keep me",
  });
  t.after(() => campaignDao.remove(campaign.id));

  await sleep(20);
  const updated = campaignDao.update({ id: campaign.id });

  assert.ok(updated.updatedAt > campaign.updatedAt);
  assert.equal(updated.name, campaign.name);
  assert.equal(updated.description, "keep me");
  assert.equal(updated.createdAt, campaign.createdAt);
  assert.equal(campaignDao.update({ id: MISSING_ID }), null);
});

test("campaignDao.remove deletes the campaign and tolerates a missing one", () => {
  const campaign = campaignDao.create({ name: uniqueName("remove") });
  campaignDao.remove(campaign.id);

  assert.equal(campaignDao.get(campaign.id), null);
  assert.doesNotThrow(() => campaignDao.remove(campaign.id));
});

test("questDao.create defaults the status to Active", (t) => {
  const quest = questDao.create({
    campaignId: MISSING_ID,
    name: "dao-test default status",
  });
  t.after(() => questDao.remove(quest.id));

  assert.equal(quest.status, "Active");
  assert.equal(questDao.get(quest.id).name, "dao-test default status");
});

test("questDao.list filters by campaignId and status", (t) => {
  const campaignA = campaignDao.create({ name: uniqueName("A") });
  const campaignB = campaignDao.create({ name: uniqueName("B") });
  const active = questDao.create({ campaignId: campaignA.id, name: "q1" });
  const done = questDao.create({
    campaignId: campaignA.id,
    name: "q2",
    status: "Done",
  });
  const other = questDao.create({ campaignId: campaignB.id, name: "q3" });
  t.after(() => {
    [active, done, other].forEach((q) => questDao.remove(q.id));
    campaignDao.remove(campaignA.id);
    campaignDao.remove(campaignB.id);
  });

  const ids = (list) => list.map((q) => q.id).sort();

  assert.deepEqual(
    ids(questDao.list({ campaignId: campaignA.id })),
    ids([active, done])
  );
  assert.deepEqual(
    ids(questDao.list({ campaignId: campaignA.id, status: "Done" })),
    [done.id]
  );
  assert.deepEqual(ids(questDao.listByCampaignId(campaignB.id)), [other.id]);
});

test("questDao.update keeps campaignId and refreshes updatedAt", async (t) => {
  const quest = questDao.create({ campaignId: MISSING_ID, name: "dao-test q" });
  t.after(() => questDao.remove(quest.id));

  await sleep(20);
  const updated = questDao.update({ id: quest.id, status: "Done" });

  assert.equal(updated.status, "Done");
  assert.equal(updated.campaignId, MISSING_ID);
  assert.ok(updated.updatedAt > quest.updatedAt);
  assert.equal(questDao.update({ id: MISSING_ID, status: "Done" }), null);
});