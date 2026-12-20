const Ajv = require("ajv");
const ajv = new Ajv();

const questDao = require("../../dao/questDao");
const campaignDao = require("../../dao/campaignDao");

const schema = {
  type: "object",
  properties: {
    campaignId: { type: "string", pattern: "^[a-f0-9]{32}$" },
    name: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", maxLength: 1000 },
    status: { enum: ["Active", "Done", "Missed"] },
  },
  required: ["campaignId", "name"],
  additionalProperties: false,
};

/**
 * POST /quest/create
 * body: { campaignId, name, description?, status? }
 */
function createAbl(req, res) {
  try {
    const quest = req.body;

    if (!ajv.validate(schema, quest)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    quest.name = quest.name.trim();
    if (!quest.name) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "Name can not be blank",
      });
    }

    // Business rule: the campaign must exist
    if (!campaignDao.get(quest.campaignId)) {
      return res.status(400).json({
        code: "campaignDoesNotExist",
        message: `Campaign with id ${quest.campaignId} does not exist`,
      });
    }

    const created = questDao.create(quest);
    // Empty update only refreshes updatedAt: the campaign got a new quest
    campaignDao.update({ id: quest.campaignId });
    res.json(created);
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = createAbl;
