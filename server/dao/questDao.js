const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// One JSON file per quest
const questFolderPath = path.join(__dirname, "storage", "questList");
fs.mkdirSync(questFolderPath, { recursive: true });

const ID_PATTERN = /^[a-f0-9]{32}$/;

/** Builds the file path of a quest; throws on invalid id format. */
function filePathOf(questId) {
  if (!ID_PATTERN.test(questId)) {
    throw { code: "invalidQuestId", message: "Quest id has invalid format" };
  }
  return path.join(questFolderPath, `${questId}.json`);
}

/**
 * Returns quests, optionally filtered by campaignId and/or status.
 * A missing filter field means "Do not filter by it".
 */
function list(filter = {}) {
  try {
    return fs
      .readdirSync(questFolderPath)
      .filter((file) => file.endsWith(".json"))
      .map((file) =>
        JSON.parse(fs.readFileSync(path.join(questFolderPath, file), "utf8"))
      )
      .filter((q) => !filter.campaignId || q.campaignId === filter.campaignId)
      .filter((q) => !filter.status || q.status === filter.status);
  } catch (error) {
    throw { code: "failedToListQuests", message: error.message };
  }
}

/**
 * Creates a quest file; generates id and timestamps, status defaults to "Active".
 */
function create(quest) {
  try {
    const now = new Date().toISOString();
    const newQuest = {
      status: "Active", // default, overridden if the caller sends a status
      ...quest,
      id: crypto.randomBytes(16).toString("hex"),
      createdAt: now,
      updatedAt: now,
    };
    fs.writeFileSync(filePathOf(newQuest.id), JSON.stringify(newQuest), "utf8");
    return newQuest;
  } catch (error) {
    throw { code: "failedToCreateQuest", message: error.message };
  }
}

/** Returns one quest, or null if it does not exist. */
function get(questId) {
  try {
    const fileData = fs.readFileSync(filePathOf(questId), "utf8");
    return JSON.parse(fileData);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw { code: "failedToReadQuest", message: error.message };
  }
}

/**
 * Merges the sent fields into an existing quest, refreshes updatedAt.
 * Returns null if the quest does not exist.
 */
function update(quest) {
  try {
    const currentQuest = get(quest.id);
    if (!currentQuest) return null;

    const newQuest = {
      ...currentQuest,
      ...quest,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(filePathOf(quest.id), JSON.stringify(newQuest), "utf8");
    return newQuest;
  } catch (error) {
    throw { code: "failedToUpdateQuest", message: error.message };
  }
}

/** Deletes a quest file; a missing file is not an error. */
function remove(questId) {
  try {
    fs.unlinkSync(filePathOf(questId));
    return {};
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw { code: "failedToRemoveQuest", message: error.message };
  }
}

/** Returns all quests of one campaign. */
function listByCampaignId(campaignId) {
  return list({ campaignId });
}


module.exports = {
  list,
  create,
  get,
  update,
  remove,
  listByCampaignId,
};
