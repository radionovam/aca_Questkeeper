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

/** POST /quest/delete  body: { id } */
function deleteAbl(req, res) {
  try {
    const reqParams = req.body;

    if (!ajv.validate(schema, reqParams)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    // Load the quest first: we need its campaignId after it is deleted
    const quest = questDao.get(reqParams.id);
    if (!quest) {
      return res.status(404).json({
        code: "questNotFound",
        message: `Quest with id ${reqParams.id} not found`,
      });
    }

    questDao.remove(reqParams.id);
    // Empty update only refreshes updatedAt: the campaign lost a quest
    campaignDao.update({ id: quest.campaignId });
    res.json({});
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = deleteAbl;
