const campaignDao = require("../../dao/campaignDao");

/** GET /campaign/list */
function listAbl(req, res) {
  try {
    res.json({ itemList: campaignDao.list() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ code: e.code, message: e.message });
  }
}

module.exports = listAbl;