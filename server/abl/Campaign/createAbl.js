const Ajv = require("ajv");
const ajv = new Ajv();

const campaignDao = require("../../dao/campaignDao");

const schema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", maxLength: 1000 },
  },
  required: ["name"],
  additionalProperties: false,
};

const validate = ajv.compile(schema);

/** POST /campaign/create */
function createAbl(req, res) {
  try {
    const data = req.body;

    // validate input
    if (!validate(data)) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "dtoIn is not valid",
        validationError: validate.errors,
      });
    }

    data.name = data.name.trim();
    if (!data.name) {
      return res.status(400).json({
        code: "dtoInIsNotValid",
        message: "Name can not be blank",
      });
    }

    res.json(campaignDao.create(data));
  } catch (e) {
    if (e.code === "uniqueNameAlreadyExists") {
      return res.status(400).json({ code: e.code, message: e.message });
    }
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = createAbl;