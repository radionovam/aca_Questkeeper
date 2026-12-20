const Ajv = require("ajv");
const ajv = new Ajv();

const campaignDao = require("../../dao/campaignDao");

const schema = {
  type: "object",
  properties: {
    id: { type: "string", pattern: "^[a-f0-9]{32}$" },
    name: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", maxLength: 1000 },
  },
  required: ["id"],
  additionalProperties: false,
};

/** POST /campaign/update */
function updateAbl(req, res) {
  try {
    const campaign = req.body;

    // validate input
    if (!ajv.validate(schema, campaign)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    if (campaign.name !== undefined) {
      campaign.name = campaign.name.trim();
      if (!campaign.name) {
        return res.status(400).json({
          code: "dtoInIsNotValid",
          message: "Name can not be blank",
        });
      }
    }

    const updated = campaignDao.update(campaign);
    if (!updated) {
      return res.status(404).json({
        code: "campaignNotFound",
        message: `Campaign with id ${campaign.id} not found`,
      });
    }

    // return properly filled dtoOut
    res.json(updated);
  } catch (e) {
    if (e.code === "uniqueNameAlreadyExists") {
      return res.status(400).json({ code: e.code, message: e.message });
    }
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = updateAbl;
