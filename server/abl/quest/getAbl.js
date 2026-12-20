const Ajv = require("ajv");
const ajv = new Ajv();

const questDao = require("../../dao/questDao");
const campaignDao = require("../../dao/campaignDao");

const schema = {
  type: "object",
  properties: {
    id: { type: "string", pattern: "^[a-f0-9]{32}$" },
  },
  required: ["id"],
  additionalProperties: false,
};

/** GET /quest/get?id=... gets quest and its parent campaign */
function getAbl(req, res) {
  try {
    const reqParams = req.query;

    if (!ajv.validate(schema, reqParams)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    const quest = questDao.get(reqParams.id);
    if (!quest) {
      return res.status(404).json({
        code: "questNotFound",
        message: `Quest with id ${reqParams.id} not found`,
      });
    }

    quest.campaign = campaignDao.get(quest.campaignId);
    res.json(quest);
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = getAbl;