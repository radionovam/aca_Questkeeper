// Integration tests.
//
// Tests start the app on a random free port,
// so the server does NOT have to be running.  
// Run:  npm test
//
// The tests create their own data (unique names) and delete it at the end,
// so they can be run repeatedly.

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");

const app = require("../app");

const MISSING_ID = "00000000000000000000000000000000";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0); // 0 = any free port
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

/** Sends a request and returns { status, body }. */
async function call(method, path, payload) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (payload !== undefined) options.body = JSON.stringify(payload);
  const res = await fetch(`${baseUrl}${path}`, options);
  return { status: res.status, body: await res.json() };
}

const get = (path) => call("GET", path);
const post = (path, payload) => call("POST", path, payload);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Questkeeper API", () => {
  const campaignName = `Test campaign ${Date.now()}`;
  let campaign; // created in the campaign tests, used by the quest tests
  let quest;

  after(async () => {
    // Cleanup if a test failed before the delete test ran
    if (campaign) await post("/campaign/delete", { id: campaign.id });
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  describe("campaign", () => {
    it("create: creates a campaign with id and timestamps", async () => {
      const { status, body } = await post("/campaign/create", {
        name: campaignName,
        description: "Created by test",
      });
      assert.equal(status, 200);
      assert.match(body.id, /^[a-f0-9]{32}$/);
      assert.equal(body.name, campaignName);
      assert.equal(body.createdAt, body.updatedAt);
      campaign = body;
    });

    it("create: rejects a duplicate name", async () => {
      const { status, body } = await post("/campaign/create", {
        name: campaignName,
      });
      assert.equal(status, 400);
      assert.equal(body.code, "uniqueNameAlreadyExists");
    });

    it("create: rejects invalid input", async () => {
      const { status, body } = await post("/campaign/create", { foo: 1 });
      assert.equal(status, 400);
      assert.equal(body.code, "dtoInIsNotValid");
    });

    it("list: contains the created campaign", async () => {
      const { status, body } = await get("/campaign/list");
      assert.equal(status, 200);
      assert.ok(body.itemList.some((c) => c.id === campaign.id));
    });

    it("get: returns the campaign with an empty questList", async () => {
      const { status, body } = await get(`/campaign/get?id=${campaign.id}`);
      assert.equal(status, 200);
      assert.equal(body.name, campaignName);
      assert.deepEqual(body.questList, []);
    });

    it("get: 404 for an unknown id, 400 for a malformed id", async () => {
      const missing = await get(`/campaign/get?id=${MISSING_ID}`);
      assert.equal(missing.status, 404);
      assert.equal(missing.body.code, "campaignNotFound");

      const invalid = await get("/campaign/get?id=abc");
      assert.equal(invalid.status, 400);
      assert.equal(invalid.body.code, "dtoInIsNotValid");
    });

    it("update: changes the description and refreshes updatedAt", async () => {
      await sleep(20);
      const { status, body } = await post("/campaign/update", {
        id: campaign.id,
        description: "Changed by test",
      });
      assert.equal(status, 200);
      assert.equal(body.description, "Changed by test");
      assert.equal(body.name, campaignName); // untouched
      assert.equal(body.createdAt, campaign.createdAt);
      assert.ok(body.updatedAt > campaign.updatedAt);
      campaign = body;
    });

    it("update: 404 for an unknown campaign", async () => {
      const { status, body } = await post("/campaign/update", {
        id: MISSING_ID,
        name: "X",
      });
      assert.equal(status, 404);
      assert.equal(body.code, "campaignNotFound");
    });
  });

  describe("quest", () => {
    it("create: creates a quest with status Active by default", async () => {
      const { status, body } = await post("/quest/create", {
        campaignId: campaign.id,
        name: "Find the key",
      });
      assert.equal(status, 200);
      assert.equal(body.status, "Active");
      assert.equal(body.campaignId, campaign.id);
      quest = body;
    });

    it("create: rejects an unknown campaign", async () => {
      const { status, body } = await post("/quest/create", {
        campaignId: MISSING_ID,
        name: "Orphan",
      });
      assert.equal(status, 400);
      assert.equal(body.code, "campaignDoesNotExist");
    });

    it("create: refreshes updatedAt of the campaign", async () => {
      const before = (await get(`/campaign/get?id=${campaign.id}`)).body;
      await sleep(20);
      await post("/quest/create", {
        campaignId: campaign.id,
        name: "Second quest",
      });
      const after = (await get(`/campaign/get?id=${campaign.id}`)).body;
      assert.ok(after.updatedAt > before.updatedAt);
      assert.equal(after.questList.length, 2);
    });

    it("get: returns the quest with its campaign", async () => {
      const { status, body } = await get(`/quest/get?id=${quest.id}`);
      assert.equal(status, 200);
      assert.equal(body.campaign.id, campaign.id);
    });

    it("get: 404 for an unknown quest", async () => {
      const { status, body } = await get(`/quest/get?id=${MISSING_ID}`);
      assert.equal(status, 404);
      assert.equal(body.code, "questNotFound");
    });

    it("update: changes the status", async () => {
      const { status, body } = await post("/quest/update", {
        id: quest.id,
        status: "Done",
      });
      assert.equal(status, 200);
      assert.equal(body.status, "Done");
    });

    it("update: rejects an invalid status", async () => {
      const { status, body } = await post("/quest/update", {
        id: quest.id,
        status: "nope",
      });
      assert.equal(status, 400);
      assert.equal(body.code, "dtoInIsNotValid");
    });

    it("update: does not allow changing campaignId", async () => {
      const { status, body } = await post("/quest/update", {
        id: quest.id,
        campaignId: campaign.id,
      });
      assert.equal(status, 400);
      assert.equal(body.code, "dtoInIsNotValid");
    });

    it("list: filters by campaignId and status", async () => {
      const all = await get(`/quest/list?campaignId=${campaign.id}`);
      assert.equal(all.body.itemList.length, 2);

      const completed = await get(
        `/quest/list?campaignId=${campaign.id}&status=Done`
      );
      assert.equal(completed.body.itemList.length, 1);
      assert.equal(completed.body.itemList[0].id, quest.id);

      const invalid = await get("/quest/list?status=nope");
      assert.equal(invalid.status, 400);
    });

    it("delete: removes the quest and refreshes the campaign", async () => {
      const before = (await get(`/campaign/get?id=${campaign.id}`)).body;
      await sleep(20);
      const { status, body } = await post("/quest/delete", { id: quest.id });
      assert.equal(status, 200);
      assert.deepEqual(body, {});

      const gone = await get(`/quest/get?id=${quest.id}`);
      assert.equal(gone.status, 404);

      const after = (await get(`/campaign/get?id=${campaign.id}`)).body;
      assert.ok(after.updatedAt > before.updatedAt);
      assert.equal(after.questList.length, 1);
    });

    it("delete: 404 for an unknown quest", async () => {
      const { status, body } = await post("/quest/delete", { id: MISSING_ID });
      assert.equal(status, 404);
      assert.equal(body.code, "questNotFound");
    });
  });

  describe("cascade delete of a campaign", () => {
    it("deletes the campaign together with its quests", async () => {
      const { status, body } = await post("/campaign/delete", {
        id: campaign.id,
      });
      assert.equal(status, 200);
      assert.equal(body.deletedQuests, 1);

      const quests = await get(`/quest/list?campaignId=${campaign.id}`);
      assert.deepEqual(quests.body.itemList, []);

      const again = await post("/campaign/delete", { id: campaign.id });
      assert.equal(again.status, 404);
      assert.equal(again.body.code, "campaignNotFound");

      campaign = undefined; // already cleaned up
    });
  });
});