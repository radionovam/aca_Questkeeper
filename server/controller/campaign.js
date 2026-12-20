const express = require("express");
const router = express.Router();

const ListAbl = require("../abl/campaign/listAbl");

router.get("/list", ListAbl);

const CreateAbl = require("../abl/campaign/createAbl");

router.post("/create", CreateAbl);

const GetAbl = require("../abl/campaign/getAbl");

router.get("/get", GetAbl);

const UpdateAbl = require("../abl/campaign/updateAbl");

router.post("/update", UpdateAbl);

const DeleteAbl = require("../abl/campaign/deleteAbl");

router.post("/delete", DeleteAbl);

module.exports = router;