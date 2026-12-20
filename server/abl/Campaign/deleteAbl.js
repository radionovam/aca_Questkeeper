const Ajv = require("ajv");
const ajv = new Ajv();

const campaignDao = require("../../dao/campaignDao");
const questDao = require("../../dao/questDao");

const schema = {
  type: "object",
  properties: {
    id: { type: "string", pattern: "^[a-f0-9]{32}$" },
  },
  required: ["id"],
  additionalProperties: false,
};

/** POST /campaign/delete  body: { id } -> { deletedQuests: number } 
 * Cascade: deletes the campaign together with all its quests.
 */
function deleteAbl(req, res) {
  try {
    const reqParams = req.body;

    // validate input
    if (!ajv.validate(schema, reqParams)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    // campaign must exist
    if (!campaignDao.get(reqParams.id)) {
      return res.status(404).json({
        code: "campaignNotFound",
        message: `Campaign with id ${reqParams.id} not found`,
      });
    }

    // Cascade: delete the quests first, the campaign last.
    const questList = questDao.listByCampaignId(reqParams.id);
    questList.forEach((quest) => questDao.remove(quest.id));

    campaignDao.remove(reqParams.id);

    res.json({deletedQuests: questList.length});
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = deleteAbl;