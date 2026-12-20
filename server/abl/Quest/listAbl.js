const Ajv = require("ajv");
const ajv = new Ajv();

const questDao = require("../../dao/questDao");

// Both filters are optional
const schema = {
  type: "object",
  properties: {
    campaignId: { type: "string", pattern: "^[a-f0-9]{32}$" },
    status: { enum: ["open", "inProgress", "completed", "failed"] },
  },
  additionalProperties: false,
};

/** GET /quest/list?campaignId=&status= */
function listAbl(req, res) {
  try {
    const filter = req.query;

    if (!ajv.validate(schema, filter)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: ajv.errors,
      });
    }

    res.json({ itemList: questDao.list(filter) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = listAbl;
