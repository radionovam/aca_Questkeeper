const Ajv = require("ajv");
const ajv = new Ajv();

const questDao = require("../../dao/questDao");

// campaignId is intentionally absent: a quest cannot change its campaign
const schema = {
  type: "object",
  properties: {
    id: { type: "string", pattern: "^[a-f0-9]{32}$" },
    name: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", maxLength: 1000 },
    status: { enum: ["Active", "Done", "Missed"] },
  },
  required: ["id"],
  additionalProperties: false,
};

/**
 * POST /quest/update body: { id, name?, description?, status? }
 */
function updateAbl(req, res) {
  try {
    const quest = req.body;

    if (!ajv.validate(schema, quest)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    if (quest.name !== undefined) {
      quest.name = quest.name.trim();
      if (!quest.name) {
        return res.status(400).json({
          code: "dtoInIsNotValid",
          message: "Name can not be blank",
        });
      }
    }

    const updated = questDao.update(quest);
    if (!updated) {
      return res.status(404).json({
        code: "questNotFound",
        message: `Quest with id ${quest.id} not found`,
      });
    }

    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = updateAbl;