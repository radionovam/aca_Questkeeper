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
    throw { code: "invalidQuestId", message: "quest id has invalid format" };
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

module.exports = {
  list,
};
