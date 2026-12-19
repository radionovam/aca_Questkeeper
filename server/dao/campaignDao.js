const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// One JSON file per campaign
const campaignFolderPath = path.join(__dirname, "storage", "campaignList");
fs.mkdirSync(campaignFolderPath, { recursive: true });

// Valid id = 32 hex chars (protects against path traversal)
const ID_PATTERN = /^[a-f0-9]{32}$/;

/** Builds the file path of a campaign; throws on invalid id format. */
function filePathOf(campaignId) {
  if (!ID_PATTERN.test(campaignId)) {
    throw { code: "invalidCampaignId", message: "campaign id has invalid format" };
  }
  return path.join(campaignFolderPath, `${campaignId}.json`);
}

/** Returns all campaigns (array, empty if none). */
function list() {
  try {
    return fs
      .readdirSync(campaignFolderPath)
      .filter((file) => file.endsWith(".json"))
      .map((file) =>
        JSON.parse(fs.readFileSync(path.join(campaignFolderPath, file), "utf8"))
      );
  } catch (error) {
    throw { code: "failedToListCampaigns", message: error.message };
  }
}

module.exports = {
  list,
};