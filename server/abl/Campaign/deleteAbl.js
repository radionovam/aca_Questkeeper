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

/** POST /campaign/delete  body: { id } -> {} */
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

    if (!campaignDao.get(reqParams.id)) {
      return res.status(404).json({
        code: "campaignNotFound",
        message: `Campaign with id ${reqParams.id} not found`,
      });
    }

    campaignDao.remove(reqParams.id);
    res.json({});
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = deleteAbl;