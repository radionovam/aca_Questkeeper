const Ajv = require("ajv");
const ajv = new Ajv();

const campaignDao = require("../../dao/campaignDao");

const schema = {
  type: "object",
  properties: {
    id: { type: "string", pattern: "^[a-f0-9]{32}$" },
  },
  required: ["id"],
  additionalProperties: false,
};

/** GET /campaign/get?id=... (404 if not found) */
function getAbl(req, res) {
  try {
    const reqParams = req.query; // GET params come from the query string

    // validate input
    if (!ajv.validate(schema, reqParams)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    const campaign = campaignDao.get(reqParams.id);
    if (!campaign) {
      return res.status(404).json({
        code: "campaignNotFound",
        message: `Campaign with id ${reqParams.id} not found`,
      });
    }

  // return properly filled dtoOut
    res.json(campaign);
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = getAbl;