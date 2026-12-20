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
    throw { code: "invalidCampaignId", message: "Campaign id has invalid format" };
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

/**
 * Creates a campaign file, generates id and timestamps.
 * Throws uniqueNameAlreadyExists if the name is taken.
 */
function create(campaign) {
  try {
    if (list().some((item) => item.name === campaign.name)) {
      throw {
        code: "uniqueNameAlreadyExists",
        message: "Campaign with given name already exists",
      };
    }
    const now = new Date().toISOString();
    const newCampaign = {
      ...campaign,
      id: crypto.randomBytes(16).toString("hex"),
      createdAt: now,
      updatedAt: now,
    };
    fs.writeFileSync(
      filePathOf(newCampaign.id),
      JSON.stringify(newCampaign),
      "utf8"
    );
    return newCampaign;
  } catch (error) {
    if (error.code === "uniqueNameAlreadyExists") throw error;
    throw { code: "failedToCreateCampaign", message: error.message };
  }
}

/** Returns one campaign, or null if it does not exist. */
function get(campaignId) {
  try {
    const fileData = fs.readFileSync(filePathOf(campaignId), "utf8");
    return JSON.parse(fileData);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw { code: "failedToReadCampaign", message: error.message };
  }
}

/**
 * Merges the sent fields into an existing campaign, refreshes updatedAt.
 * Returns null if the campaign does not exist.
 */
function update(campaign) {
  try {
    const currentCampaign = get(campaign.id);
    if (!currentCampaign) return null;

    // Check name uniqueness only when the name really changes
    if (campaign.name && campaign.name !== currentCampaign.name) {
      if (list().some((item) => item.name === campaign.name)) {
        throw {
          code: "uniqueNameAlreadyExists",
          message: "exists campaign with given name",
        };
      }
    }

    const newCampaign = {
      ...currentCampaign,
      ...campaign,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
      filePathOf(campaign.id),
      JSON.stringify(newCampaign),
      "utf8"
    );
    return newCampaign;
  } catch (error) {
    if (error.code === "uniqueNameAlreadyExists") throw error;
    throw { code: "failedToUpdateCampaign", message: error.message };
  }
}

/** Deletes a campaign file; a missing file is not an error. */
function remove(campaignId) {
  try {
    fs.unlinkSync(filePathOf(campaignId));
    return {};
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw { code: "failedToRemoveCampaign", message: error.message };
  }
}


module.exports = {
  list,
  create,
  get,
  update,
  remove,
};